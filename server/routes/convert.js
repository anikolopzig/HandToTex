import { Router } from "express";
import multer from "multer";

const router = Router();

// Keep uploads in memory; we forward the bytes straight to Mathpix.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

const MATHPIX_ENDPOINT = "https://api.mathpix.com/v3/text";

// POST /api/convert  (multipart/form-data, field name: "image")
router.post("/", upload.single("image"), async (req, res) => {
  const appId = process.env.MATHPIX_APP_ID;
  const appKey = process.env.MATHPIX_APP_KEY;

  if (!appId || !appKey) {
    return res.status(500).json({
      error: "Server is missing MATHPIX_APP_ID / MATHPIX_APP_KEY.",
    });
  }

  if (!req.file) {
    return res.status(400).json({ error: "No image uploaded (field 'image')." });
  }

  // Mathpix accepts a data URI in the `src` field.
  const dataUri = `data:${req.file.mimetype};base64,${req.file.buffer.toString(
    "base64"
  )}`;

  try {
    const response = await fetch(MATHPIX_ENDPOINT, {
      method: "POST",
      headers: {
        app_id: appId,
        app_key: appKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        src: dataUri,
        formats: ["text", "latex_styled"],
        data_options: {
          include_latex: true,
        },
      }),
    });

    const data = await response.json();

    if (!response.ok || data.error) {
      return res.status(response.status || 502).json({
        error: data.error || "Mathpix request failed.",
        details: data,
      });
    }

    return res.json({
      latex: data.latex_styled || data.text || "",
      text: data.text || "",
      confidence: data.confidence ?? null,
    });
  } catch (err) {
    console.error("Mathpix request error:", err);
    return res.status(502).json({ error: "Failed to reach Mathpix API." });
  }
});

export default router;
