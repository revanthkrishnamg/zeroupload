# ZeroUpload requirements

## Functional

- Select or drag and drop supported local PDF, JPG, PNG and WebP files.
- Search and filter a directory of ten implemented tools.
- Merge PDF files in selected order; split by page range or into individual files.
- Reorder, rotate and remove PDF pages.
- Create a PDF from images or export selected PDF pages as images.
- Compress a PDF using explicit image-based conversion consent.
- Compress, convert and resize images, with adjustable format, quality and dimensions.
- Crop one image using a visual rectangular selection or exact original-pixel coordinates; preview, reset, validate and export the cropped image.
- Display processing progress, actionable errors and downloadable results.

## Non-functional

- No file upload endpoint, external processing API, account, or analytics.
- Serve fonts and PDF.js worker assets locally with restrictive production CSP.
- Validate file signatures, handle malformed files, bound canvas dimensions and file size.
- Support responsive layouts, keyboard controls and reduced motion.
- Keep PDF manipulation in a separate web worker; release object URLs and rendering resources.
- Verify output with unit and browser-level tests, including a check for upload/network requests.
- Preserve reproducible dependency versions via the npm lockfile.

## Future

Independent security audit, offline/PWA installation, stronger PDF compression that preserves selectable text, advanced office and media conversion.
