import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const productionOrigin = 'https://taifernandes-modaintima.pages.dev'
const shareImagePath = '/compartilhar-tai-20261226-v3.jpg'

// Social crawlers read the built HTML, not the client-side React app.
// Use the immutable Cloudflare deployment URL for previews; keep the
// production URL for main and preserve the official SEO canonical.
function shareOrigin(env = process.env) {
  if (env.CF_PAGES_BRANCH === 'main' || !env.CF_PAGES_URL) {
    return productionOrigin
  }
  try {
    const url = new URL(env.CF_PAGES_URL)
    if (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      url.hostname.endsWith('.taifernandes-modaintima.pages.dev')
    ) {
      return url.origin
    }
  } catch {
    // Invalid deployment URL: use the canonical origin.
  }
  return productionOrigin
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'tai-social-preview-origin',
      transformIndexHtml(html) {
        const origin = shareOrigin()
        return html
          .replaceAll(productionOrigin + shareImagePath, origin + shareImagePath)
          .replace(
            /(property="og:url"\s+content=")https:\/\/taifernandes-modaintima\.pages\.dev\//,
            (_, prefix) => prefix + origin + '/',
          )
      },
    },
  ],
})
