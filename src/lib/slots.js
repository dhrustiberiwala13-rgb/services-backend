const { DateTime } = require("luxon");

function getSlotConfig() {
  const timezone = process.env.DEFAULT_TIMEZONE || "Asia/Kolkata";
  const start = process.env.BUSINESS_HOURS_START || "09:00";
  const end = process.env.BUSINESS_HOURS_END || "18:00";
  const slotMinutes = Number(process.env.SLOT_DURATION_MINUTES || "60", 10);
  return { timezone, start, end, slotMinutes };
}

function parseHm(hm) {
  const [h, m] = hm.split(":").map(Number);
  return { hour: h, minute: m };
}

/**
 * Validates date (YYYY-MM-DD) + time (HH:mm) in configured TZ.
 * Returns UTC Date for scheduled instant or { error }.
 */
function buildScheduledAt(dateStr, timeStr) {
  const { timezone, start, end, slotMinutes } = getSlotConfig();

  const dt = DateTime.fromISO(`${dateStr}T${timeStr}`, { zone: timezone });
  if (!dt.isValid) {
    return { error: "INVALID_DATETIME", message: "Invalid date or time for the configured timezone." };
  }

  const now = DateTime.now().setZone(timezone);
  if (dt < now.startOf("day")) {
    return { error: "PAST_DATE", message: "Booking date cannot be in the past." };
  }
  if (dt <= now) {
    return { error: "PAST_SLOT", message: "Choose a future date and time." };
  }

  const startDt = DateTime.fromISO(`${dateStr}T${start}`, { zone: timezone });
  const endDt = DateTime.fromISO(`${dateStr}T${end}`, { zone: timezone });

  if (dt < startDt || dt >= endDt) {
    return {
      error: "OUTSIDE_HOURS",
      message: `Choose a time between ${start} and ${end} (${timezone}).`
    };
  }

  const { hour: sh, minute: sm } = parseHm(start);
  const open = dt.set({ hour: sh, minute: sm, second: 0, millisecond: 0 });
  const diffMin = dt.diff(open, "minutes").minutes;
  if (diffMin < 0 || Math.round(diffMin) % slotMinutes !== 0) {
    return {
      error: "BAD_SLOT",
      message: `Time must align to ${slotMinutes}-minute slots starting ${start}.`
    };
  }

  const lastSlotStart = endDt.minus({ minutes: slotMinutes });
  if (dt > lastSlotStart) {
    return {
      error: "BAD_SLOT",
      message: `Last bookable slot starts at ${lastSlotStart.toFormat("HH:mm")}.`
    };
  }

  return {
    scheduledAt: dt.toUTC().toJSDate(),
    dateLocal: dt.toFormat("yyyy-MM-dd"),
    timeLocal: dt.toFormat("HH:mm"),
    timezone
  };
}

module.exports = { buildScheduledAt, getSlotConfig };
