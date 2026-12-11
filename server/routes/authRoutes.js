const express = require("express");
const { login, register } = require("../controllers/authController");
const { requireObject, validateRequest } = require("../middleware/validateRequest");

const router = express.Router();

const validateCredentials = (requireName) =>
  validateRequest((req) => {
    requireObject(req.body, "Request body");
    const { name, email, password } = req.body;
    if (requireName && (typeof name !== "string" || !name.trim() || name.trim().length > 80)) {
      const error = new Error("Name must contain 1 to 80 characters.");
      error.status = 400;
      throw error;
    }
    if (
      typeof email !== "string" ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      const error = new Error("A valid email is required.");
      error.status = 400;
      throw error;
    }
    if (typeof password !== "string" || password.length < 8 || password.length > 128) {
      const error = new Error("Password must contain 8 to 128 characters.");
      error.status = 400;
      throw error;
    }
  });

router.post("/register", validateCredentials(true), register);
router.post("/login", validateCredentials(false), login);

module.exports = router;
