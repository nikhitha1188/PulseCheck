const assert = require("node:assert/strict");
const { test } = require("node:test");

const User = require("../models/User");
const Monitor = require("../models/Monitor");
const MonitorCheck = require("../models/MonitorCheck");

test("user schema normalizes email and generates an opaque status slug", () => {
  const user = new User({
    name: "Test User",
    email: "  TEST@example.com ",
    password: "hashed-password",
  });

  assert.equal(user.email, "test@example.com");
  assert.match(user.statusPageSlug, /^[a-f0-9]{32}$/);
  assert.equal(user.statusPageEnabled, true);
  assert.equal(User.schema.path("password").options.select, false);
});

test("monitor schema accepts HTTP URLs and rejects unsupported protocols", async () => {
  const base = { owner: new User()._id, name: "Site" };
  const valid = new Monitor({ ...base, url: "https://example.com" });
  const invalid = new Monitor({ ...base, url: "file:///etc/passwd" });

  await valid.validate();
  await assert.rejects(invalid.validate(), { name: "ValidationError" });
});

test("monitor check schema allows network failures without status or latency", async () => {
  const check = new MonitorCheck({
    monitor: new Monitor()._id,
    isUp: false,
    failureCategory: "timeout",
  });

  await check.validate();
  assert.equal(check.statusCode, null);
  assert.equal(check.responseTimeMs, null);
});
