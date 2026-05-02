const express = require("express");
const rateLimit = require("express-rate-limit");
const mongoose = require("mongoose");
const {
  createBookingBody,
  listBookingsQuery,
  patchBookingStatus
} = require("../schemas");
const bookingService = require("../services/bookingService");
const { requireAdmin } = require("../middleware/requireAdmin");

const router = express.Router();

const bookingCreateLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  max: Number(process.env.RATE_LIMIT_BOOKING_MAX || 50),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Too many booking attempts. Try again later." } }
});

router.post("/", bookingCreateLimiter, async (req, res, next) => {
  try {
    const body = createBookingBody.parse(req.body);
    const idem = req.get("Idempotency-Key");
    const result = await bookingService.createBooking(body, idem);
    const statusCode = result.reused ? 200 : 201;
    res.status(statusCode).json({
      message: result.reused
        ? "Booking already submitted (idempotent replay)."
        : "Booking created successfully.",
      booking: result.booking
    });
  } catch (err) {
    next(err);
  }
});

router.get("/", requireAdmin, async (req, res, next) => {
  try {
    const query = listBookingsQuery.parse(req.query);
    const payload = await bookingService.listBookings(query);
    res.json(payload);
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/status", requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: { code: "INVALID_ID", message: "Invalid booking id." }
      });
    }
    const body = patchBookingStatus.parse(req.body);
    const booking = await bookingService.updateBookingStatus(id, body.status);
    res.json({ message: "Status updated.", booking });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
