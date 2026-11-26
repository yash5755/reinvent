import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import crypto from "crypto";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { apiLimiter } from "./middlewares/rateLimiters.js";
import routes from "./routes/index.js";
import { ensureDefaultCheckpoint } from "./models/index.js";

dotenv.config();

// Refuse to start with a missing or weak signing key (anyone could forge logins).
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET is missing or shorter than 32 characters. Refusing to start.");
  process.exit(1);
}

const app = express();

// Reverse proxies in front of the API (Next.js proxy = 1, ALB + Next.js = 2). Needed so rate limits see the real IP.
app.set("trust proxy", parseInt(process.env.TRUST_PROXY ?? "1", 10));
app.disable("x-powered-by");

// One JSON line per request (CloudWatch can search and alarm on these). No query string, body or headers.
app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  const requestId = req.headers["x-request-id"] || crypto.randomUUID();
  res.setHeader("X-Request-Id", requestId);
  res.on("finish", () => {
    const fullPath = (req.originalUrl || req.url).split("?")[0];
    if (fullPath === "/health" || fullPath === "/health/live") return;
    console.log(JSON.stringify({ t: new Date().toISOString(), id: requestId, method: req.method, path: fullPath, status: res.statusCode, ms: Number((process.hrtime.bigint() - start) / 1000000n), ip: req.ip }));
  });
  next();
});

app.use(helmet({ contentSecurityPolicy: false })); // JSON only; the website sets its own headers
app.use(cookieParser());
app.use(express.json({ limit: "50kb" }));

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim())
  : ["http://localhost:3000"];
app.use(cors({ origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)), credentials: true }));

// Liveness never touches the database; readiness reports 503 while it is unreachable.
app.get("/health/live", (_req, res) => res.status(200).json({ status: "OK" }));
app.get("/health", (_req, res) => {
  const ok = mongoose.connection.readyState === 1;
  res.status(ok ? 200 : 503).json({ status: ok ? "OK" : "DEGRADED", service: "reinvent-mysuru-api", uptime: `${Math.floor(process.uptime())}s`, database: ok ? "connected" : "unavailable" });
});

app.use("/api", apiLimiter);
app.use("/api", routes);
app.use("/api", (_req, res) => res.status(404).json({ message: "Not found" }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err?.type === "entity.too.large") return res.status(413).json({ message: "Request body is too large" });
  if (err?.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON" });
  console.error("Unhandled error:", err?.message);
  res.status(500).json({ message: "Something went wrong" });
});

const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/reinvent-mysuru";

mongoose
  .connect(mongoUri, { maxPoolSize: parseInt(process.env.DB_POOL_SIZE || "20", 10), serverSelectionTimeoutMS: 10000, retryWrites: false })
  .then(async () => {
    console.log("MongoDB connected");
    // Make sure unique indexes exist (idempotent).
    await Promise.all(Object.values(mongoose.models).map((m) => m.init().catch((e) => console.error("index init:", e.message))));
    await ensureDefaultCheckpoint().catch((e) => console.error("default checkpoint:", e.message));
  })
  .catch((err) => {
    // Mongoose does not retry the first connection. Exit so the platform restarts us and alarms fire.
    console.error("MongoDB error:", err?.message || err);
    process.exit(1);
  });

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => console.log(`API running on port ${PORT}`));

const shutdown = (signal) => {
  console.log(`Received ${signal}. Shutting down...`);
  setTimeout(() => process.exit(1), 25000).unref();
  server.close(async () => {
    try { await mongoose.connection.close(); } finally { process.exit(0); }
  });
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", (err) => console.error("Unhandled Promise Rejection:", err));
