const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
    },
    busId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      required: [true, 'Bus is required'],
    },
    fromStationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
      required: [true, 'Departure station is required'],
    },
    toStationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
      required: [true, 'Destination station is required'],
    },
    seats: {
      type: Number,
      required: [true, 'Number of seats is required'],
      min: [1, 'Must book at least 1 seat'],
      max: [6, 'Cannot book more than 6 seats'],
    },
    fare: {
      type: Number,
      required: [true, 'Fare is required'],
      min: [0, 'Fare cannot be negative'],
    },
    paymentMethod: {
      type: String,
      enum: ['card', 'qr'],
      required: [true, 'Payment method is required'],
    },
    // base64 QR image — only for qr flow
    qrPayload: {
      type: String,
      default: null,
    },
    // UUID token used for gate validation — omit entirely for card payments (sparse index)
    qrToken: {
      type: String,
      unique: true,
      sparse: true,
      // Do NOT set default: null — keep undefined for card bookings so sparse index works
    },
    status: {
      type: String,
      enum: ['confirmed', 'used', 'expired'],
      default: 'confirmed',
    },
    bookedAt: {
      type: Date,
      default: Date.now,
    },
    // QR expiry (5 minutes from issue for QR flow)
    expiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ userId: 1, bookedAt: -1 });
// qrToken index auto-created via unique:true + sparse:true in field definition
bookingSchema.index({ status: 1 });
bookingSchema.index({ busId: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
