const mongoose = require("mongoose");
const { Booking } = require("../models/Booking");
const { buildScheduledAt } = require("../lib/slots");
const { normalizeIndianPhone } = require("../lib/phone");
const { notifyBookingCreated, notifyStatusChange } = require("../lib/notify");

function mapMongoValidation(err) {
  if (err instanceof mongoose.Error.ValidationError) {
    const msg = Object.values(err.errors)
      .map((e) => e.message)
      .join("; ");
    return { status: 400, code: "VALIDATION_ERROR", message: msg };
  }
  return null;
}

async function findByIdempotencyKey(key) {
  if (!key || typeof key !== "string") return null;
  const trimmed = key.trim();
  if (!trimmed || trimmed.length > 200) return null;
  return Booking.findOne({ idempotencyKey: trimmed });
}

async function createBooking(rawBody, idempotencyHeader) {
  const services = require("../data/services");
  const selectedService = services.find((s) => s._id === rawBody.serviceId);
  if (!selectedService) {
    const err = new Error("Service not found");
    err.statusCode = 404;
    err.code = "SERVICE_NOT_FOUND";
    throw err;
  }

  const slot = buildScheduledAt(rawBody.date, rawBody.time);
  if (slot.error) {
    const err = new Error(slot.message);
    err.statusCode = 400;
    err.code = slot.error;
    throw err;
  }

  const phone = normalizeIndianPhone(rawBody.phone);

  const idemKey = idempotencyHeader?.trim();
  if (idemKey) {
    const existing = await findByIdempotencyKey(idemKey);
    if (existing) {
      return { booking: existing.toJSON(), reused: true };
    }
  }

  try {
    const doc = await Booking.create({
      serviceId: rawBody.serviceId,
      scheduledAt: slot.scheduledAt,
      dateLocal: slot.dateLocal,
      timeLocal: slot.timeLocal,
      timezone: slot.timezone,
      customerName: rawBody.customerName,
      phone,
      address: rawBody.address || "",
      notes: rawBody.notes || "",
      status: "pending",
      idempotencyKey: idemKey || undefined
    });
    const json = doc.toJSON();
    notifyBookingCreated(json);
    return { booking: json, reused: false };
  } catch (err) {
    const mapped = mapMongoValidation(err);
    if (mapped) {
      const e = new Error(mapped.message);
      e.statusCode = mapped.status;
      e.code = mapped.code;
      throw e;
    }
    if (err.code === 11000) {
      const idemVal = err.keyValue && err.keyValue.idempotencyKey;
      if (idemVal != null) {
        const existing = await findByIdempotencyKey(String(idemVal));
        if (existing) {
          return { booking: existing.toJSON(), reused: true };
        }
      }
      const e = new Error("This time slot for this service is already booked.");
      e.statusCode = 409;
      e.code = "SLOT_CONFLICT";
      throw e;
    }
    throw err;
  }
}

async function listBookings(query) {
  const filter = {};
  if (query.status) filter.status = query.status;

  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).lean(),
    Booking.countDocuments(filter)
  ]);

  const data = items.map((b) => {
    const { _id, __v, ...rest } = b;
    return { ...rest, id: _id.toString() };
  });

  return {
    data,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit) || 1
    }
  };
}

async function updateBookingStatus(id, status) {
  const prev = await Booking.findById(id);
  if (!prev) {
    const err = new Error("Booking not found");
    err.statusCode = 404;
    err.code = "NOT_FOUND";
    throw err;
  }
  const previousStatus = prev.status;
  prev.status = status;
  await prev.save();
  const json = prev.toJSON();
  notifyStatusChange(json, previousStatus);
  return json;
}

module.exports = {
  createBooking,
  listBookings,
  updateBookingStatus,
  findByIdempotencyKey
};
