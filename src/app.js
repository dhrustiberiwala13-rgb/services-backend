require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const pinoHttp = require("pino-http");
const mongoose = require("mongoose");
const logger = require("./lib/logger");
const { requestId } = require("./middleware/requestId");
const { errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/auth");
const bookingsRoutes = require("./routes/bookings");
const servicesRoutes = require("./routes/services");

function resolveCorsOrigin() {
  const raw = process.env.CORS_ORIGIN;
  if (!raw || !raw.trim()) return true;
  return raw.split(",").map((o) => o.trim());
}

function createApp() {
  const app = express();

  if (process.env.TRUST_PROXY === "true") {
    app.set("trust proxy", 1);
  }

  app.disable("x-powered-by");
  app.use(
    helmet({
      // Default `same-origin` blocks cross-origin consumers from using JSON responses.
      crossOriginResourcePolicy: { policy: "cross-origin" }
    })
  );
  app.use(requestId);
  app.use(
    cors({
      origin: resolveCorsOrigin(),
      credentials: false
    })
  );
  app.use(express.json({ limit: "64kb" }));

  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.id,
      customProps: (req) => ({ requestId: req.id })
    })
  );

  app.get("/api/health", (_req, res) => {
    const state = mongoose.connection.readyState;
    const mongoOk = state === 1;
    const mongoLabel =
      state === 1 ? "connected" : state === 2 ? "connecting" : "disconnected";
    res.json({
      ok: mongoOk,
      mongo: mongoLabel,
      uptime: process.uptime()
    });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/bookings", bookingsRoutes);
  app.use("/api/services", servicesRoutes);

  app.use((_req, res) => {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "Not found" }
    });
  });

  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
