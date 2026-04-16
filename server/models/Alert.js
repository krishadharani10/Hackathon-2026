const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    busId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      default: null,
    },
    type: {
      type: String,
      enum: ['delay', 'cancelled', 'rerouted', 'weather', 'general'],
      required: [true, 'Alert type is required'],
    },
    message: {
      type: String,
      required: [true, 'Alert message is required'],
      trim: true,
    },
    severity: {
      type: String,
      enum: ['info', 'warning', 'critical'],
      default: 'info',
    },
    resolved: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

alertSchema.index({ resolved: 1, createdAt: -1 });
alertSchema.index({ busId: 1 });

module.exports = mongoose.model('Alert', alertSchema);
