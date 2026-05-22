import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

import convertRouter from "./routes/convert.js";

// Load environment variables from server/.env regardless of cwd.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = process.env.PORT || 3000;

// Base64-encoded images make for large JSON bodies; raise the limit.
app.use(express.json({ limit: "15mb" }));

// API routes
app.use("/api/convert", convertRouter);

// Serve the static client.
const clientDir = path.join(__dirname, "..", "client");
app.use(express.static(clientDir));

// Basic health check.
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Handwriting-to-LaTeX server running at http://localhost:${PORT}`);

  const configured = [];
  if (process.env.ANTHROPIC_API_KEY) configured.push("Claude");
  if (process.env.GOOGLE_VISION_API_KEY) configured.push("Google Vision");
  if (process.env.MATHPIX_APP_ID && process.env.MATHPIX_APP_KEY)
    configured.push("Mathpix");

  if (configured.length === 0) {
    console.warn(
      "Warning: no conversion provider is configured. Set ANTHROPIC_API_KEY, " +
        "GOOGLE_VISION_API_KEY, or MATHPIX_APP_ID/KEY in server/.env."
    );
  } else {
    console.log(`Configured providers: ${configured.join(", ")}`);
  }
});
