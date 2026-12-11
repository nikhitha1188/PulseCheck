const assert = require("node:assert/strict");
const { test } = require("node:test");
const dns = require("node:dns").promises;
const axios = require("axios");
const MonitorCheck = require("../models/MonitorCheck");

const { isPublicAddress, performCheck, resolvePublicHost } = require("../services/monitorCheckService");

const replace = (target, key, value) => {
  const original = target[key];
  target[key] = value;
  return () => {
    target[key] = original;
  };
};

test("monitor checks reject private, loopback, link-local, and reserved IP ranges", () => {
  for (const address of [
    "127.0.0.1",
    "10.1.2.3",
    "172.20.1.1",
    "192.168.1.1",
    "169.254.169.254",
    "192.0.2.10",
    "::1",
    "fc00::1",
    "fe80::1",
    "2001:db8::1",
  ]) {
    assert.equal(isPublicAddress(address), false, `${address} should not be public`);
  }
});

test("monitor checks allow globally routable IP addresses", () => {
  assert.equal(isPublicAddress("8.8.8.8"), true);
  assert.equal(isPublicAddress("2606:4700:4700::1111"), true);
});

test("monitor check target resolution rejects private IP literals and credentials", async () => {
  await assert.rejects(resolvePublicHost("http://127.0.0.1"));
  await assert.rejects(resolvePublicHost("https://user:pass@example.com"));
});

test("monitor check persists response status, latency, and up state", async () => {
  let saved;
  let requestOptions;
  const restoreDns = replace(dns, "lookup", async () => [{ address: "8.8.8.8", family: 4 }]);
  const restoreAxios = replace(axios, "get", async (url, options) => {
    requestOptions = options;
    return { status: 204 };
  });
  const restoreCreate = replace(MonitorCheck, "create", async (document) => {
    saved = document;
    return document;
  });

  try {
    const result = await performCheck({ _id: "monitor-1", url: "https://example.com/health" });
    assert.equal(result.isUp, true);
    assert.equal(saved.statusCode, 204);
    assert.equal(saved.monitor, "monitor-1");
    assert.ok(saved.responseTimeMs >= 0);
    assert.equal(requestOptions.timeout, 10000);
    assert.equal(requestOptions.maxRedirects, 0);
  } finally {
    restoreDns();
    restoreAxios();
    restoreCreate();
  }
});

test("monitor timeout is recorded as down without an HTTP status", async () => {
  let saved;
  const restoreDns = replace(dns, "lookup", async () => [{ address: "8.8.8.8", family: 4 }]);
  const restoreAxios = replace(axios, "get", async () => {
    const error = new Error("timeout");
    error.code = "ECONNABORTED";
    throw error;
  });
  const restoreCreate = replace(MonitorCheck, "create", async (document) => {
    saved = document;
    return document;
  });

  try {
    const result = await performCheck({ _id: "monitor-1", url: "https://example.com/health" });
    assert.equal(result.isUp, false);
    assert.equal(saved.statusCode, null);
    assert.equal(saved.failureCategory, "timeout");
    assert.ok(saved.responseTimeMs >= 0);
  } finally {
    restoreDns();
    restoreAxios();
    restoreCreate();
  }
});
