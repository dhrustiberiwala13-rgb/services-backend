const crypto = require("crypto");

/**
 * Normalizes Indian mobile input to E.164 +91XXXXXXXXXX.
 */
function normalizeIndianPhone(input) {
  const d = String(input).replace(/[\s-]/g, "");
  if (/^[6-9]\d{9}$/.test(d)) return `+91${d}`;
  if (/^\+91[6-9]\d{9}$/.test(d)) return d;
  if (/^91[6-9]\d{9}$/.test(d)) return `+${d}`;
  return null;
}

function timingSafeEqualStr(a, b) {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

module.exports = { normalizeIndianPhone, timingSafeEqualStr };
