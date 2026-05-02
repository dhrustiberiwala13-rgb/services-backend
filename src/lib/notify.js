const logger = require("./logger");

/**
 * Stub for SMS / email / WhatsApp providers (Twilio, SendGrid, Meta API, etc.).
 */
function notifyBookingCreated(booking) {
  if (process.env.DISABLE_NOTIFICATIONS === "true") {
    return;
  }
  logger.info(
    {
      bookingId: booking.id,
      phone: booking.phone,
      status: booking.status
    },
    "Notification stub: booking created (wire SMS/email/WhatsApp providers here)"
  );
}

function notifyStatusChange(booking, previousStatus) {
  if (process.env.DISABLE_NOTIFICATIONS === "true") {
    return;
  }
  logger.info(
    {
      bookingId: booking.id,
      from: previousStatus,
      to: booking.status
    },
    "Notification stub: status changed"
  );
}

module.exports = { notifyBookingCreated, notifyStatusChange };
