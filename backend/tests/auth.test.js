import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { before, describe, it } from 'node:test';
import express from 'express';
import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
} from 'jose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { createExpenseController } from '../src/controllers/expenseController.js';
import { createRequireAuth } from '../src/middleware/authMiddleware.js';
import { errorHandler } from '../src/middleware/errorMiddleware.js';
import { validateCreateExpense } from '../src/middleware/validateExpense.js';
import { InMemoryExpenseRepository } from '../src/repositories/inMemoryExpenseRepository.js';
import { ExpenseService } from '../src/services/expenseService.js';

describe('Supabase JWKS Authentication Middleware', () => {
  const issuer = 'https://example.supabase.co/auth/v1';
  const audience = 'authenticated';
  let privateKey;
  let otherPrivateKey;
  let jwks;
  let protectedApp;

  async function signToken(
    {
      sub = randomUUID(),
      iss = issuer,
      aud = audience,
      expiresIn = '1h',
      key = privateKey,
      kid = 'test-key-1',
      email = 'user@example.com',
      role = 'authenticated',
    } = {}
  ) {
    return new SignJWT({ email, role })
      .setProtectedHeader({ alg: 'ES256', kid })
      .setSubject(sub)
      .setIssuer(iss)
      .setAudience(aud)
      .setIssuedAt()
      .setExpirationTime(expiresIn)
      .sign(key);
  }

  before(async () => {
    const keyPair = await generateKeyPair('ES256');
    privateKey = keyPair.privateKey;
    const publicJwk = await exportJWK(keyPair.publicKey);
    publicJwk.kid = 'test-key-1';
    publicJwk.alg = 'ES256';
    publicJwk.use = 'sig';

    const otherPair = await generateKeyPair('ES256');
    otherPrivateKey = otherPair.privateKey;

    jwks = createLocalJWKSet({ keys: [publicJwk] });

    const repository = new InMemoryExpenseRepository();
    const service = new ExpenseService(repository);
    const controller = createExpenseController(service);
    const prodAuth = createRequireAuth({
      jwks,
      issuer,
      audience,
      isProduction: true,
      allowDevFallback: false,
    });

    protectedApp = express();
    protectedApp.use(express.json());
    protectedApp.use('/api/expenses', prodAuth);
    protectedApp.post('/api/expenses', validateCreateExpense, controller.createExpense);
    protectedApp.get('/api/expenses', controller.getExpenses);
    protectedApp.get('/api/expenses/:id', controller.getExpenseById);
    protectedApp.use(errorHandler);
  });

  it('rejects missing Authorization header in production even if x-user-id is sent', async () => {
    const res = await request(protectedApp)
      .get('/api/expenses')
      .set('x-user-id', 'spoofed-user');

    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('rejects malformed Authorization headers with 401', async () => {
    const resBasic = await request(protectedApp)
      .get('/api/expenses')
      .set('Authorization', 'Basic dXNlcjpwYXNz');
    assert.equal(resBasic.status, 401);

    const resEmptyBearer = await request(protectedApp)
      .get('/api/expenses')
      .set('Authorization', 'Bearer   ');
    assert.equal(resEmptyBearer.status, 401);
  });

  it('rejects expired JWTs with 401', async () => {
    const expiredToken = await signToken({ expiresIn: '-10s' });
    const res = await request(protectedApp)
      .get('/api/expenses')
      .set('Authorization', `Bearer ${expiredToken}`);

    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /expired/i);
  });

  it('rejects tokens signed with an untrusted key with 401', async () => {
    const forgedToken = await signToken({ key: otherPrivateKey });
    const res = await request(protectedApp)
      .get('/api/expenses')
      .set('Authorization', `Bearer ${forgedToken}`);

    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('rejects tokens with wrong issuer or wrong audience with 401', async () => {
    const wrongIssuer = await signToken({ iss: 'https://evil.example.com/auth/v1' });
    const resIss = await request(protectedApp)
      .get('/api/expenses')
      .set('Authorization', `Bearer ${wrongIssuer}`);
    assert.equal(resIss.status, 401);

    const wrongAudience = await signToken({ aud: 'wrong-audience' });
    const resAud = await request(protectedApp)
      .get('/api/expenses')
      .set('Authorization', `Bearer ${wrongAudience}`);
    assert.equal(resAud.status, 401);
  });

  it('rejects tokens with non-UUID sub claim with 401', async () => {
    const badSubToken = await signToken({ sub: 'not-a-uuid' });
    const res = await request(protectedApp)
      .get('/api/expenses')
      .set('Authorization', `Bearer ${badSubToken}`);

    assert.equal(res.status, 401);
  });

  it('accepts valid ES256 JWT, ignores spoofed userId, and enforces user isolation', async () => {
    const userA = randomUUID();
    const userB = randomUUID();
    const tokenA = await signToken({ sub: userA, email: 'a@example.com' });
    const tokenB = await signToken({ sub: userB, email: 'b@example.com' });

    const createRes = await request(protectedApp)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        userId: userB,
        title: 'Authenticated Expense',
        amount: 450,
        category: 'Food & Dining',
        date: '2026-12-01',
      });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.userId, userA);

    const listA = await request(protectedApp)
      .get('/api/expenses')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(listA.status, 200);
    assert.equal(listA.body.data.length, 1);

    const listB = await request(protectedApp)
      .get('/api/expenses')
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(listB.status, 200);
    assert.equal(listB.body.data.length, 0);

    const getB = await request(protectedApp)
      .get(`/api/expenses/${createRes.body.data.id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(getB.status, 404);
  });

  it('enforces Bearer verification on createApp routes when Authorization header is sent', async () => {
    const app = createApp({ storageDriver: 'memory' });

    const expRes = await request(app)
      .get('/api/expenses')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(expRes.status, 401);

    const analyticsRes = await request(app)
      .get('/api/analytics/summary')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(analyticsRes.status, 401);

    const healthRes = await request(app).get('/api/health');
    assert.equal(healthRes.status, 200);
  });

  it(
    'can fetch the live Supabase JWKS endpoint',
    { skip: !env.supabaseJwksUrl },
    async () => {
      const res = await fetch(env.supabaseJwksUrl);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.ok(Array.isArray(body.keys) && body.keys.length > 0);
    }
  );
});
