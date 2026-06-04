document.addEventListener("DOMContentLoaded", () => {

const openBtn       = document.getElementById("openDocumentBtn");
const uploadOverlay = document.getElementById("uploadOverlay");
const closeUpload   = document.getElementById("closeUpload");
const uploadZone    = document.getElementById("uploadZone");
const fileInput     = document.getElementById("fileInput");

if (!openBtn || !uploadOverlay || !uploadZone || !fileInput) {
    alert("Critical UI element missing. Check HTML IDs.");
    throw new Error("DOM not ready");
}

openBtn.addEventListener("click", () => uploadOverlay.classList.remove("hidden"));
closeUpload.addEventListener("click", () => uploadOverlay.classList.add("hidden"));
uploadOverlay.addEventListener("click", (e) => {
    if (e.target === uploadOverlay) uploadOverlay.classList.add("hidden");
});

["dragenter", "dragover"].forEach(evt => {
    uploadZone.addEventListener(evt, e => { e.preventDefault(); uploadZone.classList.add("dragover"); });
});
["dragleave", "drop"].forEach(evt => {
    uploadZone.addEventListener(evt, e => { e.preventDefault(); uploadZone.classList.remove("dragover"); });
});

uploadZone.addEventListener("drop", (e) => {
    const file = e.dataTransfer.files[0];
    if (!file) return;
    uploadOverlay.classList.add("hidden");
    routeFile(file);
});

fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (!file) return;
    uploadOverlay.classList.add("hidden");
    routeFile(file);
    fileInput.value = "";
});

function routeFile(file) {
    const ext = getExtension(file.name);

    if (isText(ext)) {
        const reader = new FileReader();
        reader.onload = () => {
            sessionStorage.setItem("activeFileText", reader.result);
            sessionStorage.setItem("activeFileName", file.name);
            window.location.href = "text/text-viewer.html";
        };
        reader.readAsText(file);
        return;
    }

    if (isImage(ext)) {
        const reader = new FileReader();
        reader.onload = () => {
            sessionStorage.setItem("imageBytes", JSON.stringify([...new Uint8Array(reader.result)]));
            sessionStorage.setItem("imageMime", file.type);
            sessionStorage.setItem("activeFileName", file.name);
            window.location.href = "image/image-viewer.html";
        };
        reader.readAsArrayBuffer(file);
        return;
    }

    if (isAudio(ext)) {
        openBtn.textContent = "Loading...";
        openBtn.disabled = true;

        // Read ENTIRE file as ArrayBuffer — reconstruct blob on audio page
        const reader = new FileReader();
        reader.onload = () => {
            const bytes = new Uint8Array(reader.result);
            let bin = "";
            const CHUNK = 8192;
            for (let i = 0; i < bytes.length; i += CHUNK) {
                bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
            }

            sessionStorage.removeItem("audioData");
            sessionStorage.removeItem("audioName");
            sessionStorage.removeItem("audioSize");
            sessionStorage.removeItem("audioMime");

            try {
                sessionStorage.setItem("audioData", btoa(bin));
            } catch(e) {
                alert("File too large for browser storage. Try a file under ~10MB.");
                openBtn.textContent = "Open Document";
                openBtn.disabled = false;
                return;
            }
            sessionStorage.setItem("audioName", file.name);
            sessionStorage.setItem("audioSize", String(file.size));
            sessionStorage.setItem("audioMime", file.type || "audio/mpeg");
            window.location.href = "audio/audio.html";
        };
        reader.onerror = () => {
            alert("Failed to read file.");
            openBtn.textContent = "Open Document";
            openBtn.disabled = false;
        };
        reader.readAsArrayBuffer(file);
        return;
    }

    if (isPdf(ext)) {
        const reader = new FileReader();
        reader.onload = () => {
            const bytes = new Uint8Array(reader.result);
            sessionStorage.setItem("pendingFile", JSON.stringify([...bytes]));
            sessionStorage.setItem("activeFileName", file.name);
            window.location.href = "pdf/pdf.html";
        };
        reader.readAsArrayBuffer(file);
        return;
    }

    alert("Unsupported file type");
}

function getExtension(name) {
    return name.includes(".") ? name.split(".").pop().toLowerCase() : "";
}

function isPdf(ext)   { return ["pdf"].includes(ext); }
function isText(ext)  { return ["txt","log","json","xml","md","c","cpp","h","js","py"].includes(ext); }
function isImage(ext) { return ["jpg","jpeg","png","webp","svg"].includes(ext); }
function isAudio(ext) { return ["mp3","wav","ogg","m4a","aac"].includes(ext); }

});