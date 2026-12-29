# ZeroUpload

A privacy-first, browser-based file toolkit. Convert, compress, merge and edit documents without sending the selected files to a processing server.

## Run locally

Requires Node.js compatible with the Vite version in the lockfile (Node 24 recommended).

```sh
cd app
npm ci
npm run dev
```

```sh
npm run build
npm test
npm run lint
npx playwright install chromium
npm run test:e2e
```

## Implemented tools

- Merge, split, organise and rotate PDF pages, using pdf-lib in a dedicated worker.
- PDF compression by rasterising pages to JPEG, with a quality and resolution setting. The original is returned if it is smaller. Rasterising removes selectable text, links, forms and signatures; users must consent first.
- Image to PDF (one image per A4 page; JPEG on white background).
- PDF to JPEG, PNG or WebP, using local PDF.js rendering.
- Batch JPEG/PNG/WebP image conversion, resizing and compression via Canvas.

All operations run on-device. No upload endpoint, account system, external file-processing API, or analytics script is included. Fonts, worker code and PDF.js rendering resources are served with the application. The production CSP blocks third-party requests; same-origin GETs may load the app and its bundled resources. The browser and host still receive normal requests for app resources.

## Layout

```text
app/src/
  components/     Reusable UI, file controls, settings, React Bits
  pages/          Landing page and tool workspaces
  lib/            Tool registry, file validation, PDF and image engines
  App.tsx         Hash routing and application shell
  index.css       Design tokens and global styles
  App.css         Shared interface and responsive layouts
```

## Limitations

This is a functional MVP, not a completed security audit. PDF passwords/encryption are unsupported, page reconstruction can alter interactive PDF features and invalidate digital signatures, and malformed or complex documents may fail. Large documents are bounded by browser memory and a 150 MiB per-file admission limit; image canvases have size limits. A dedicated offline/PWA release, office formats, strong PDF compression that preserves searchable text, and audio/video tooling are future work.

## Deploy to GitHub Pages

In repository **Settings → Pages**, select **GitHub Actions** as the publishing source. In **Actions**, select **Deploy ZeroUpload to GitHub Pages**, choose **Run workflow**, and run it from `main`. The workflow builds the static app using the `/zeroupload/` base path and publishes only `app/dist`. Repeat this workflow after changes to publish a new release. Local development continues to use the normal root path.

Expected address: https://revanthkrishnamg.github.io/zeroupload/
