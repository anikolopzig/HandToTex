import { ProviderError } from "./util.js";

const MATHPIX_ENDPOINT = "https://api.mathpix.com/v3/text";

// Uses the Mathpix OCR API. Kept available for later — Mathpix is a paid
// service (no free tier), so it's wired up but optional. Requires
// MATHPIX_APP_ID and MATHPIX_APP_KEY in the environment.
export async function convertWithMathpix(image) {
  const appId = process.env.MATHPIX_APP_ID;
  const appKey = process.env.MATHPIX_APP_KEY;
  if (!appId || !appKey) {
    throw new ProviderError(
      "Server is missing Mathpix credentials (MATHPIX_APP_ID / MATHPIX_APP_KEY).",
      500
    );
  }

  // Mathpix accepts a data URI directly in `src`.
  const src = image.startsWith("data:")
    ? image
    : `data:image/png;base64,${image}`;

  let response;
  try {
    response = await fetch(MATHPIX_ENDPOINT, {
      method: "POST",
      headers: {
        app_id: appId,
        app_key: appKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        src,
        formats: ["text", "latex_styled"],
        data_options: { include_latex: true },
      }),
    });
  } catch (err) {
    console.error("[mathpix] network error:", err);
    throw new ProviderError("Could not reach the Mathpix API.", 502);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.error) {
    console.error("[mathpix] upstream error:", response.status, data);
    throw new ProviderError(
      `Mathpix request failed (status ${response.status}).`,
      response.status || 502
    );
  }

  return {
    latex: data.latex_styled || data.text || "",
    text: data.text || "",
    confidence: data.confidence ?? null,
  };
}
