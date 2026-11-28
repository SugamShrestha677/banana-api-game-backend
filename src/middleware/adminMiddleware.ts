import { Request, Response, NextFunction } from 'express';

/**
 * Requires the caller to be an authenticated admin.
 * Must be used AFTER requireAuth (which sets req.userId and req.userRole).
 *
 * 401 is handled by requireAuth (no/invalid token).
 * 403 here means: valid token, but not an admin.
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.userRole !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}
