const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { loginBody } = require("../schemas");
const { timingSafeEqualStr } = require("../lib/phone");

const router = express.Router();

router.post("/login", async (req, res, next) => {
  try {
    const body = loginBody.parse(req.body);
    const expectedEmail = process.env.ADMIN_EMAIL;
    const passwordHash = process.env.ADMIN_PASSWORD_HASH;
    const plainPassword = process.env.ADMIN_PASSWORD;
    const jwtSecret = process.env.JWT_SECRET;

    if (!expectedEmail || !jwtSecret) {
      return res.status(503).json({
        error: {
          code: "AUTH_NOT_CONFIGURED",
          message: "Admin authentication is not configured (ADMIN_EMAIL / JWT_SECRET)."
        }
      });
    }

    if (body.email !== expectedEmail) {
      return res.status(401).json({
        error: {
          code: "INVALID_CREDENTIALS",
          message: "Invalid email or password."
        }
      });
    }

    let passwordOk = false;
    if (passwordHash) {
      passwordOk = await bcrypt.compare(body.password, passwordHash);
    } else if (plainPassword) {
      passwordOk = timingSafeEqualStr(body.password, plainPassword);
    } else {
      return res.status(503).json({
        error: {
          code: "AUTH_NOT_CONFIGURED",
          message: "Set ADMIN_PASSWORD_HASH (recommended) or ADMIN_PASSWORD for development."
        }
      });
    }

    if (!passwordOk) {
      return res.status(401).json({
        error: {
          code: "INVALID_CREDENTIALS",
          message: "Invalid email or password."
        }
      });
    }

    const expiresIn = process.env.JWT_EXPIRES_IN || "12h";
    const token = jwt.sign({ role: "admin", sub: body.email }, jwtSecret, {
      expiresIn
    });

    res.json({
      token,
      tokenType: "Bearer",
      expiresIn
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
