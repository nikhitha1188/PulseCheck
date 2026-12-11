const express = require("express");
const { publicStatusPage } = require("../controllers/dashboardController");
const { httpError, validateRequest } = require("../middleware/validateRequest");

const router = express.Router();

router.get(
  "/:slug",
  validateRequest((req) => {
    if (!/^[a-f\d]{32}$/i.test(req.params.slug)) {
      throw httpError(404, "Status page not found.");
    }
  }),
  publicStatusPage,
);

module.exports = router;
