console.log("audio.js loaded");

(function init() {

    const audio          = document.getElementById("audio");
    const coverImg       = document.getElementById("coverImg");
    const coverFallback  = document.getElementById("coverFallback");
    const coverContainer = document.getElementById("coverContainer");
    const trackTitle     = document.getElementById("trackTitle");
    const trackArtist    = document.getElementById("trackArtist");
    const trackAlbum     = document.getElementById("trackAlbum");
    const nameEl         = document.getElementById("name");
    const typeEl         = document.getElementById("type");
    const durationEl     = document.getElementById("duration");
    const filesizeEl     = document.getElementById("filesize");
    const homeBtn        = document.getElementById("homeBtn");

    const audioData = sessionStorage.getItem("audioData");
    const audioName = sessionStorage.getItem("audioName");
    const audioSize = parseInt(sessionStorage.getItem("audioSize") || "0", 10);
    const audioMime = sessionStorage.getItem("audioMime") || "audio/mpeg";

    if (!audioData) {
        alert("No audio loaded. Open from main page.");
        window.location.href = "../index.html";
        return;
    }

    // Reconstruct blob from base64 and create a fresh blob URL on THIS page
    const audioBytes = b64ToBytes(audioData);
    const audioBlob  = new Blob([audioBytes], { type: audioMime });
    const audioUrl   = URL.createObjectURL(audioBlob);
    audio.src = audioUrl;

    // Static meta
    const ext = audioName ? audioName.split(".").pop().toUpperCase() : "AUDIO";
    nameEl.textContent     = audioName || "Unknown";
    typeEl.textContent     = ext;
    filesizeEl.textContent = audioSize ? formatBytes(audioSize) : "—";
    trackTitle.textContent = audioName ? audioName.replace(/\.[^.]+$/, "") : "Unknown Track";

    audio.addEventListener("loadedmetadata", () => {
        if (isFinite(audio.duration)) {
            durationEl.textContent = formatDuration(audio.duration);
        }
    });

    audio.addEventListener("play",  () => coverContainer.classList.add("playing"));
    audio.addEventListener("pause", () => coverContainer.classList.remove("playing"));
    audio.addEventListener("ended", () => coverContainer.classList.remove("playing"));

    homeBtn.addEventListener("click", () => {
        audio.pause();
        URL.revokeObjectURL(audioUrl);
        sessionStorage.removeItem("audioData");
        sessionStorage.removeItem("audioName");
        sessionStorage.removeItem("audioSize");
        sessionStorage.removeItem("audioMime");
        window.location.href = "../index.html";
    });

    audio.onerror = () => console.error("Audio error:", audio.error);

    // Parse ID3 from the same bytes
    try {
        const tags = parseID3(audioBytes);
        applyTags(tags);
    } catch(e) {
        console.error("ID3 parse error:", e);
    }

    /* ── Apply tags ── */
    function applyTags(tags) {
        if (tags.title)  trackTitle.textContent  = tags.title;
        if (tags.artist) trackArtist.textContent = tags.artist;
        if (tags.album)  trackAlbum.textContent  = tags.album;

        if (tags.cover && tags.cover.data.length > 100) {
            const blob = new Blob([tags.cover.data], { type: tags.cover.mime });
            const url  = URL.createObjectURL(blob);
            coverImg.onload = () => {
                coverImg.style.display      = "block";
                coverFallback.style.display = "none";
                URL.revokeObjectURL(url);
            };
            coverImg.onerror = () => URL.revokeObjectURL(url);
            coverImg.src = url;
        }
    }

    /* ── ID3v2 Parser ── */
    function parseID3(b) {
        const tags = {};
        if (b[0] !== 0x49 || b[1] !== 0x44 || b[2] !== 0x33) return tags;

        const ver   = b[3];
        const flags = b[5];
        const tagSize =
            ((b[6] & 0x7f) << 21) | ((b[7] & 0x7f) << 14) |
            ((b[8] & 0x7f) <<  7) |  (b[9] & 0x7f);

        let pos = 10;
        if (flags & 0x40) {
            const ex = ver === 4
                ? ((b[pos]&0x7f)<<21)|((b[pos+1]&0x7f)<<14)|((b[pos+2]&0x7f)<<7)|(b[pos+3]&0x7f)
                : (b[pos]<<24)|(b[pos+1]<<16)|(b[pos+2]<<8)|b[pos+3];
            pos += ex;
        }

        const end = Math.min(10 + tagSize, b.length);

        while (pos + 10 <= end) {
            if (b[pos] === 0) break;
            const id = String.fromCharCode(b[pos], b[pos+1], b[pos+2], b[pos+3]);
            if (!/^[A-Z0-9]{4}$/.test(id)) break;

            const sz = ver === 4
                ? ((b[pos+4]&0x7f)<<21)|((b[pos+5]&0x7f)<<14)|((b[pos+6]&0x7f)<<7)|(b[pos+7]&0x7f)
                : ((b[pos+4]<<24)|(b[pos+5]<<16)|(b[pos+6]<<8)|b[pos+7]) >>> 0;

            if (sz <= 0 || sz > tagSize) break;
            pos += 10;
            const f = b.slice(pos, pos + sz);

            if      (id === "TIT2") tags.title  = readText(f);
            else if (id === "TPE1") tags.artist = readText(f);
            else if (id === "TALB") tags.album  = readText(f);
            else if (id === "APIC") tags.cover  = readAPIC(f);

            pos += sz;
        }
        return tags;
    }

    function readText(f) {
        if (!f || f.length < 2) return "";
        const enc = f[0], raw = f.slice(1);
        try {
            if (enc === 0) return new TextDecoder("iso-8859-1").decode(raw).replace(/\0/g,"").trim();
            if (enc === 1) return new TextDecoder("utf-16"    ).decode(raw).replace(/\0/g,"").trim();
            if (enc === 2) return new TextDecoder("utf-16be"  ).decode(raw).replace(/\0/g,"").trim();
            if (enc === 3) return new TextDecoder("utf-8"     ).decode(raw).replace(/\0/g,"").trim();
        } catch(e) {}
        return String.fromCharCode(...raw).replace(/\0/g,"").trim();
    }

    function readAPIC(f) {
        if (!f || f.length < 6) return null;
        const enc = f[0];
        let i = 1;
        const ms = i;
        while (i < f.length && f[i] !== 0) i++;
        const mime = String.fromCharCode(...f.slice(ms, i)) || "image/jpeg";
        i++; // null after mime
        i++; // picture type byte
        // Skip description
        if (enc === 1 || enc === 2) {
            if (i+1 < f.length && ((f[i]===0xFF&&f[i+1]===0xFE)||(f[i]===0xFE&&f[i+1]===0xFF))) i+=2;
            while (i+1 < f.length && !(f[i]===0 && f[i+1]===0)) i++;
            i += 2;
        } else {
            while (i < f.length && f[i] !== 0) i++;
            i++;
        }
        if (i >= f.length) return null;
        return { mime, data: f.slice(i) };
    }

    /* ── Helpers ── */
    function b64ToBytes(s) {
        const bin = atob(s);
        const a   = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
        return a;
    }

    function formatDuration(s) {
        if (!isFinite(s)) return "—";
        return `${Math.floor(s/60)}:${Math.floor(s%60).toString().padStart(2,"0")}`;
    }

    function formatBytes(n) {
        if (!n) return "—";
        if (n < 1048576) return (n/1024).toFixed(1) + " KB";
        return (n/1048576).toFixed(2) + " MB";
    }

})();