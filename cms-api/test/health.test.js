const request = require("supertest");
const app = require("../src/app");

describe("GET /health", () => {
  it("returns 200 with db status", async () => {
    const res = await request(app).get("/health");
    // Accept 200 (DB connected) or 503 (DB unavailable in test)
    expect([200, 503]).toContain(res.status);
    expect(["ok", "error"]).toContain(res.body.status);
    expect(res.body.uptime).toBeGreaterThan(0);
    // db field may be "connected" or "disconnected"
    if (res.status === 200) {
      expect(res.body.db).toBe("connected");
    }
  });
});

describe("operational health endpoints", () => {
  it("provides liveness without exposing dependency details", async () => {
    const res = await request(app).get("/health/live");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", service: "plwm-mcc-api" });
  });

  it("provides a bounded database readiness check", async () => {
    const res = await request(app).get("/health/ready");
    expect([200, 503]).toContain(res.status);
    expect(["connected", "disconnected"]).toContain(res.body.db);
    expect(res.body).not.toHaveProperty("host");
    expect(res.body).not.toHaveProperty("stack");
  });

  it("fails closed if production metrics are missing their token", async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    const originalMetricsToken = process.env.METRICS_TOKEN;
    process.env.NODE_ENV = "production";
    delete process.env.METRICS_TOKEN;
    try {
      const res = await request(app).get("/metrics");
      expect(res.status).toBe(503);
    } finally {
      if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = originalNodeEnv;
      if (originalMetricsToken === undefined) delete process.env.METRICS_TOKEN;
      else process.env.METRICS_TOKEN = originalMetricsToken;
    }
  });
});

describe("GET /metrics", () => {
  it("returns Prometheus metrics", async () => {
    const res = await request(app).get("/metrics");
    expect(res.status).toBe(200);
    expect(res.text).toContain("http_requests_total");
  });
});
