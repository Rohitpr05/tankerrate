import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// `local run` and every deployment set these two. Both are safe in browser code.
const url = process.env.AMPLIFY_BACKEND_URL ?? ''
const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? ''

// Static hosting cannot set response headers, so the policy ships in the built page.
// Build only: the dev server needs inline scripts.
const csp = (): Plugin => ({
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      injectTo: 'head-prepend',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content: [
          "default-src 'self'",
          "script-src 'self'",
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: https://tile.openstreetmap.org",
          `connect-src 'self' ${url ? new URL(url).origin : ''}`.trim(),
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
        ].join('; '),
      },
    },
  ],
})

export default defineConfig({
  plugins: [react(), csp()],
  define: {
    'import.meta.env.AMPLIFY_BACKEND_URL': JSON.stringify(url),
    'import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY': JSON.stringify(key),
  },
})
