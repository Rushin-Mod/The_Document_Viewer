if (
    !sessionStorage.getItem("imageBytes") ||
    !sessionStorage.getItem("imageMime")
) {
    console.error("No image data in sessionStorage");
}

/* ================================
   Element references
================================ */

const imageEl = document.getElementById("imageElement");
const fileInfo = document.getElementById("fileInfo");

const zoomInBtn = document.getElementById("zoomInBtn");
const zoomOutBtn = document.getElementById("zoomOutBtn");
const fitBtn = document.getElementById("fitBtn");

const propsBtn = document.getElementById("propsBtn");
const propsOverlay = document.getElementById("propsOverlay");
const closeProps = document.getElementById("closeProps");

const exifTable = document.getElementById("exifTable");
const noExif = document.getElementById("noExif");

const gpsActions = document.getElementById("gpsActions");
const openMapBtn = document.getElementById("openMapBtn");

const mapPreview = document.getElementById("mapPreview");
const mapImage = document.getElementById("mapImage");

/* ================================
   Home
================================ */

document.getElementById("homeBtn").addEventListener("click", () => {
    window.location.href = "../index.html";
});

/* ================================
   Load Image (BYTES → BLOB)
================================ */

const imageBytes = sessionStorage.getItem("imageBytes");
const imageMime = sessionStorage.getItem("imageMime");
const name = sessionStorage.getItem("activeFileName");

if (!imageBytes || !imageMime) {
    console.error("No image data found");
} else {
    const byteArray = new Uint8Array(JSON.parse(imageBytes));
    const blob = new Blob([byteArray], { type: imageMime });
    const objectURL = URL.createObjectURL(blob);

    imageEl.onerror = () => {
        console.error("Image failed to load");
    };

    imageEl.src = objectURL;
    fileInfo.textContent = name || "Image file";
}



/* ================================
   Zoom / Fit Logic
================================ */

const viewer = document.getElementById("viewerContainer");
const wrapper = document.getElementById("imageWrapper");

let scale = 1;
const MIN_SCALE = 0.1;
const MAX_SCALE = 5;
const ZOOM_STEP = 0.1;

function applyZoom() {
    wrapper.style.transform = `scale(${scale})`;
}

imageEl.onload = () => {
    console.log(
        "Image loaded:",
        imageEl.naturalWidth,
        imageEl.naturalHeight
    );

    const viewer = document.getElementById("viewerContainer");

    // Default: FIT TO HEIGHT
    const ratio = viewer.clientHeight / imageEl.naturalHeight;
    scale = Math.min(ratio, 1);

    applyZoom();
};

/* Zoom buttons */
zoomInBtn.onclick = () => {
    scale += ZOOM_STEP;
    applyZoom();
};

zoomOutBtn.onclick = () => {
    scale = Math.max(0.1, scale - ZOOM_STEP);
    applyZoom();
};

// mouse and trackpad
viewer.addEventListener("wheel", (e) => {
    if (!e.ctrlKey) return;   // identical to PDF viewer

    e.preventDefault();

    const rect = wrapper.getBoundingClientRect();

    const offsetX = (e.clientX - rect.left) / scale;
    const offsetY = (e.clientY - rect.top) / scale;

    const prevScale = scale;

    scale += (e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP);
    scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));

    const dx = offsetX * (scale - prevScale);
    const dy = offsetY * (scale - prevScale);

    viewer.scrollLeft += dx;
    viewer.scrollTop += dy;

    applyZoom();
}, { passive: false });


/* 🔹 FIT BUTTON = FIT TO WIDTH */
fitBtn.onclick = () => {
    const container = document.getElementById("viewerContainer");
    const ratio = container.clientWidth / imageEl.naturalWidth;
    scale = Math.min(ratio, 1);
    applyZoom();
};

/* ================================
   GPS helpers
================================ */

let gpsLat = null;
let gpsLng = null;

/* Convert DMS → Decimal */
function dmsToDecimal(dms, ref) {
    const d = dms[0].numerator / dms[0].denominator;
    const m = dms[1].numerator / dms[1].denominator;
    const s = dms[2].numerator / dms[2].denominator;
    let val = d + m / 60 + s / 3600;
    return (ref === "S" || ref === "W") ? -val : val;
}

/* Convert lat/lon → OSM tile */
function latLonToTile(lat, lon, zoom) {
    const latRad = lat * Math.PI / 180;
    const n = Math.pow(2, zoom);

    const x = Math.floor((lon + 180) / 360 * n);
    const y = Math.floor(
        (1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * n
    );

    return { x, y };
}

/* ================================
   EXIF + Map Preview
================================ */

propsBtn.onclick = () => {
    exifTable.innerHTML = "";
    noExif.classList.add("hidden");
    gpsActions.classList.add("hidden");
    mapPreview.classList.add("hidden");
    mapImage.src = "";

    gpsLat = gpsLng = null;

    EXIF.getData(imageEl, function () {
        const tags = EXIF.getAllTags(this);

        if (!tags || Object.keys(tags).length === 0) {
            noExif.classList.remove("hidden");
            return;
        }

        /* Render EXIF table */
        for (const key of Object.keys(tags).sort()) {
            const row = document.createElement("tr");
            row.innerHTML = `<td>${key}</td><td>${tags[key]}</td>`;
            exifTable.appendChild(row);
        }

        /* GPS extraction */
        if (
            tags.GPSLatitude &&
            tags.GPSLongitude &&
            tags.GPSLatitudeRef &&
            tags.GPSLongitudeRef
        ) {
            gpsLat = dmsToDecimal(tags.GPSLatitude, tags.GPSLatitudeRef);
            gpsLng = dmsToDecimal(tags.GPSLongitude, tags.GPSLongitudeRef);

            if (!Number.isNaN(gpsLat) && !Number.isNaN(gpsLng)) {

                const zoom = 15;
                const tile = latLonToTile(gpsLat, gpsLng, zoom);
                const tileUrl =
                    `https://tile.openstreetmap.org/${zoom}/${tile.x}/${tile.y}.png`;

                mapImage.src = tileUrl;
                mapPreview.classList.remove("hidden");

                mapPreview.onclick = () => {
                    const url =
                        `https://www.openstreetmap.org/?mlat=${gpsLat}&mlon=${gpsLng}` +
                        `#map=16/${gpsLat}/${gpsLng}`;
                    window.open(url, "_blank", "noopener");
                };

                gpsActions.classList.remove("hidden");
            }
        }
    });

    propsOverlay.classList.remove("hidden");
};

/* ================================
   Open full map button
================================ */

openMapBtn.onclick = () => {
    if (gpsLat == null || gpsLng == null) return;

    const url =
        `https://www.openstreetmap.org/?mlat=${gpsLat}&mlon=${gpsLng}` +
        `#map=16/${gpsLat}/${gpsLng}`;
    window.open(url, "_blank", "noopener");
};

/* ================================
   Close EXIF dialog
================================ */

closeProps.onclick = () => {
    propsOverlay.classList.add("hidden");
};

propsOverlay.onclick = (e) => {
    if (e.target === propsOverlay) {
        propsOverlay.classList.add("hidden");
    }
};