import { Router } from 'express';
import authRoutes from '../controllers/authController.js';
const { register, login, logout, me, refresh } = authRoutes;

import protect from '../middleware/authMiddleware.js';
import roleGuard from '../middleware/roleMiddleware.js';

const router = Router();

// Admin creates student accounts
router.post('/register', protect, roleGuard('admin'), register);

// Public login endpoint
router.post('/login', login);

// Logout clears HTTPOnly cookie
router.post('/logout', logout);

// Protected: get current user profile
router.get('/me', protect, me);

// Optional: refresh token (re-issues cookie)
router.post('/refresh', refresh);

export default router;
