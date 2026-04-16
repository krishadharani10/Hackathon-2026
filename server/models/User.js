const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required'],
      unique: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number'],
    },
    cardUID: {
      type: String,
      unique: true,
      sparse: true, // sparse index: only indexes documents where cardUID exists (not undefined/missing)
      trim: true,
      // Do NOT set default: null — leave undefined for no-card users so sparse index works
    },
    walletBalance: {
      type: Number,
      default: 0,
      min: [0, 'Wallet balance cannot be negative'],
    },
    role: {
      type: String,
      enum: ['passenger', 'admin', 'kiosk'],
      default: 'passenger',
    },
  },
  {
    timestamps: true, // adds createdAt and updatedAt
  }
);

// Note: mobile and cardUID indexes are created automatically via unique:true / sparse:true in field definition

module.exports = mongoose.model('User', userSchema);
