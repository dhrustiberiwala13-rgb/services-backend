require("dotenv").config();

const { createApp } = require("./app");
const { connectDb } = require("./db/connect");
const logger = require("./lib/logger");

const PORT = parseInt(process.env.PORT || "5000", 10);

async function main() {
  await connectDb();
  const app = createApp();
  app.listen(PORT, () => {
    const publicUrl = process.env.PUBLIC_URL || `http://localhost:${PORT}`;
    logger.info(`Backend server listening at ${publicUrl}`);
  });
}

main().catch((err) => {
  logger.fatal(err);
  process.exit(1);
});
