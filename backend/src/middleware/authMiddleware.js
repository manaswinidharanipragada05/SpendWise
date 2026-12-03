import { createRemoteJWKSet, jwtVerify } from 'jose';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function extractBearerToken(authHeader) {
  if (typeof authHeader !== 'string') {
    return null;
  }
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return null;
  }
  const token = match[1].trim();
  return token.length > 0 ? token : null;
}

/**
 * Creates a Supabase JWT/JWKS authentication middleware.
 *
 * - In production (`NODE_ENV === 'production'`), a valid Bearer JWT verified
 *   against the Supabase JWKS endpoint is strictly required on every request.
 * - Outside production, if no Authorization header is provided, falls back to
 *   the development `x-user-id` header (or `dev-user-1`) unless disabled.
 *   If an Authorization header IS provided, it is always strictly verified.
 */
export function createRequireAuth({
  jwks,
  jwksUrl = env.supabaseJwksUrl,
  issuer = env.supabaseJwtIssuer,
  audience = env.supabaseJwtAudience,
  isProduction = env.nodeEnv === 'production',
  allowDevFallback = env.nodeEnv !== 'production' &&
    process.env.ALLOW_DEV_AUTH !== 'false',
} = {}) {
  let cachedJwks = jwks ?? null;

  function getJwks() {
    if (cachedJwks) {
      return cachedJwks;
    }
    if (!jwksUrl) {
      return null;
    }
    cachedJwks = createRemoteJWKSet(new URL(jwksUrl));
    return cachedJwks;
  }

  return async function requireAuth(req, _res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      if (!isProduction && allowDevFallback) {
        const headerUserId = req.headers['x-user-id'];
        const userId =
          typeof headerUserId === 'string' && headerUserId.trim().length > 0
            ? headerUserId.trim()
            : 'dev-user-1';

        req.user = {
          id: userId,
          isAuthenticated: false,
          authMode: 'temporary-dev-placeholder',
        };
        return next();
      }

      return next(new AppError('Authentication required: missing Bearer token', 401));
    }

    const token = extractBearerToken(authHeader);
    if (!token) {
      return next(new AppError('Invalid Authorization header format', 401));
    }

    const keySet = getJwks();
    if (!keySet || !issuer) {
      return next(
        new AppError('Supabase JWKS authentication is not configured', 401)
      );
    }

    try {
      const { payload } = await jwtVerify(token, keySet, {
        issuer,
        audience,
      });

      if (typeof payload.sub !== 'string' || !UUID_REGEX.test(payload.sub)) {
        return next(new AppError('Invalid token subject', 401));
      }

      req.user = {
        id: payload.sub,
        email: typeof payload.email === 'string' ? payload.email : null,
        role: typeof payload.role === 'string' ? payload.role : null,
        isAuthenticated: true,
        authMode: 'supabase-jwks',
      };

      return next();
    } catch (err) {
      if (err?.code === 'ERR_JWT_EXPIRED') {
        return next(new AppError('Authentication token has expired', 401));
      }
      return next(new AppError('Invalid or unauthorized authentication token', 401));
    }
  };
}

export const requireAuth = createRequireAuth();
