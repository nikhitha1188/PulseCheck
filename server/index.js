require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");
const mongoose = require("mongoose");
const { startMonitorScheduler } = require("./jobs/monitorScheduler");

const validateConfig = () => {
  const required = ["MONGODB_URI", "JWT_SECRET", "CLIENT_URL"];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  if (process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters long.");
  }

  const port = Number(process.env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }

  let clientUrl;
  try {
    clientUrl = new URL(process.env.CLIENT_URL);
  } catch {
    throw new Error("CLIENT_URL must be a valid absolute URL.");
  }
  if (!["http:", "https:"].includes(clientUrl.protocol)) {
    throw new Error("CLIENT_URL must use HTTP or HTTPS.");
  }

  if (!/^mongodb(\+srv)?:\/\//.test(process.env.MONGODB_URI)) {
    throw new Error("MONGODB_URI must be a valid MongoDB connection URI.");
  }

  return port;
};

const start = async () => {
  const port = validateConfig();
  await connectDB();

  const server = app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
  const scheduler = startMonitorScheduler();

  const shutdown = async () => {
    scheduler.stop();
    server.close(async () => {
      await mongoose.disconnect();
      process.exitCode = 0;
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
};

start().catch((error) => {
  console.error(`Server startup failed: ${error.message}`);
  process.exitCode = 1;
});

module.exports = { validateConfig };
