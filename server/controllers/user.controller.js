const User = require('../models/User');

// ─────────────────────────────────────────────────────────
// GET /api/users/me  [passenger | admin]
// Returns the authenticated user's full profile
// ─────────────────────────────────────────────────────────
const getMe = async (req, res) => {
  return res.status(200).json({ user: req.user });
};

// ─────────────────────────────────────────────────────────
// PATCH /api/users/profile  [passenger]
// Body: { name }
// Only name is allowed to be updated (mobile is permanent)
// ─────────────────────────────────────────────────────────
const updateProfile = async (req, res) => {
  const { name } = req.body;

  if (!name || name.trim().length < 2) {
    return res.status(400).json({ message: 'Name must be at least 2 characters' });
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name: name.trim() },
    { new: true, runValidators: true }
  ).select('-__v');

  return res.status(200).json({ user });
};

// ─────────────────────────────────────────────────────────
// PATCH /api/users/link-card  [passenger]
// Body: { cardUID }
// Passenger links their own RFID card to their account
// ─────────────────────────────────────────────────────────
const linkCard = async (req, res) => {
  const { cardUID } = req.body;

  if (!cardUID) {
    return res.status(400).json({ message: 'cardUID is required' });
  }

  const normalizedUID = cardUID.toUpperCase().trim();

  // Check if card is already linked to a different user
  const existing = await User.findOne({ cardUID: normalizedUID });
  if (existing && existing._id.toString() !== req.user._id.toString()) {
    return res.status(409).json({ message: 'This card is already linked to another account' });
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { cardUID: normalizedUID },
    { new: true, runValidators: true }
  ).select('-__v');

  return res.status(200).json({ message: 'Card linked successfully', user });
};

// ─────────────────────────────────────────────────────────
// PATCH /api/users/unlink-card  [passenger]
// Passenger removes their own card link
// ─────────────────────────────────────────────────────────
const unlinkCard = async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $unset: { cardUID: '' } },
    { new: true }
  ).select('-__v');

  return res.status(200).json({ message: 'Card unlinked successfully', user });
};

// ─────────────────────────────────────────────────────────
// GET /api/users  [admin]
// Paginated, searchable list of all users
// Query params: ?page=1&limit=20&search=Arjun
// ─────────────────────────────────────────────────────────
const getAllUsers = async (req, res) => {
  const page   = Math.max(parseInt(req.query.page)  || 1, 1);
  const limit  = Math.min(parseInt(req.query.limit) || 20, 100);
  const skip   = (page - 1) * limit;
  const search = req.query.search ? req.query.search.trim() : '';

  const query = search
    ? {
        $or: [
          { name:   { $regex: search, $options: 'i' } },
          { mobile: { $regex: search, $options: 'i' } },
        ],
      }
    : {};

  const [users, total] = await Promise.all([
    User.find(query)
      .select('-__v')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }),
    User.countDocuments(query),
  ]);

  return res.status(200).json({
    users,
    total,
    page,
    pages: Math.ceil(total / limit),
  });
};

// ─────────────────────────────────────────────────────────
// GET /api/users/:id  [admin]
// ─────────────────────────────────────────────────────────
const getUserById = async (req, res) => {
  const user = await User.findById(req.params.id).select('-__v');
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  return res.status(200).json({ user });
};

// ─────────────────────────────────────────────────────────
// PATCH /api/users/:id/link-card  [admin]
// Admin links a card UID to any user account
// Used from the Admin Panel "Manage Users" card assignment UI
// ─────────────────────────────────────────────────────────
const adminLinkCard = async (req, res) => {
  const { cardUID } = req.body;

  if (!cardUID) {
    return res.status(400).json({ message: 'cardUID is required' });
  }

  const normalizedUID = cardUID.toUpperCase().trim();

  const existing = await User.findOne({ cardUID: normalizedUID });
  if (existing && existing._id.toString() !== req.params.id) {
    return res.status(409).json({
      message: `Card ${normalizedUID} is already linked to user: ${existing.name} (${existing.mobile})`,
    });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { cardUID: normalizedUID },
    { new: true, runValidators: true }
  ).select('-__v');

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  return res.status(200).json({ message: 'Card linked by admin', user });
};

// ─────────────────────────────────────────────────────────
// PATCH /api/users/:id/unlink-card  [admin]
// Admin removes card link from any user
// ─────────────────────────────────────────────────────────
const adminUnlinkCard = async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { $unset: { cardUID: '' } },
    { new: true }
  ).select('-__v');

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  return res.status(200).json({ message: 'Card unlinked by admin', user });
};

// ─────────────────────────────────────────────────────────
// PATCH /api/users/:id/wallet  [admin]
// Admin manually tops up a user's wallet (for counter staff)
// Body: { amount }
// ─────────────────────────────────────────────────────────
const adminTopupWallet = async (req, res) => {
  const { amount } = req.body;

  if (!amount || amount <= 0) {
    return res.status(400).json({ message: 'Amount must be a positive number' });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { $inc: { walletBalance: amount } },
    { new: true }
  ).select('-__v');

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  return res.status(200).json({
    message: `Wallet topped up by ₹${amount}`,
    newBalance: user.walletBalance,
    user,
  });
};

module.exports = {
  getMe,
  updateProfile,
  linkCard,
  unlinkCard,
  getAllUsers,
  getUserById,
  adminLinkCard,
  adminUnlinkCard,
  adminTopupWallet,
};
