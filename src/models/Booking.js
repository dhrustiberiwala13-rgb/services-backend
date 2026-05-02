const mongoose = require("mongoose");

const STATUSES = ["pending", "confirmed", "completed", "cancelled"];

const bookingSchema = new mongoose.Schema(
  {
    serviceId: { type: String, required: true, index: true },
    scheduledAt: { type: Date, required: true, index: true },
    dateLocal: { type: String, required: true },
    timeLocal: { type: String, required: true },
    timezone: { type: String, required: true },
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, default: "", trim: true },
    notes: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: STATUSES,
      default: "pending",
      index: true
    },
    idempotencyKey: { type: String, sparse: true, unique: true }
  },
  { timestamps: true }
);

bookingSchema.index({ serviceId: 1, scheduledAt: 1 }, { unique: true });

bookingSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ versionKey: false });
  obj.id = obj._id.toString();
  delete obj._id;
  return obj;
};

module.exports = {
  Booking: mongoose.model("Booking", bookingSchema),
  STATUSES
};
