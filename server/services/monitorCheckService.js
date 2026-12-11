const dns = require("node:dns").promises;
const http = require("node:http");
const https = require("node:https");
const net = require("node:net");
const { performance } = require("node:perf_hooks");
const axios = require("axios");
const MonitorCheck = require("../models/MonitorCheck");

const isPublicAddress = (address) => {
  const family = net.isIP(address);
  if (family === 4) {
    const [a, b] = address.split(".").map(Number);
    return !(
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 0 || b === 88 || b === 168)) ||
      (a === 198 && b === 51) ||
      (a === 203 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (family !== 6) return false;

  const normalized = address.toLowerCase().split("%")[0];
  if (normalized.startsWith("::ffff:")) {
    return isPublicAddress(normalized.slice(7));
  }
  const expanded = expandIpv6(normalized);
  if (!expanded) return false;
  const value = BigInt(`0x${expanded.join("")}`);
  const globalUnicast = (value >> 125n) === 1n;
  const documentationPrefix = value >> 96n === 0x20010db8n;
  const transitionPrefix = value >> 112n === 0x2002n;
  return globalUnicast && !documentationPrefix && !transitionPrefix;
};

const expandIpv6 = (address) => {
  const halves = address.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if ((halves.length === 1 && missing !== 0) || missing < 0) return null;
  const parts = [...left, ...Array(missing).fill("0"), ...right];
  if (parts.length !== 8 || parts.some((part) => !/^[a-f\d]{1,4}$/i.test(part))) return null;
  return parts.map((part) => part.padStart(4, "0"));
};

const resolvePublicHost = async (url) => {
  const parsed = new URL(url);
  if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw new Error("Monitor URL is not allowed.");
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, "");
  const literalFamily = net.isIP(hostname);
  const addresses = literalFamily
    ? [{ address: hostname, family: literalFamily }]
    : await dns.lookup(hostname, { all: true, verbatim: true });

  if (addresses.length === 0 || addresses.some(({ address }) => !isPublicAddress(address))) {
    throw new Error("Monitor host resolves to a non-public network address.");
  }

  return addresses;
};

const createPinnedLookup = (addresses) => (hostname, options, callback) => {
  const result = addresses[0];
  if (options && options.all) {
    return callback(null, addresses);
  }
  return callback(null, result.address, result.family);
};

const performCheck = async (monitor) => {
  const startedAt = performance.now();
  let statusCode = null;
  let responseTimeMs = null;
  let isUp = false;
  let failureCategory = "network";

  try {
    const addresses = await resolvePublicHost(monitor.url);
    const lookup = createPinnedLookup(addresses);
    const response = await axios.get(monitor.url, {
      timeout: 10000,
      maxRedirects: 0,
      maxContentLength: 1024 * 1024,
      maxBodyLength: 1024 * 1024,
      responseType: "text",
      validateStatus: () => true,
      proxy: false,
      httpAgent: new http.Agent({ lookup }),
      httpsAgent: new https.Agent({ lookup }),
    });
    responseTimeMs = Math.round(performance.now() - startedAt);
    statusCode = response.status;
    isUp = statusCode >= 200 && statusCode < 400;
    failureCategory = isUp ? null : "http";
  } catch (error) {
    responseTimeMs = Math.round(performance.now() - startedAt);
    failureCategory =
      error.code === "ECONNABORTED" || error.code === "ETIMEDOUT" ? "timeout" : "network";
  }

  return MonitorCheck.create({
    monitor: monitor._id,
    checkedAt: new Date(),
    statusCode,
    responseTimeMs,
    isUp,
    failureCategory,
  });
};

module.exports = { isPublicAddress, performCheck, resolvePublicHost };
