import { ProviderError, parseImage, stripCodeFences } from "./util.js";

const ANTHROPIC_ENDPOINT = "https://api.anthropic.com/v1/messages";

// Defaults to a current vision-capable model; override with ANTHROPIC_MODEL.
const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-4-7";

const PROMPT =
  "You are an OCR engine that transcribes handwritten or printed math and text " +
  "into LaTeX. Transcribe the contents of the image exactly. Respond with ONLY " +
  "the LaTeX source — no commentary, no explanations, and no Markdown code fences.";

// Uses the Anthropic Messages API (vision) to transcribe the image to LaTeX.
// Requires ANTHROPIC_API_KEY in the environment (server-side only).
export async function convertWithClaude(image) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new ProviderError("Server is missing ANTHROPIC_API_KEY.", 500);
  }

  const { mediaType, base64 } = parseImage(image);

  let response;
  try {
    response = await fetch(ANTHROPIC_ENDPOINT, {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 2048,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: { type: "base64", media_type: mediaType, data: base64 },
              },
              { type: "text", text: PROMPT },
            ],
          },
        ],
      }),
    });
  } catch (err) {
    console.error("[claude] network error:", err);
    throw new ProviderError("Could not reach the Claude API.", 502);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // Log full detail server-side; keep the public message generic so we never
    // leak credentials or account/billing information.
    console.error("[claude] upstream error:", response.status, data);
    throw new ProviderError(
      `Claude request failed (status ${response.status}).`,
      response.status
    );
  }

  const latex = stripCodeFences(
    (data.content || [])
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("")
  );

  return { latex, text: latex, confidence: null };
}
