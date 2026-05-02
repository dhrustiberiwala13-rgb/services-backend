const { randomUUID } = require("crypto");

function requestId(req, res, next) {
  const id =
    typeof req.headers["x-request-id"] === "string" && req.headers["x-request-id"].trim()
      ? req.headers["x-request-id"].trim().slice(0, 128)
      : randomUUID();
  req.id = id;
  res.setHeader("X-Request-Id", id);
  next();
}

module.exports = { requestId };
