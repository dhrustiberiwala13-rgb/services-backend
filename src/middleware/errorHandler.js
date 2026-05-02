const { ZodError } = require("zod");
const logger = require("../lib/logger");

function errorHandler(err, req, res, _next) {
  if (res.headersSent) {
    return;
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request",
        details: err.flatten()
      }
    });
  }

  const status = err.statusCode && Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const code = err.code && typeof err.code === "string" ? err.code : "INTERNAL_ERROR";

  if (status === 500) {
    logger.error({ err, requestId: req.id }, err.message || "Unhandled error");
    return res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong. Please try again later."
      }
    });
  }

  return res.status(status).json({
    error: {
      code,
      message: err.message || "Request failed"
    }
  });
}

module.exports = { errorHandler };
