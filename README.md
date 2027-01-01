# ZeroUpload

**Your files. Never our servers.**

ZeroUpload is a privacy-first, browser-based toolkit for merging, splitting, converting, compressing and editing PDFs and images. It processes selected files directly on the user's device instead of uploading them to a file-processing server.

**[Launch ZeroUpload →](https://revanthkrishnamg.github.io/zeroupload/)**

No account, no file-upload endpoint, no external processing API, and no analytics or tracking scripts in the application.

## Why ZeroUpload?

Online file-processing tools often require users to send potentially sensitive documents to a remote service. Passports, financial statements, medical records and personal photographs deserve better control over where their contents are processed.

ZeroUpload uses the browser as the processing environment. A static host supplies the application code; the user's own device does the computational work. This eliminates the need for a processing backend, document database or server-side file storage.

## Available tools

| Tool | What it does |
| --- | --- |
| Merge PDF | Combine multiple PDFs in the selected order. |
| Split PDF | Extract selected page ranges into one PDF or export separate pages. |
| Organise PDF | Preview, reorder, rotate and remove pages. |
| Compress PDF | Render PDF pages as JPEG images and rebuild a PDF with adjustable quality and resolution. |
| Image to PDF | Combine JPG, PNG and WebP images into an A4 PDF, one image per page. |
| PDF to Image | Export selected PDF pages as JPG, PNG or WebP images. |
| Compress Image | Reduce image size using adjustable JPG or WebP quality. |
| Convert Image | Convert between JPG, PNG and WebP. |
| Resize Image | Set output dimensions, optionally preserving the original aspect ratio. |
| Crop Image | Select a rectangular region visually or enter exact pixel coordinates; export the cropped image. |

Image conversion, resizing, compression and image-to-PDF support multiple inputs. Crop Image processes one image at a time. The workspace provides drag-and-drop selection, file details, previews, processing settings, progress, cancellation, errors and downloadable results. Compression returns the original file when the generated result is not smaller.

> **PDF compression trade-off:** the current implementation creates an image-based PDF. This can remove selectable text, links, forms and signatures. Users must explicitly confirm this conversion before processing. It is not lossless compression.

## How client-side processing works

### Architecture

```mermaid
flowchart TD
    H["GitHub Pages: static application assets"] -->|"HTML, CSS, JS, fonts, workers, rendering resources"| B

    subgraph Device["User's device"]
        B["React application in the browser"]
        F["Local file selection / drag and drop"] --> V["File API: validation and file bytes"]
        V --> P["processFiles: operation dispatcher"]
        B --> F
        P --> W["Dedicated Web Worker + pdf-lib"]
        P --> R["PDF.js + Canvas + pdf-lib"]
        P --> I["Image decoding + Canvas"]
        W --> O["Output Blob"]
        R --> O
        I --> O
        O --> D["Local download using a blob URL"]
    end
```

The host serves application resources. There is no document-upload step or remote processing service in the file pipeline.

### From input to output

1. **Select:** the browser exposes user-selected files as native `File` objects. The application does not submit a form or upload these objects.
2. **Validate:** `validateFile()` checks file size and the first bytes of a file against supported PDF and image signatures, rather than relying only on its extension.
3. **Read:** the File API's `arrayBuffer()` reads binary data locally. An `ArrayBuffer` represents bytes in memory; it does not require an HTTP request.
4. **Process:** `processFiles()` dispatches the operation to the correct processing engine. Merge, split and organise use a dedicated Web Worker to keep the main UI responsive. PDF rendering uses PDF.js and its worker with browser Canvas rendering; image manipulation uses browser image decoding and Canvas. Not every operation runs off the main thread.
5. **Return:** processing engines produce binary output in a `Blob`. The interface generates a temporary `blob:` URL with `URL.createObjectURL()` and uses a download link to save the result locally.
6. **Release:** object URLs are revoked when their components are cleaned up, dedicated workers are terminated after completion or cancellation, PDF.js documents are destroyed, and image/canvas resources are released after use. These measures reduce retained memory, not guarantee forensic erasure.

### Example: merging PDFs

The merge operation illustrates the separation between application UI and processing logic:

- [`ToolWorkspace.tsx`](app/src/pages/ToolWorkspace.tsx) collects files, tracks processing state and displays results.
- [`process.ts`](app/src/lib/process.ts) starts a module Web Worker and passes the selected files and options through `postMessage()`. This is messaging within the browser, not an HTTP upload.
- [`pdf.worker.ts`](app/src/lib/pdf.worker.ts) reads the file buffers and calls the PDF engine.
- [`pdf-core.ts`](app/src/lib/pdf-core.ts) uses `PDFDocument.load()`, `copyPages()`, `addPage()` and `save()` from pdf-lib to parse the input PDFs and construct a new PDF.
- The worker sends the output Blob back to the interface, which presents a local download.

PDF-to-image and PDF compression instead use [`pdf-render.ts`](app/src/lib/pdf-render.ts) to render pages to Canvas, then encode images or embed JPEGs into a new PDF. [`images.ts`](app/src/lib/images.ts) decodes selected images, draws them to Canvas and uses `canvas.toBlob()` for conversion, resizing, compression and cropping.

### Example: cropping an image

- [`ToolWorkspace.tsx`](app/src/pages/ToolWorkspace.tsx) reads the selected image's decoded dimensions and owns its crop settings. The default selection covers the full image.
- [`CropPreview.tsx`](app/src/components/CropPreview.tsx) displays a temporary local object URL. Drag in any direction to select a region; the coordinate controls provide a keyboard-accessible alternative.
- [`crop.ts`](app/src/lib/crop.ts) maps scaled preview coordinates back to original image pixels and validates the crop bounds.
- [`images.ts`](app/src/lib/images.ts) uses the nine-argument form of Canvas `drawImage()` to copy the source rectangle into a new canvas, then encodes a downloadable JPG, PNG or WebP Blob.

The original file is not modified, and no file data is uploaded. Crop dimensions are in original pixels, independent of screen size. The editor selects rectangular regions only.

## Privacy and security

| Control | Implementation |
| --- | --- |
| Local processing | No upload endpoint, file-processing API, account system or document database. |
| Same-origin resources | Workers, fonts, PDF.js character maps, standard fonts, WebAssembly and colour profiles are bundled or served with the application instead of fetched from a CDN. |
| Content Security Policy (CSP) | Production HTML includes a CSP restricting scripts, workers, connections, images and fonts; it prohibits form submissions, embedded frames and plugin objects. |
| Input validation | Supported file signatures, empty-file rejection, 150 MiB per-file limit and canvas size constraints. |
| Resource management | Object URL revocation, worker termination, PDF document cleanup and cancellation support. |
| Network regression tests | Browser tests check for requests to unexpected origins and methods other than GET/HEAD while exercising the tools. |
| Reviewable code | The processing code, build configuration and tests are available in this public repository. |

**Scope of the privacy claim:** GitHub Pages still receives ordinary HTTP requests and connection metadata when serving the site. Lazy-loaded modules, workers and PDF.js resources may be requested during processing. The production CSP permits same-origin connections; it does not by itself guarantee zero network activity or prevent all possible data exfiltration. A compromised dependency, browser extension or host could undermine the design. The current implementation has not undergone an independent security audit.

### Verify local processing yourself

Use a non-sensitive sample PDF or image for these checks:

1. Open the [live application](https://revanthkrishnamg.github.io/zeroupload/) in a modern browser.
2. Open Developer Tools → **Network** and let the initial page load finish.
3. Clear the request log, then choose files and run a tool. Inspect requests, including any loaded worker or rendering assets. You should not see document uploads, unexpected third-party requests or submission requests.
4. Try the operation once to load its required resources, then set the browser's network throttling to **Offline**. Without reloading the page, repeat the operation with sample files. A successful operation demonstrates that this warmed-up tool does not depend on a remote processing service.
5. Re-enable the network when finished. Run the automated tests below for repeatable output and network checks.

A fresh offline load or a tool whose required assets have not yet loaded might fail. This release is not an installable offline PWA, and an offline/network test alone is not a complete security audit.

## Tech stack

| Technology | Role |
| --- | --- |
| React + TypeScript | Typed components, state management and interactive workspaces. |
| Vite | Local development server, module bundling, code splitting and production builds. |
| pdf-lib | Creating, merging, extracting, rotating and rebuilding PDF documents. |
| PDF.js (`pdfjs-dist`) | PDF parsing, page previews and rendering, with its own worker and local rendering resources. |
| Browser File, Blob and Canvas APIs | Binary file access, image decoding, transformation, encoding and downloads. |
| Web Workers + AbortController | Separate PDF processing from the UI thread; coordinate progress and cancellation. |
| CSS, Geist / Geist Mono, Lucide, Lenis and React Bits | Responsive visual design, local fonts, icons and motion. |
| Vitest + Playwright + Oxlint | Unit tests, browser integration tests and linting. |
| GitHub Actions + GitHub Pages | Automated checks and static website deployment. |

## Project structure

```text
zeroupload/
├── .github/workflows/
│   ├── checks.yml           # Build, test and lint on main / pull requests
│   └── deploy.yml           # Manual GitHub Pages deployment
├── docs/
│   └── requirements.md      # Product requirements
├── app/
│   ├── src/
│   │   ├── components/     # Header, file inputs, previews, settings, reusable UI
│   │   ├── pages/          # Landing page and tool workspace
│   │   ├── hooks/          # Local object URL lifecycle
│   │   ├── lib/
│   │   │   ├── tools.ts       # Tool registry and categories
│   │   │   ├── types.ts       # Shared types, settings and helpers
│   │   │   ├── validation.ts # File checks
│   │   │   ├── crop.ts       # Crop geometry and coordinate validation
│   │   │   ├── process.ts    # Processing dispatcher
│   │   │   ├── pdf.worker.ts # Dedicated PDF worker
│   │   │   ├── pdf-core.ts   # PDF manipulation
│   │   │   ├── pdf-render.ts # PDF.js previews and rendering
│   │   │   └── images.ts     # Image operations and image-to-PDF
│   │   ├── App.tsx          # Application shell and hash routing
│   │   ├── App.css          # Responsive component styles
│   │   └── index.css        # Global styles and design tokens
│   ├── tests/              # Unit tests
│   ├── e2e/                # Browser / network tests
│   ├── vite.config.ts      # Build, local PDF assets and production CSP
│   └── package.json
└── README.md
```

## Local development

Install Git and Node.js 24 (the version used in CI), then run:

```bash
git clone https://github.com/revanthkrishnamg/zeroupload.git
cd zeroupload/app
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

### Build and test

Run the following from the `app/` directory:

```bash
npm run build
npm test
npm run lint
npx playwright install chromium
npm run test:e2e
```

- `npm ci` installs the dependency versions from the lockfile.
- `npm run build` type-checks the project and bundles the static app into `app/dist/`.
- `npm test` checks PDF operations, page ranges, file validation and crop geometry.
- `npm run test:e2e` tests the built application in Chromium, including tool output, downloads, invalid file handling, responsive layouts and unexpected network activity.
- `npm run preview` serves the production build for a local review.

The [checks workflow](.github/workflows/checks.yml) runs the build, unit tests, lint and end-to-end tests on pushes to `main` and pull requests. A successful test run is evidence for tested cases, not a proof of every security property.

## Deployment

The public site is hosted at **[revanthkrishnamg.github.io/zeroupload](https://revanthkrishnamg.github.io/zeroupload/)**.

To publish an update:

1. Commit and push the changes to `main`.
2. Ensure repository **Settings → Pages → Source** is set to **GitHub Actions**.
3. Open the [Actions tab](https://github.com/revanthkrishnamg/zeroupload/actions) and select **Deploy ZeroUpload to GitHub Pages**.
4. Select **Run workflow**, choose `main`, and start the run.
5. Wait for the deployment job to succeed and open the published URL.

The [deployment workflow](.github/workflows/deploy.yml) installs dependencies, builds with the `/zeroupload/` base path and publishes only `app/dist`. Hash-based tool routes (e.g. `#tool/merge-pdf`) work on the static host without a custom backend. Deployment is intentionally manual so code changes are not published until the workflow is run.

## Current limitations

- A functional MVP, not an independent security certification.
- Password-protected PDFs and PDF encryption are not supported.
- Page reconstruction can alter interactive PDF features and invalidate digital signatures.
- The image-based PDF compression method does not preserve searchable text or vector fidelity.
- Files are limited to 150 MiB each; very large or complex documents may exceed browser memory. Image canvases are capped at 32 megapixels (and 16,384 pixels per dimension).
- Processing performance, encoding support and memory availability depend on the user's browser and device.
- There is no dedicated offline/PWA installation, Office document conversion, audio/video processing, metadata removal guarantee or on-device AI yet.

## Roadmap

- Improve PDF compression while preserving text and vector content.
- Add explicit metadata removal, image rotation and more document tools.
- Introduce reusable local document preparation workflows and output size validation.
- Build a downloadable/offline release with locally available assets.
- Expand automated privacy checks, dependency auditing and cross-browser tests.
- Explore on-device OCR and AI features without remote document processing.

## Development goals and contributions

ZeroUpload is a hands-on software engineering project focused on modular design, browser APIs, binary file processing, asynchronous programming, concurrency, security, accessibility, automated testing and CI/CD.

Bug reports and feature suggestions are welcome via [GitHub Issues](https://github.com/revanthkrishnamg/zeroupload/issues). Please do not attach sensitive documents; use generated or anonymised samples instead. For changes, keep processing on-device, document trade-offs and add tests for new behaviour.

See the [product requirements](docs/requirements.md) for the broader project goals.
