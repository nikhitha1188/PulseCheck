const express = require("express");
const { dashboard, parseDays } = require("../controllers/dashboardController");
const requireAuth = require("../middleware/authMiddleware");
const { validateRequest } = require("../middleware/validateRequest");

const router = express.Router();
router.use(requireAuth);
router.get(
  "/",
  validateRequest((req) => parseDays(req.query.rangeDays)),
  dashboard,
);

module.exports = router;
