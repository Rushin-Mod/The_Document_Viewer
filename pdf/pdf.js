// ================================
// PDF.js worker configuration
// ================================
pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

// ================================
// DOM references
// ================================
const viewerContainer = document.getElementById("viewerContainer");

const zoomInBtn = document.getElementById("zoomIn");
const zoomOutBtn = document.getElementById("zoomOut");
const zoomLabel = document.getElementById("zoomLevel");

const fullscreenBtn = document.getElementById("fullscreenBtn");
const fitToggleBtn = document.getElementById("fitToggleBtn");

const docPropsBtn = document.getElementById("docPropsBtn");
const docPropsOverlay = document.getElementById("docPropsOverlay");
const closeDocProps = document.getElementById("closeDocProps");

// ================================
// State
// ================================
let pdfDoc = null;
let scale = 1.0;
let fitMode = "width";

const SCALE_STEP = 0.2;
const MIN_SCALE = 0.4;
const MAX_SCALE = 5;

// ================================
// Home button
// ================================
document.getElementById("homeBtn").addEventListener("click", () => {
    window.location.assign("../index.html");
});


// ================================
// Auto-load PDF from sessionStorage
// ================================
(function loadPDF() {

    const raw = sessionStorage.getItem("pendingFile");

    if (!raw) {
        alert("No PDF data found");
        return;
    }

    const bytes = new Uint8Array(JSON.parse(raw));

    pdfjsLib.getDocument({ data: bytes }).promise
        .then(pdf => {
            pdfDoc = pdf;

            fitToWidth();
        })
        .catch(err => {
            console.error(err);
            alert("Failed to load PDF");
        });

})();



// ================================
// Rendering
// ================================
function renderAllPages() {
    if (!pdfDoc) return;

    viewerContainer.innerHTML = "";

    for (let i = 1; i <= pdfDoc.numPages; i++) {
        renderPage(i);
    }

    zoomLabel.textContent = Math.round(scale * 100) + "%";
}

function renderPage(pageNum) {
    pdfDoc.getPage(pageNum).then(page => {
        const viewport = page.getViewport({ scale });

        const pageDiv = document.createElement("div");
        pageDiv.className = "page";
        pageDiv.style.width = viewport.width + "px";
        pageDiv.style.height = viewport.height + "px";

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        const dpr = window.devicePixelRatio || 1;
        canvas.width = viewport.width * dpr;
        canvas.height = viewport.height * dpr;
        canvas.style.width = viewport.width + "px";
        canvas.style.height = viewport.height + "px";

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        pageDiv.appendChild(canvas);

        const textLayer = document.createElement("div");
        textLayer.className = "textLayer";
        textLayer.style.width = viewport.width + "px";
        textLayer.style.height = viewport.height + "px";

        pageDiv.appendChild(textLayer);
        viewerContainer.appendChild(pageDiv);

        page.render({ canvasContext: ctx, viewport }).promise
            .then(() => page.getTextContent())
            .then(textContent => {
                pdfjsLib.renderTextLayer({
                    textContent,
                    container: textLayer,
                    viewport: viewport.clone({ dontFlip: true }),
                    textDivs: []
                });
            });
    });
}

// ================================
// Fit modes
// ================================
function fitToWidth() {
    if (!pdfDoc) return;

    pdfDoc.getPage(1).then(page => {
        const unscaled = page.getViewport({ scale: 1 });
        const style = getComputedStyle(viewerContainer);

        const available =
            viewerContainer.clientWidth -
            parseFloat(style.paddingLeft) -
            parseFloat(style.paddingRight);

        scale = available / unscaled.width;
        renderAllPages();
    });
}

function fitToHeight() {
    if (!pdfDoc) return;

    pdfDoc.getPage(1).then(page => {
        const unscaled = page.getViewport({ scale: 1 });
        const style = getComputedStyle(viewerContainer);

        const available =
            viewerContainer.clientHeight -
            parseFloat(style.paddingTop) -
            parseFloat(style.paddingBottom);

        scale = available / unscaled.height;
        renderAllPages();
    });
}

// ================================
// Fit toggle
// ================================
fitToggleBtn.addEventListener("click", () => {
    if (fitMode === "width") {
        fitMode = "height";
        fitToHeight();
        fitToggleBtn.textContent = "↔";
    } else {
        fitMode = "width";
        fitToWidth();
        fitToggleBtn.textContent = "↕";
    }
});

// ================================
// Zoom
// ================================
zoomInBtn.addEventListener("click", () => {
    scale = Math.min(scale + SCALE_STEP, MAX_SCALE);
    renderAllPages();
});

zoomOutBtn.addEventListener("click", () => {
    scale = Math.max(scale - SCALE_STEP, MIN_SCALE);
    renderAllPages();
});

// Ctrl + wheel zoom
viewerContainer.addEventListener("wheel", (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();

    scale += e.deltaY < 0 ? 0.1 : -0.1;
    scale = Math.min(Math.max(scale, MIN_SCALE), MAX_SCALE);
    renderAllPages();
}, { passive: false });

// ================================
// Fullscreen
// ================================
fullscreenBtn.addEventListener("click", () => {
    if (!document.fullscreenElement) {
        document.getElementById("app").requestFullscreen();
    } else {
        document.exitFullscreen();
    }
});

// ================================
// Document Properties
// ================================
function safe(v) { return v || "—"; }
function parsePDFDate(d) { return d ? d.replace(/^D:/, "") : "—"; }

async function showDocumentProperties() {
    if (!pdfDoc) return;

    const meta = await pdfDoc.getMetadata();
    const info = meta.info || {};

    document.getElementById("prop-title").textContent = safe(info.Title);
    document.getElementById("prop-author").textContent = safe(info.Author);
    document.getElementById("prop-subject").textContent = safe(info.Subject);
    document.getElementById("prop-keywords").textContent = safe(info.Keywords);
    document.getElementById("prop-creator").textContent = safe(info.Creator);
    document.getElementById("prop-producer").textContent = safe(info.Producer);
    document.getElementById("prop-created").textContent = parsePDFDate(info.CreationDate);
    document.getElementById("prop-modified").textContent = parsePDFDate(info.ModDate);
    document.getElementById("prop-pages").textContent = pdfDoc.numPages;
    document.getElementById("prop-version").textContent = safe(info.PDFFormatVersion);

    docPropsOverlay.classList.remove("hidden");
}

docPropsBtn.addEventListener("click", showDocumentProperties);
closeDocProps.addEventListener("click", () => docPropsOverlay.classList.add("hidden"));
docPropsOverlay.addEventListener("click", e => {
    if (e.target === docPropsOverlay) docPropsOverlay.classList.add("hidden");
});