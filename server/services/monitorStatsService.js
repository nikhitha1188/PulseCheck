const MonitorCheck = require("../models/MonitorCheck");

const getMonitorStats = async (monitorIds, since) => {
  if (monitorIds.length === 0) return new Map();

  const rows = await MonitorCheck.aggregate([
    { $match: { monitor: { $in: monitorIds }, checkedAt: { $gte: since } } },
    { $sort: { checkedAt: -1 } },
    {
      $group: {
        _id: "$monitor",
        checksCount: { $sum: 1 },
        uptimeRatio: {
          $avg: { $cond: ["$isUp", 1, 0] },
        },
        averageResponseTimeMs: { $avg: "$responseTimeMs" },
        latest: {
          $first: {
            checkedAt: "$checkedAt",
            statusCode: "$statusCode",
            responseTimeMs: "$responseTimeMs",
            isUp: "$isUp",
          },
        },
      },
    },
  ]);

  return new Map(
    rows.map((row) => [
      String(row._id),
      {
        checksCount: row.checksCount,
        uptimePercentage: row.uptimeRatio * 100,
        averageResponseTimeMs: row.averageResponseTimeMs,
        latestCheck: row.latest,
      },
    ]),
  );
};

const buildMonitorSummary = (monitor, stats) => ({
  id: String(monitor._id),
  name: monitor.name,
  state: monitor.state,
  ...(monitor.url ? { url: monitor.url } : {}),
  isPublic: monitor.isPublic,
  latestCheck: stats ? stats.latestCheck : null,
  uptimePercentage: stats ? stats.uptimePercentage : null,
  averageResponseTimeMs: stats ? stats.averageResponseTimeMs : null,
  checksCount: stats ? stats.checksCount : 0,
});

module.exports = { buildMonitorSummary, getMonitorStats };
