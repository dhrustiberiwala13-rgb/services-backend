const dns = require("dns");
const mongoose = require("mongoose");
const logger = require("../lib/logger");

function applyDnsServersFromEnv() {
  const raw = process.env.DNS_SERVERS;
  if (!raw || !raw.trim()) return;
  const servers = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (servers.length === 0) return;
  dns.setServers(servers);
  logger.info({ servers }, "Using custom DNS servers for MongoDB SRV resolution");
}

async function connectDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is required");
  }

  applyDnsServersFromEnv();

  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  logger.info("MongoDB connected");
}

module.exports = { connectDb };
