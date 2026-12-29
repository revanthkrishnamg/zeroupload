# ZeroUpload app

This directory contains the React + TypeScript + Vite application. See the repository README for the feature list, privacy model and limitations.

## Development

```sh
npm ci
npm run dev
npm run build
npm test
npm run lint
```

Run the browser tests after building:

```sh
npx playwright install chromium
npm run test:e2e
```

File processing lives in `src/lib`, separated from the reusable interface components and tool pages. PDF.js resources are copied from the installed package into generated local public assets by Vite.
