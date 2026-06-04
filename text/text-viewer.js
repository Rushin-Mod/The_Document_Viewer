const textLayer = document.getElementById("textLayer");
const fileInfo  = document.getElementById("fileInfo");

/* ================================
   Safety checks
================================ */

if (!textLayer || !fileInfo) {
    console.error("Text Viewer DOM not ready");
}

/* ================================
   Home button
================================ */

document.getElementById("homeBtn")?.addEventListener("click", () => {
    window.location.href = "../index.html";
});

/* ================================
   Load text from sessionStorage
================================ */

(function loadFromSession() {
    try {
        const text = sessionStorage.getItem("activeFileText");
        const name = sessionStorage.getItem("activeFileName");

        if (!text) {
            textLayer.textContent = "Open a text file from the home page.";
            fileInfo.textContent  = "No file loaded";
            return;
        }

        textLayer.textContent = text;
        fileInfo.textContent  = name || "Text file";
    } catch (err) {
        console.error("Text Viewer error:", err);
        textLayer.textContent = "Failed to load text file.";
        fileInfo.textContent  = "Error";
    }
})();