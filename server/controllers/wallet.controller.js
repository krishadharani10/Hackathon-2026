const mongoose = require('mongoose');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

// ─────────────────────────────────────────────────────────
// GET /api/wallet/balance
// Protected (passenger)
// ─────────────────────────────────────────────────────────
const getBalance = async (req, res) => {
  try {
    // req.user might be slightly stale if modified in another process,
    // so let's fetch fresh balance from DB
    const user = await User.findById(req.user._id).select('walletBalance');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    return res.status(200).json({ balance: user.walletBalance });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch balance' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/wallet/topup
// Protected (passenger)
// Body: { amount }
// Note: In Phase 8/9 this would be a webhook from razorpay,
// but for now it's a direct top-up endpoint for the hackathon.
// ─────────────────────────────────────────────────────────
const topUpWallet = async (req, res) => {
  try {
    const amount = parseFloat(req.body.amount);

    if (!amount || amount <= 0 || isNaN(amount)) {
      throw new Error('Please provide a valid positive amount');
    }

    // 1. Update User Balance
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $inc: { walletBalance: amount } },
      { new: true }
    );

    if (!user) throw new Error('User not found');

    // 2. Create Transaction Ledger Entry
    const transaction = new Transaction({
      userId: user._id,
      type: 'credit',
      amount: amount,
      description: `Wallet Top-up`
    });
    
    await transaction.save();

    return res.status(200).json({
      message: `Successfully added ₹${amount} to wallet`,
      newBalance: user.walletBalance,
      transaction
    });

  } catch (error) {
    return res.status(400).json({ message: error.message || 'Top-up failed' });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/wallet/transactions
// Protected (passenger)
// Query: ?page=1&limit=10
// ─────────────────────────────────────────────────────────
const getTransactionHistory = async (req, res) => {
  try {
    const page  = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip  = (page - 1) * limit;

    const [transactions, total] = await Promise.all([
      Transaction.find({ userId: req.user._id })
        .populate({
          path: 'bookingId',
          select: 'busId fromStationId toStationId',
          populate: [
            { path: 'busId', select: 'busNumber routeId' },
            { path: 'fromStationId', select: 'name' },
            { path: 'toStationId', select: 'name' }
          ]
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Transaction.countDocuments({ userId: req.user._id })
    ]);

    return res.status(200).json({
      transactions,
      page,
      pages: Math.ceil(total / limit),
      total
    });

  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch transaction history' });
  }
};

module.exports = {
  getBalance,
  topUpWallet,
  getTransactionHistory
};
