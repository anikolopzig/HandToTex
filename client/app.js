const fileInput = document.getElementById("file-input");
const dropzone = document.getElementById("dropzone");
const preview = document.getElementById("preview");
const prompt = dropzone.querySelector(".dropzone__prompt");
const convertBtn = document.getElementById("convert-btn");
const result = document.getElementById("result");
const latexOutput = document.getElementById("latex-output");
const confidence = document.getElementById("confidence");
const downloadBtn = document.getElementById("download-btn");
const status = document.getElementById("status");
const engineOptions = document.getElementById("engine-options");
const engineNote = document.getElementById("engine-note");

// Data URI (e.g. "data:image/png;base64,....") of the selected image.
let imageDataUrl = null;

const ENGINES = {
  claude: {
    label: "Claude",
    note: "Claude transcribes handwriting directly to LaTeX.",
  },
  google: {
    label: "Google Vision",
    note:
      "Google Vision returns plain OCR text (free tier: 1000 calls/month) — " +
      "expect to tidy up math by hand.",
  },
  mathpix: {
    label: "Mathpix",
    note: "Mathpix is a paid OCR service (no free tier).",
  },
};

function selectedProvider() {
  return document.querySelector('input[name="provider"]:checked').value;
}

function setStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("error", isError);
}

function updateEngineNote() {
  const engine = ENGINES[selectedProvider()];
  engineNote.textContent = engine ? engine.note : "";
}

function selectFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    setStatus("Please choose an image file.", true);
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    imageDataUrl = reader.result; // base64 data URI
    preview.src = imageDataUrl;
    preview.hidden = false;
    prompt.hidden = true;
    convertBtn.disabled = false;
    setStatus("");
  };
  reader.onerror = () => setStatus("Could not read that file.", true);
  reader.readAsDataURL(file);
}

fileInput.addEventListener("change", (e) => selectFile(e.target.files[0]));
engineOptions.addEventListener("change", updateEngineNote);

// Drag-and-drop support.
["dragenter", "dragover"].forEach((evt) =>
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  })
);
["dragleave", "drop"].forEach((evt) =>
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
  })
);
dropzone.addEventListener("drop", (e) => {
  selectFile(e.dataTransfer.files[0]);
});

convertBtn.addEventListener("click", async () => {
  if (!imageDataUrl) return;

  const provider = selectedProvider();
  convertBtn.disabled = true;
  setStatus(`Converting with ${ENGINES[provider].label}…`);
  result.hidden = true;

  try {
    const res = await fetch("/api/convert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: imageDataUrl, provider }),
    });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Conversion failed.");
    }

    latexOutput.value = data.latex || "";
    confidence.textContent =
      data.confidence != null
        ? `Confidence: ${(data.confidence * 100).toFixed(1)}%`
        : "";
    result.hidden = false;
    setStatus(`Done — converted with ${ENGINES[provider].label}.`);
  } catch (err) {
    setStatus(err.message, true);
  } finally {
    convertBtn.disabled = false;
  }
});

downloadBtn.addEventListener("click", () => {
  const content = latexOutput.value;
  if (!content) {
    setStatus("Nothing to download yet.", true);
    return;
  }
  const blob = new Blob([content], { type: "application/x-tex" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "handwriting.tex";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

updateEngineNote();
