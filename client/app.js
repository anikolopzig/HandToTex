const fileInput = document.getElementById("file-input");
const dropzone = document.getElementById("dropzone");
const preview = document.getElementById("preview");
const prompt = dropzone.querySelector(".dropzone__prompt");
const convertBtn = document.getElementById("convert-btn");
const result = document.getElementById("result");
const latexOutput = document.getElementById("latex-output");
const confidence = document.getElementById("confidence");
const copyBtn = document.getElementById("copy-btn");
const status = document.getElementById("status");

let selectedFile = null;

function setStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("error", isError);
}

function selectFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    setStatus("Please choose an image file.", true);
    return;
  }
  selectedFile = file;
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
  prompt.hidden = true;
  convertBtn.disabled = false;
  setStatus("");
}

fileInput.addEventListener("change", (e) => selectFile(e.target.files[0]));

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
  if (!selectedFile) return;

  convertBtn.disabled = true;
  setStatus("Converting…");
  result.hidden = true;

  const formData = new FormData();
  formData.append("image", selectedFile);

  try {
    const res = await fetch("/api/convert", {
      method: "POST",
      body: formData,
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
    setStatus("Done.");
  } catch (err) {
    setStatus(err.message, true);
  } finally {
    convertBtn.disabled = false;
  }
});

copyBtn.addEventListener("click", async () => {
  if (!latexOutput.value) return;
  await navigator.clipboard.writeText(latexOutput.value);
  copyBtn.textContent = "Copied!";
  setTimeout(() => (copyBtn.textContent = "Copy"), 1500);
});
