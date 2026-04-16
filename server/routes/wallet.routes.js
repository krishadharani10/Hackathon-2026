const express = require('express');
const router  = express.Router();
const { verifyToken } = require('../middleware/auth.middleware');

const {
  getBalance,
  topUpWallet,
  getTransactionHistory
} = require('../controllers/wallet.controller');

// All wallet routes are protected
router.use(verifyToken);

// GET /api/wallet/balance
router.get('/balance', getBalance);

// POST /api/wallet/topup
router.post('/topup', topUpWallet);

// GET /api/wallet/transactions
router.get('/transactions', getTransactionHistory);

module.exports = router;
