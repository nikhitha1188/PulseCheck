const express = require("express");
const {
  create,
  getById,
  list,
  remove,
  update,
} = require("../controllers/monitorController");
const { history, validateHistoryQuery } = require("../controllers/dashboardController");
const requireAuth = require("../middleware/authMiddleware");
const { httpError, requireObject, validateRequest } = require("../middleware/validateRequest");

const router = express.Router();
router.use(requireAuth);

const validateMonitor = (partial = false) =>
  validateRequest((req) => {
    requireObject(req.body, "Request body");
    const allowed = new Set(["name", "url", "state", "isPublic"]);
    for (const key of Object.keys(req.body)) {
      if (!allowed.has(key)) throw httpError(400, `Unsupported monitor field: ${key}.`);
    }
    if (!partial || Object.hasOwn(req.body, "name")) {
      if (typeof req.body.name !== "string" || !req.body.name.trim() || req.body.name.trim().length > 100) {
        throw httpError(400, "Name must contain 1 to 100 characters.");
      }
    }
    if (!partial || Object.hasOwn(req.body, "url")) {
      if (typeof req.body.url !== "string" || req.body.url.length > 2048) {
        throw httpError(400, "A valid HTTP or HTTPS URL is required.");
      }
      let parsed;
      try {
        parsed = new URL(req.body.url);
      } catch {
        throw httpError(400, "A valid HTTP or HTTPS URL is required.");
      }
      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw httpError(400, "A valid HTTP or HTTPS URL is required.");
      }
    }
    if (Object.hasOwn(req.body, "state") && !["active", "paused"].includes(req.body.state)) {
      throw httpError(400, "State must be active or paused.");
    }
    if (Object.hasOwn(req.body, "isPublic") && typeof req.body.isPublic !== "boolean") {
      throw httpError(400, "isPublic must be a boolean.");
    }
  });

const validateId = validateRequest((req) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) throw httpError(400, "Monitor id is invalid.");
});

const validatePagination = validateRequest((req) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw httpError(400, "Pagination must use a positive page and a limit from 1 to 100.");
  }
});

router.get("/", validatePagination, list);
router.post("/", validateMonitor(), create);
router.get("/:id/checks", validateId, validateHistoryQuery, history);
router.get("/:id", validateId, getById);
router.patch("/:id", validateId, validateMonitor(true), update);
router.delete("/:id", validateId, remove);

module.exports = router;
