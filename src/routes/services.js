const express = require("express");
const services = require("../data/services");

const router = express.Router();

router.get("/", (_req, res) => {
  res.json(services);
});

module.exports = router;
