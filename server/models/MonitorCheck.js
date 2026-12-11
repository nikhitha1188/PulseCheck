const mongoose = require("mongoose");

const monitorCheckSchema = new mongoose.Schema(
  {
    monitor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Monitor",
      required: true,
    },
    checkedAt: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    statusCode: {
      type: Number,
      default: null,
      min: 100,
      max: 599,
    },
    responseTimeMs: {
      type: Number,
      default: null,
      min: 0,
    },
    isUp: {
      type: Boolean,
      required: true,
    },
    failureCategory: {
      type: String,
      enum: ["timeout", "network", "http", null],
      default: null,
    },
  },
  { timestamps: false },
);

monitorCheckSchema.index({ monitor: 1, checkedAt: -1 });

module.exports = mongoose.model("MonitorCheck", monitorCheckSchema);
