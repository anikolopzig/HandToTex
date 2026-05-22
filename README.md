# Handwriting → LaTeX

A small full-stack app that turns a photo of handwritten math into LaTeX. You
can choose which OCR engine does the work:

| Engine | LaTeX? | Cost |
| --- | --- | --- |
| **Claude** (default) | Yes — transcribes directly to LaTeX | Anthropic API, pay-as-you-go |
| **Google Vision** | Plain OCR text (clean up math by hand) | Free tier: **1000 calls/month** |
| **Mathpix** | Yes | Paid, no free tier (wired up for later) |

- **Backend:** Node.js / Express. A single `POST /api/convert` endpoint takes a
  base64-encoded image plus a `provider`, calls the chosen engine, and returns
  the result. It also serves the frontend as static files.
- **Frontend:** Plain HTML/CSS/JS (no framework). Drag-and-drop or click to
  upload, preview the image, pick an engine, edit the returned LaTeX, and
  download it as a `.tex` file.

## Security

All API keys live **only** in `server/.env` (gitignored) and are used
server-side. The browser only ever sends the image and a provider name —
no keys, model details, or account information are exposed to the client, and
upstream errors are logged on the server but returned to the browser as generic
messages.

> Note: "Claude" here means the **Anthropic API** (billed as pay-as-you-go API
> credits via an `ANTHROPIC_API_KEY`). That is separate from a Claude.ai
> Pro/Max subscription — subscriptions can't be used to make arbitrary API
> calls.

## Project structure

```
handwriting-to-latex/
├── server/
│   ├── index.js            # Express app (serves API + static client)
│   ├── routes/
│   │   └── convert.js      # POST /api/convert — dispatches to a provider
│   ├── providers/
│   │   ├── claude.js       # Anthropic Messages API (vision)
│   │   ├── google.js       # Google Cloud Vision
│   │   ├── mathpix.js      # Mathpix OCR
│   │   └── util.js         # shared helpers
│   ├── .env                # your real credentials (gitignored)
│   └── .env.example        # template for the above
├── client/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── .gitignore
├── package.json
└── README.md
```

## Prerequisites

- **Node.js 18 or newer** (the server uses the built-in `fetch`).
- A key for at least one engine (see the table above).

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure credentials**

   Copy the example env file and fill in the engine(s) you want:

   ```bash
   # macOS / Linux
   cp server/.env.example server/.env
   ```

   ```powershell
   # Windows (PowerShell)
   Copy-Item server/.env.example server/.env
   ```

   You only need keys for the engines you intend to use. To start free, set
   just `GOOGLE_VISION_API_KEY`; for direct LaTeX, set `ANTHROPIC_API_KEY`.

3. **Run the server**

   ```bash
   npm run dev    # auto-restarts on file changes
   # or
   npm start
   ```

   On startup the server prints which providers it found configured.

4. **Open the app**

   Visit [http://localhost:3000](http://localhost:3000), upload an image, pick
   an engine, click **Convert to LaTeX**, edit if needed, and click
   **Download .tex**.

## API

### `POST /api/convert`

Request body (JSON):

```json
{
  "image": "data:image/png;base64,iVBORw0KGgo...",
  "provider": "claude"
}
```

- `image` — a data URI (as produced by the browser) or a raw base64 string.
- `provider` — `"claude"` (default), `"google"`, or `"mathpix"`.

Response (JSON):

```json
{
  "provider": "claude",
  "latex": "\\frac{a}{b}",
  "text": "\\frac{a}{b}",
  "confidence": null
}
```

On error the endpoint returns a non-2xx status with `{ "error": "..." }`.

## Notes

- `server/.env` and `node_modules/` are gitignored — only `server/.env.example`
  is committed.
- Image uploads are capped at ~15 MB by the JSON body limit in
  `server/index.js`.
- Google Vision returns plain text, not LaTeX; the editable textarea is there
  so you can convert/clean up the result.
