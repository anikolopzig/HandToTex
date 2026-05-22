import { Router } from "express";

import { convertWithClaude } from "../providers/claude.js";
import { convertWithGoogle } from "../providers/google.js";
import { convertWithMathpix } from "../providers/mathpix.js";
import { ProviderError } from "../providers/util.js";

const router = Router();

const PROVIDERS = {
  claude: convertWithClaude,
  google: convertWithGoogle,
  mathpix: convertWithMathpix,
};

// POST /api/convert
// JSON body: { image: "<base64 or data URI>", provider?: "claude"|"google"|"mathpix" }
router.post("/", async (req, res) => {
  const { image, provider = "claude" } = req.body || {};

  if (!image || typeof image !== "string") {
    return res
      .status(400)
      .json({ error: "Request body must include a base64 'image' string." });
  }

  const convert = PROVIDERS[provider];
  if (!convert) {
    return res.status(400).json({
      error: `Unknown provider '${provider}'. Use one of: ${Object.keys(
        PROVIDERS
      ).join(", ")}.`,
    });
  }

  try {
    const result = await convert(image);
    return res.json({ provider, ...result });
  } catch (err) {
    // Full detail is logged inside each provider. Here we return only a safe,
    // generic message so credentials and account details are never exposed.
    const status = err instanceof ProviderError ? err.status : 502;
    const message =
      err instanceof ProviderError ? err.message : "Conversion failed.";
    if (!(err instanceof ProviderError)) {
      console.error(`[${provider}] unexpected error:`, err);
    }
    return res.status(status).json({ error: message });
  }
});

export default router;
