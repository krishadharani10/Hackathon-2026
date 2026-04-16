const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema(
  {
    stationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
      required: true,
    },
    order: {
      type: Number,
      required: true,
    },
    distanceFromPrevKm: {
      type: Number,
      default: 0, // 0 for the first stop
    },
  },
  { _id: false }
);

const scheduleSchema = new mongoose.Schema(
  {
    firstBusTime: { type: String, default: '05:30' }, // HH:MM
    lastBusTime: { type: String, default: '23:00' },
    frequencyMinutes: { type: Number, default: 12 },
  },
  { _id: false }
);

const routeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Route name is required'],
      trim: true,
    },
    stops: {
      type: [stopSchema],
      validate: {
        validator: (v) => v.length >= 2,
        message: 'A route must have at least 2 stops',
      },
    },
    schedule: {
      type: scheduleSchema,
      default: () => ({}),
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

routeSchema.index({ isActive: 1 });

module.exports = mongoose.model('Route', routeSchema);
