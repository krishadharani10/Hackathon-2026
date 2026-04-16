const mongoose = require('mongoose');

const busSchema = new mongoose.Schema(
  {
    busNumber: {
      type: String,
      required: [true, 'Bus number is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    routeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      required: [true, 'Route is required'],
    },
    totalSeats: {
      type: Number,
      required: [true, 'Total seat count is required'],
      min: [1, 'Bus must have at least 1 seat'],
    },
    bookedSeats: {
      type: Number,
      default: 0,
      min: [0, 'Booked seats cannot be negative'],
    },
    currentLat: {
      type: Number,
      default: null,
    },
    currentLng: {
      type: Number,
      default: null,
    },
    nextStationETA: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['on-time', 'delayed', 'cancelled'],
      default: 'on-time',
    },
    // Used by the bus location simulator to track position along route coordinates
    routeCoordIndex: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

busSchema.index({ routeId: 1 });
busSchema.index({ status: 1 });
busSchema.index({ nextStationETA: 1 });

// Virtual: available seats
busSchema.virtual('availableSeats').get(function () {
  return this.totalSeats - this.bookedSeats;
});

module.exports = mongoose.model('Bus', busSchema);
