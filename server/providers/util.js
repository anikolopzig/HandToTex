// Shared helpers for conversion providers.

// Error type whose message is safe to return to the client.
// Anything thrown that is NOT a ProviderError is treated as opaque and
// surfaced to the client only as a generic message (full detail is logged).
export class ProviderError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = "ProviderError";
    this.status = status;
  }
}

// Accepts a data URI ("data:image/png;base64,....") or a raw base64 string and
// returns the media type plus the bare base64 payload.
export function parseImage(image) {
  const match = /^data:([^;]+);base64,(.*)$/s.exec(image);
  if (match) {
    return { mediaType: match[1], base64: match[2] };
  }
  return { mediaType: "image/png", base64: image };
}

// Some models wrap output in ```latex ... ``` fences; strip them if present.
export function stripCodeFences(text) {
  const trimmed = text.trim();
  const fence = /^```(?:latex|tex)?\s*\n?([\s\S]*?)\n?```$/i.exec(trimmed);
  return fence ? fence[1].trim() : trimmed;
}
