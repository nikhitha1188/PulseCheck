
const Monitor = require("../models/Monitor");
const MonitorCheck = require("../models/MonitorCheck");
const { httpError } = require("../middleware/validateRequest");
const { resolvePublicHost } = require("../services/monitorCheckService");

const list = async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);

  const [monitors, total] = await Promise.all([
    Monitor.find({ owner: req.user.id })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Monitor.countDocuments({ owner: req.user.id }),
  ]);

  res.json({ monitors, page, limit, total });
};

const create = async (req, res) => {
  try {
    await resolvePublicHost(req.body.url);
  } catch (error) {
    throw httpError(
      400,
      "Monitor URL must point to a publicly reachable HTTP or HTTPS address."
    );
  }

  const monitor = await Monitor.create({
    ...req.body,
    owner: req.user.id,
  });

  res.status(201).json({ monitor });
};

const getById = async (req, res) => {
  const monitor = await findOwnedMonitor(req);
  res.json({ monitor });
};

const update = async (req, res) => {
  const monitor = await findOwnedMonitor(req);
  const updates = {};

  for (const field of ["name", "url", "state", "isPublic"]) {
    if (Object.hasOwn(req.body, field)) {
      updates[field] = req.body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    throw httpError(400, "Provide at least one supported monitor field.");
  }

  if (updates.url) {
    try {
      await resolvePublicHost(updates.url);
    } catch (error) {
      throw httpError(
        400,
        "Monitor URL must point to a publicly reachable HTTP or HTTPS address."
      );
    }
  }

  Object.assign(monitor, updates);
  await monitor.save();

  res.json({ monitor });
};

const remove = async (req, res) => {
  const monitor = await findOwnedMonitor(req);

  await Promise.all([
    Monitor.deleteOne({ _id: monitor._id, owner: req.user.id }),
    MonitorCheck.deleteMany({ monitor: monitor._id }),
  ]);

  res.status(204).end();
};

const findOwnedMonitor = async (req) => {
  const monitor = await Monitor.findOne({
    _id: req.params.id,
    owner: req.user.id,
  });

  if (!monitor) {
    throw httpError(404, "Monitor not found.");
  }

  return monitor;
};

module.exports = { create, getById, list, remove, update };
