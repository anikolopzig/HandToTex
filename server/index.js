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

app.use(express.json());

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
  if (!process.env.MATHPIX_APP_ID || !process.env.MATHPIX_APP_KEY) {
    console.warn(
      "Warning: MATHPIX_APP_ID / MATHPIX_APP_KEY not set in server/.env — /api/convert will fail."
    );
  }
});
