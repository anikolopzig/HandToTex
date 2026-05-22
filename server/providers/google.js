import { ProviderError, parseImage } from "./util.js";

const VISION_ENDPOINT = "https://vision.googleapis.com/v1/images:annotate";

// Uses Google Cloud Vision (DOCUMENT_TEXT_DETECTION). The free tier covers
// 1000 units/month. Requires GOOGLE_VISION_API_KEY in the environment.
//
// NOTE: Vision returns plain OCR text, not LaTeX. For math you'll likely need
// to clean up the result by hand — the editable textarea is there for that.
export async function convertWithGoogle(image) {
  const apiKey = process.env.GOOGLE_VISION_API_KEY;
  if (!apiKey) {
    throw new ProviderError("Server is missing GOOGLE_VISION_API_KEY.", 500);
  }

  const { base64 } = parseImage(image);

  let response;
  try {
    response = await fetch(
      `${VISION_ENDPOINT}?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          requests: [
            {
              image: { content: base64 },
              features: [{ type: "DOCUMENT_TEXT_DETECTION" }],
            },
          ],
        }),
      }
    );
  } catch (err) {
    console.error("[google] network error:", err);
    throw new ProviderError("Could not reach the Google Vision API.", 502);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    console.error("[google] upstream error:", response.status, data);
    throw new ProviderError(
      `Google Vision request failed (status ${response.status}).`,
      response.status
    );
  }

  const result = data?.responses?.[0];
  if (result?.error) {
    console.error("[google] annotation error:", result.error);
    throw new ProviderError("Google Vision could not process the image.", 502);
  }

  const text = (result?.fullTextAnnotation?.text || "").trim();
  return { latex: text, text, confidence: null };
}
