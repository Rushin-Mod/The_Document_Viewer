# The Document Viewer

A browser-based viewer for PDFs, images, audio and plain-text/source files. Pick a file, and it opens in a viewer built for that type. No framework, no build step, no backend. Everything runs in the browser and your files never leave your machine.

**Live demo:** https://the-document-viewer.pages.dev

## Built with

<p>
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white">
  <img alt="CSS3" src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black">
  <img alt="PDF.js" src="https://img.shields.io/badge/PDF.js-FF7139?style=for-the-badge&logo=firefoxbrowser&logoColor=white">
  <img alt="OpenStreetMap" src="https://img.shields.io/badge/OpenStreetMap-7EBC6F?style=for-the-badge&logo=openstreetmap&logoColor=white">
  <img alt="Cloudflare Pages" src="https://img.shields.io/badge/Cloudflare_Pages-F38020?style=for-the-badge&logo=cloudflarepages&logoColor=white">
  <img alt="GitHub" src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white">
  <img alt="VS Code" src="https://img.shields.io/badge/VS_Code-007ACC?style=for-the-badge&logo=visualstudiocode&logoColor=white">
</p>

Vanilla HTML, CSS and JavaScript using the FileReader and Web Storage APIs. External libraries: [PDF.js](https://mozilla.github.io/pdf.js/) 3.11.174 and [exif-js](https://github.com/exif-js/exif-js). Map previews use OpenStreetMap tiles. Deployed on Cloudflare Pages from this repository.

## What it opens

| Type | Extensions | Viewer |
|------|------------|--------|
| PDF | `.pdf` | `pdf/` |
| Image | `.jpg` `.jpeg` `.png` `.webp` `.svg` | `image/` |
| Audio | `.mp3` `.wav` `.ogg` `.m4a` `.aac` | `audio/` |
| Text / code | `.txt` `.log` `.json` `.xml` `.md` `.c` `.cpp` `.h` `.js` `.py` | `text/` |

Anything else is rejected with an "Unsupported file type" alert. Only one file can be opened at a time.

## Features

**Home page**
- Open a file with the file picker or by dragging it onto the upload window.
- The file extension decides which viewer it goes to.

**PDF viewer** (PDF.js)
- Zoom in and out (40% to 500%), and toggle between fit-to-width and fit-to-height.
- Fullscreen mode.
- Document properties: title, author, subject, keywords, creator, producer, created and modified dates, page count, PDF version.

**Image viewer**
- Zoom in and out, and fit to screen.
- Properties panel with EXIF data.
- If the image has GPS tags, it shows a map preview and a button that opens the location on OpenStreetMap.

**Audio player**
- Playback controls plus file name, type, duration and size.
- Reads ID3v2 tags in the browser: title, artist, album and embedded cover art. If a file has no tags, it falls back to the file name.
- The cover animates while the track plays.

**Text viewer**
- Shows the file contents as plain text, with the file name in the toolbar.

Every viewer has a Home button that goes back to the upload page.

## Run it locally

There is nothing to install or build. Serve the folder with any static server:

```bash
git clone https://github.com/Rushin-Mod/The_Document_Viewer.git
cd The_Document_Viewer
python -m http.server 8000
```

Then open `http://localhost:8000`.

The PDF viewer loads PDF.js from a CDN and the image viewer loads exif-js from a CDN, so you need an internet connection for those two. The map preview also needs internet (OpenStreetMap tiles).

## How it works

1. `index.js` reads the chosen file with `FileReader`.
2. It stores the contents in `sessionStorage` and navigates to the matching viewer page.
3. The viewer page reads the data back from `sessionStorage` and renders it.

For audio, the viewer rebuilds a `Blob` from the stored bytes and creates a fresh object URL on its own page, because object URLs do not survive page navigation.

### Project structure

```text
The_Document_Viewer/
├── index.html / index.css / index.js   Home page, upload modal, file routing
├── pdf/          pdf.html, pdf.css, pdf.js, sample.pdf
├── image/        image-viewer.html, .css, .js
├── audio/        audio.html, .css, .js
├── text/         text-viewer.html, .css, .js
└── Documentation/Directory_Layout.txt
```

## Limitations

- Files are passed between pages through `sessionStorage`, which has a size limit (about 5 MB in most browsers). Large files will fail to load. Audio shows an alert and asks for a file under roughly 10 MB; the other types depend on the browser's limit.
- ID3 parsing covers ID3v2 tags only (title, artist, album, cover).
- Text files are displayed as plain text, with no syntax highlighting or search.
- Files are not remembered between visits. Closing the tab clears everything.

## Author

Rushin Modi, [github.com/Rushin-Mod](https://github.com/Rushin-Mod)
