import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

/**
 * Authentication middleware integration point (Supabase Auth ready).
 *
 * IMPORTANT:
 * - This is a TEMPORARY development placeholder while Supabase Auth / JWT
 *   verification is being integrated by the team.
 * - Unauthenticated requests are NOT treated as securely authenticated.
 * - Controllers MUST always read `req.user.id` and NEVER trust `req.body.userId`.
 *
 * Future Supabase integration:
 *   1. Extract Bearer token from `req.headers.authorization`.
 *   2. Verify the JWT using Supabase (`supabase.auth.getUser(token)`) or
 *      `jsonwebtoken.verify(token, process.env.SUPABASE_JWT_SECRET)`.
 *   3. Reject missing/invalid tokens with 401 Unauthorized.
 *   4. Set `req.user = { id: decoded.sub, isAuthenticated: true }`.
 */
export function requireAuth(req, _res, next) {
  if (env.nodeEnv === 'production') {
    return next(
      new AppError(
        'Authentication middleware is not yet configured for production',
        401
      )
    );
  }

  // Allow explicit test/dev user scoping via header; otherwise use a temporary dev ID.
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
