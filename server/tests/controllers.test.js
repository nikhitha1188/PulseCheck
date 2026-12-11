const assert = require("node:assert/strict");
const { test } = require("node:test");

const User = require("../models/User");
const Monitor = require("../models/Monitor");
const MonitorCheck = require("../models/MonitorCheck");
const authController = require("../controllers/authController");
const monitorController = require("../controllers/monitorController");
const dashboardController = require("../controllers/dashboardController");
const statsService = require("../services/monitorStatsService");

const replace = (target, key, value) => {
  const original = target[key];
  target[key] = value;
  return () => {
    target[key] = original;
  };
};

const response = () => ({
  statusCode: 200,
  body: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
  end() {
    return this;
  },
});

test("registration hashes the password and returns a JWT without password data", async () => {
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";
  const user = { id: "user-1", name: "Monitor Owner", email: "owner@example.com" };
  const restoreFind = replace(User, "findOne", async () => null);
  const restoreCreate = replace(User, "create", async (document) => {
    assert.notEqual(document.password, "password123");
    assert.match(document.password, /^\$2[aby]\$/);
    return user;
  });

  try {
    const res = response();
    await authController.register(
      { body: { name: user.name, email: user.email, password: "password123" } },
      res,
    );
    assert.equal(res.statusCode, 201);
    assert.deepEqual(res.body.user, user);
    assert.equal(typeof res.body.token, "string");
    assert.equal(Object.hasOwn(res.body, "password"), false);
  } finally {
    restoreFind();
    restoreCreate();
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

test("monitor lookup scopes by owner and hides monitors belonging to other users", async () => {
  let filter;
  const restore = replace(Monitor, "findOne", async (query) => {
    filter = query;
    return null;
  });

  try {
    await assert.rejects(
      monitorController.getById(
        { params: { id: "507f1f77bcf86cd799439011" }, user: { id: "owner-a" } },
        response(),
      ),
      { status: 404 },
    );
    assert.deepEqual(filter, {
      _id: "507f1f77bcf86cd799439011",
      owner: "owner-a",
    });
  } finally {
    restore();
  }
});

test("monitor creation always assigns the authenticated owner", async () => {
  let document;
  const monitor = { id: "monitor-1", name: "Site" };
  const restore = replace(Monitor, "create", async (value) => {
    document = value;
    return monitor;
  });

  try {
    const res = response();
    await monitorController.create(
      { body: { name: "Site", url: "https://example.com", owner: "forged" }, user: { id: "owner-a" } },
      res,
    );
    assert.equal(document.owner, "owner-a");
    assert.equal(res.statusCode, 201);
  } finally {
    restore();
  }
});

test("uptime statistics report percentage and average response time", async () => {
  const restore = replace(MonitorCheck, "aggregate", async () => [
    {
      _id: "monitor-1",
      checksCount: 4,
      uptimeRatio: 0.75,
      averageResponseTimeMs: 120,
      latest: { checkedAt: new Date("2026-01-01T00:00:00Z"), isUp: true },
    },
  ]);
  try {
    const stats = await statsService.getMonitorStats(["monitor-1"], new Date(0));
    assert.equal(stats.get("monitor-1").uptimePercentage, 75);
    assert.equal(stats.get("monitor-1").averageResponseTimeMs, 120);
    assert.equal(stats.get("monitor-1").checksCount, 4);
  } finally {
    restore();
  }
});

test("public status controller selects opted-in monitors and never serializes their URLs", async () => {
  const slug = "a".repeat(32);
  const monitor = {
    _id: "monitor-1",
    name: "Public site",
    state: "active",
    isPublic: true,
    url: "https://private-url.example",
  };
  const restoreFindUser = replace(User, "findOne", () => ({
    select: async () => ({ _id: "owner-1", name: "Status" }),
  }));
  const restoreFindMonitor = replace(Monitor, "find", (query) => {
    assert.deepEqual(query, { owner: "owner-1", isPublic: true });
    return {
      select() {
        return this;
      },
      sort() {
        return this;
      },
      lean: async () => [{ ...monitor, url: undefined }],
    };
  });
  const restoreStats = replace(MonitorCheck, "aggregate", async () => []);

  try {
    const res = response();
    await dashboardController.publicStatusPage({ params: { slug } }, res);
    assert.equal(res.body.monitors.length, 1);
    assert.equal(Object.hasOwn(res.body.monitors[0], "url"), false);
  } finally {
    restoreFindUser();
    restoreFindMonitor();
    restoreStats();
  }
});

test("dashboard rejects unsupported statistics ranges", async () => {
  await assert.rejects(
    dashboardController.dashboard(
      { query: { rangeDays: "365" }, user: { id: "owner-1" } },
      response(),
    ),
    { status: 400 },
  );
});
