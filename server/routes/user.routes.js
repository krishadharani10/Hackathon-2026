const express = require('express');
const router  = express.Router();

const { verifyToken, requireRole } = require('../middleware/auth.middleware');
const {
  getMe,
  updateProfile,
  linkCard,
  unlinkCard,
  getAllUsers,
  getUserById,
  adminLinkCard,
  adminUnlinkCard,
  adminTopupWallet,
} = require('../controllers/user.controller');

// ─────────────────────────────────────────────────────────
// PASSENGER self-service routes (any authenticated user)
// ─────────────────────────────────────────────────────────

// GET  /api/users/me
router.get('/me', verifyToken, getMe);

// PATCH /api/users/profile
router.patch('/profile', verifyToken, updateProfile);

// PATCH /api/users/link-card
router.patch('/link-card', verifyToken, linkCard);

// PATCH /api/users/unlink-card
router.patch('/unlink-card', verifyToken, unlinkCard);

// ─────────────────────────────────────────────────────────
// ADMIN-only routes
// ─────────────────────────────────────────────────────────

// GET /api/users?page=1&limit=20&search=Arjun
router.get('/', verifyToken, requireRole('admin'), getAllUsers);

// GET /api/users/:id
router.get('/:id', verifyToken, requireRole('admin'), getUserById);

// PATCH /api/users/:id/link-card   — Admin assigns card to user
router.patch('/:id/link-card', verifyToken, requireRole('admin'), adminLinkCard);

// PATCH /api/users/:id/unlink-card — Admin removes card from user
router.patch('/:id/unlink-card', verifyToken, requireRole('admin'), adminUnlinkCard);

// PATCH /api/users/:id/wallet      — Admin manual wallet top-up
router.patch('/:id/wallet', verifyToken, requireRole('admin'), adminTopupWallet);

module.exports = router;
