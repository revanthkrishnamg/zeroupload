import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { cpSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

// PDF.js may need fonts, character maps and decoders for complex documents.
// Copy them from the installed package so no CDN or external font fetch is needed.
function localPdfAssets() {
  return {
    name: 'local-pdf-assets',
    configResolved() {
      const source = resolve('node_modules/pdfjs-dist')
      const target = resolve('public/pdfjs')
      mkdirSync(target, { recursive: true })
      for (const name of ['cmaps', 'standard_fonts', 'wasm', 'iccs', 'LICENSE']) cpSync(resolve(source, name), resolve(target, name), { recursive: true })
    },
  }
}
function productionSecurity() {
  return {
    name: 'production-security',
    apply: 'build' as const,
    transformIndexHtml() {
      return [{
        tag: 'meta',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content: "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data: blob:; worker-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'",
        },
        injectTo: 'head-prepend' as const,
      }]
    },
  }
}
export default defineConfig({ plugins: [react(), localPdfAssets(), productionSecurity()] })
