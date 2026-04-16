const mongoose = require('mongoose');

const gateLogSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Booking reference is required'],
    },
    stationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
      required: [true, 'Station is required'],
    },
    entryTime: {
      type: Date,
      default: Date.now,
    },
    method: {
      type: String,
      enum: ['card', 'qr'],
      required: [true, 'Entry method is required'],
    },
  },
  {
    timestamps: true,
  }
);

gateLogSchema.index({ stationId: 1, entryTime: -1 });
gateLogSchema.index({ bookingId: 1 });

module.exports = mongoose.model('GateLog', gateLogSchema);
