const express = require("express");
const {
  getStatusPageSettings,
  updateStatusPageSettings,
} = require("../controllers/dashboardController");
const requireAuth = require("../middleware/authMiddleware");
const { requireObject, validateRequest } = require("../middleware/validateRequest");

const router = express.Router();
router.use(requireAuth);
router.get("/me", getStatusPageSettings);
router.patch(
  "/me",
  validateRequest((req) => requireObject(req.body, "Request body")),
  updateStatusPageSettings,
);

module.exports = router;
