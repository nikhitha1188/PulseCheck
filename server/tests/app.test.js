const assert = require("node:assert/strict");
const http = require("node:http");
const { after, before, test } = require("node:test");

const app = require("../app");

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

const request = (path) =>
  new Promise((resolve, reject) => {
    http
      .get(`${baseUrl}${path}`, (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          body += chunk;
        });
        response.on("end", () => {
          resolve({ status: response.statusCode, body });
        });
      })
      .on("error", reject);
  });

const postJson = (path, body) =>
  new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const outgoing = http.request(
      `${baseUrl}${path}`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "content-length": Buffer.byteLength(data),
        },
      },
      (response) => {
        let responseBody = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          responseBody += chunk;
        });
        response.on("end", () => {
          resolve({ status: response.statusCode, body: responseBody });
        });
      },
    );
    outgoing.on("error", reject);
    outgoing.end(data);
  });

test("root route retains the server response", async () => {
  const response = await request("/");
  assert.equal(response.status, 200);
  assert.equal(response.body, "PulseCheck Server is Running!");
});

test("health route reports database readiness", async () => {
  const response = await request("/api/v1/health");
  assert.equal(response.status, 503);
  assert.deepEqual(JSON.parse(response.body), {
    status: "unavailable",
    database: "disconnected",
  });
});

test("unknown routes return a consistent not-found response", async () => {
  const response = await request("/does-not-exist");
  assert.equal(response.status, 404);
  assert.deepEqual(JSON.parse(response.body), {
    error: {
      code: "NOT_FOUND",
      message: "The requested resource was not found.",
    },
  });
});

test("registration validates input before accessing persistence", async () => {
  const response = await postJson("/api/v1/auth/register", {
    email: "not-an-email",
    password: "short",
  });
  assert.equal(response.status, 400);
  assert.deepEqual(JSON.parse(response.body), {
    error: { code: "REQUEST_ERROR", message: "Name must contain 1 to 80 characters." },
  });
});

test("dashboard endpoint requires authentication", async () => {
  const response = await request("/api/v1/dashboard");
  assert.equal(response.status, 401);
  assert.equal(JSON.parse(response.body).error.code, "REQUEST_ERROR");
});

test("public status endpoint rejects invalid slug shapes", async () => {
  const response = await request("/api/v1/public/status/not-a-slug");
  assert.equal(response.status, 404);
  assert.equal(JSON.parse(response.body).error.message, "Status page not found.");
});
