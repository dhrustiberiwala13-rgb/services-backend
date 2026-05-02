const { z } = require("zod");
const { normalizeIndianPhone } = require("../lib/phone");

const createBookingBody = z.object({
  serviceId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  customerName: z.string().min(2).max(120).trim(),
  phone: z
    .string()
    .min(10)
    .max(16)
    .refine((v) => normalizeIndianPhone(v) !== null, {
      message: "Enter a valid Indian mobile number (10 digits, or +91)."
    }),
  address: z.string().max(500).optional().default(""),
  notes: z.string().max(2000).optional().default("")
});

const listBookingsQuery = z.object({
  page: z.preprocess(
    (v) => (v === undefined || v === null || v === "" ? 1 : v),
    z.coerce.number().int().min(1)
  ),
  limit: z.preprocess(
    (v) => (v === undefined || v === null || v === "" ? 20 : v),
    z.coerce.number().int().min(1).max(100)
  ),
  status: z.enum(["pending", "confirmed", "completed", "cancelled"]).optional()
});

const patchBookingStatus = z.object({
  status: z.enum(["pending", "confirmed", "completed", "cancelled"])
});

const loginBody = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

module.exports = {
  createBookingBody,
  listBookingsQuery,
  patchBookingStatus,
  loginBody
};
