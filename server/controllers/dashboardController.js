
const Monitor = require("../models/Monitor");
const MonitorCheck = require("../models/MonitorCheck");
const User = require("../models/User");
const { httpError } = require("../middleware/validateRequest");
const {
  buildMonitorSummary,
  getMonitorStats,
} = require("../services/monitorStatsService");

const parseDays = (value) => {
  const days = value === undefined ? 30 : Number(value);

  if (!Number.isInteger(days) || days < 1 || days > 90) {
    throw httpError(400, "rangeDays must be an integer from 1 to 90.");
  }

  return days;
};

const dashboard = async (req, res) => {
  const days = parseDays(req.query.rangeDays);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const monitors = await Monitor.find({
    owner: req.user.id,
  })
    .sort({ createdAt: -1 })
    .lean();

  const stats = await getMonitorStats(
    monitors.map((monitor) => monitor._id),
    since,
  );

  res.json({
    rangeDays: days,
    monitors: monitors.map((monitor) =>
      buildMonitorSummary(monitor, stats.get(String(monitor._id))),
    ),
  });
};

const history = async (req, res) => {
  const monitor = await Monitor.findOne({
    _id: req.params.id,
    owner: req.user.id,
  }).select("_id");

  if (!monitor) {
    throw httpError(404, "Monitor not found.");
  }

  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 100);

  const query = {
    monitor: monitor._id,
  };

  if (req.query.from) {
    query.checkedAt = {
      ...query.checkedAt,
      $gte: new Date(req.query.from),
    };
  }

  if (req.query.to) {
    query.checkedAt = {
      ...query.checkedAt,
      $lte: new Date(req.query.to),
    };
  }

  const [checks, total] = await Promise.all([
    MonitorCheck.find(query)
      .select("checkedAt statusCode responseTimeMs isUp failureCategory")
      .sort({ checkedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    MonitorCheck.countDocuments(query),
  ]);

  res.json({
    monitorId: String(monitor._id),
    page,
    limit,
    total,
    checks,
  });
};

const getStatusPageSettings = async (req, res) => {
  const user = await User.findById(req.user.id).select(
    "statusPageSlug statusPageEnabled",
  );

  if (!user) {
    throw httpError(404, "User not found.");
  }

  res.json({
    enabled: user.statusPageEnabled,
    slug: user.statusPageSlug,
  });
};

const updateStatusPageSettings = async (req, res) => {
  if (
    typeof req.body.enabled !== "boolean" ||
    Object.keys(req.body).length !== 1
  ) {
    throw httpError(400, "Provide only an enabled boolean.");
  }

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { statusPageEnabled: req.body.enabled },
    {
      new: true,
      runValidators: true,
      select: "statusPageSlug statusPageEnabled",
    },
  );

  if (!user) {
    throw httpError(404, "User not found.");
  }

  res.json({
    enabled: user.statusPageEnabled,
    slug: user.statusPageSlug,
  });
};

const publicStatusPage = async (req, res) => {
  const user = await User.findOne({
    statusPageSlug: req.params.slug,
    statusPageEnabled: true,
  }).select("name");

  if (!user) {
    throw httpError(404, "Status page not found.");
  }

  const monitors = await Monitor.find({
    owner: user._id,
    isPublic: true,
  })
    .select("name state isPublic")
    .sort({ createdAt: 1 })
    .lean();

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const stats = await getMonitorStats(
    monitors.map((monitor) => monitor._id),
    since,
  );

  res.json({
    name: user.name,
    updatedAt: new Date(),
    monitors: monitors.map((monitor) =>
      buildMonitorSummary(monitor, stats.get(String(monitor._id))),
    ),
  });
};

const validateHistoryQuery = (req, res, next) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 100);

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 500
  ) {
    return next(
      httpError(
        400,
        "Pagination must use a positive page and a limit from 1 to 500.",
      ),
    );
  }

  for (const key of ["from", "to"]) {
    if (req.query[key] && Number.isNaN(Date.parse(req.query[key]))) {
      return next(httpError(400, `${key} must be a valid date.`));
    }
  }

  if (
    req.query.from &&
    req.query.to &&
    new Date(req.query.from) > new Date(req.query.to)
  ) {
    return next(
      httpError(400, "from must be earlier than or equal to to."),
    );
  }

  return next();
};

module.exports = {
  dashboard,
  getStatusPageSettings,
  history,
  parseDays,
  publicStatusPage,
  updateStatusPageSettings,
  validateHistoryQuery,
};
