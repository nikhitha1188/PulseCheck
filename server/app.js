const cors = require("cors");
const express = require("express");
const mongoose = require("mongoose");
const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const monitorRoutes = require("./routes/monitorRoutes");
const publicStatusRoutes = require("./routes/publicStatusRoutes");
const statusPageRoutes = require("./routes/statusPageRoutes");

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL,
  }),
);
app.use(express.json({ limit: "100kb" }));

app.get("/", (req, res) => {
  res.send("PulseCheck Server is Running!");
});

app.get("/api/v1/health", (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? "ok" : "unavailable",
    database: databaseConnected ? "connected" : "disconnected",
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/monitors", monitorRoutes);
app.use("/api/v1/status-page", statusPageRoutes);
app.use("/api/v1/public/status", publicStatusRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "The requested resource was not found.",
    },
  });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  const status =
    error.status ||
    error.statusCode ||
    (error.code === 11000 ? 409 : null) ||
    (error.name === "ValidationError" || error.name === "CastError" ? 400 : 500);
  res.status(status).json({
    error: {
      code: status >= 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_ERROR",
      message: status >= 500 ? "An unexpected error occurred." : error.message,
    },
  });
});

module.exports = app;
