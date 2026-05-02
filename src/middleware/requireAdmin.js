const jwt = require("jsonwebtoken");

function requireAdmin(req, res, next) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(503).json({
      error: {
        code: "AUTH_NOT_CONFIGURED",
        message: "JWT_SECRET is not configured on the server."
      }
    });
  }

  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Missing or invalid Authorization header."
      }
    });
  }

  try {
    const payload = jwt.verify(match[1], secret);
    if (payload.role !== "admin") {
      return res.status(403).json({
        error: { code: "FORBIDDEN", message: "Admin access required." }
      });
    }
    req.admin = payload;
    next();
  } catch {
    return res.status(401).json({
      error: { code: "INVALID_TOKEN", message: "Invalid or expired token." }
    });
  }
}

module.exports = { requireAdmin };
