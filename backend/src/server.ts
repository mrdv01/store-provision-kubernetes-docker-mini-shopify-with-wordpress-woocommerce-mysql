import express from "express";
import storeRouter from "./routes/stores";

const app = express();
const port = process.env.PORT || 3001;

// CORS middleware
app.use((_req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  if (_req.method === "OPTIONS") {
    res.sendStatus(200);
    return;
  }
  next();
});

app.use(express.json());

// Simple rate limiter (per-IP, 30 requests per minute)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
app.use((req, res, next) => {
  const ip = req.ip || "unknown";
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60000 });
    next();
    return;
  }

  entry.count++;
  if (entry.count > 30) {
    res.status(429).json({ error: "Too many requests. Try again later." });
    return;
  }
  next();
});

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/", (_req, res) => {
  res.json({
    name: "Store Provisioner API",
    version: "1.0.0",
    endpoints: {
      "GET /stores": "List all stores",
      "POST /stores": "Create a new store",
      "DELETE /stores/:id": "Delete a store",
      "GET /health": "Health check"
    }
  });
});

app.use("/stores", storeRouter);

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Store Provisioner API running on port ${port}`);
  });
}

export default app;
