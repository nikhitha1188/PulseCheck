const mongoose = require("mongoose");

const monitorSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
      validate: {
        validator(value) {
          try {
            return ["http:", "https:"].includes(new URL(value).protocol);
          } catch {
            return false;
          }
        },
        message: "URL must be a valid HTTP or HTTPS address.",
      },
    },
    state: {
      type: String,
      enum: ["active", "paused"],
      default: "active",
      index: true,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

monitorSchema.index({ owner: 1, state: 1 });

module.exports = mongoose.model("Monitor", monitorSchema);
