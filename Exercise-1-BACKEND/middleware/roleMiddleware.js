import asyncHandler from 'express-async-handler';

/**
 * roleGuard(required)
 * - required: string or array of strings representing allowed roles (e.g., 'admin' or ['admin','student'])
 */
const roleGuard = (required) =>
  asyncHandler((req, res, next) => {
    if (!req.user) {
      res.status(401);
      throw new Error('Not authorized');
    }

    const allowed = Array.isArray(required) ? required : [required];
    if (!allowed.includes(req.user.role)) {
      res.status(403);
      throw new Error('Forbidden: insufficient privileges');
    }

    next();
  });

export default roleGuard;
