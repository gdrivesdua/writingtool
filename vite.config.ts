import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Generates dist/404.html with noindex, follow metadata so Cloudflare Pages
      // returns a real HTTP 404 status for unknown paths while booting the React 404 view.
      {
        name: 'generate-404-html',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distIndex = path.resolve(__dirname, 'dist/index.html');
          const dist404 = path.resolve(__dirname, 'dist/404.html');
          if (!fs.existsSync(distIndex)) {
            return;
          }
          const title = '404 – Page Not Found – FIGXO';
          const desc =
            'The page you requested does not exist on FIGXO. Return to the dashboard or browse our SEO, AdSense, and domain audit tools.';
          const raw = fs.readFileSync(distIndex, 'utf-8');
          const html404 = raw
            .replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${title}</title>`)
            .replace(
              /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
              () => `<meta name="description" content="${desc}" />`
            )
            .replace(
              /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
              () => `<meta name="keywords" content="404, page not found, FIGXO" />`
            )
            .replace(
              /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
              () => `<meta name="robots" content="noindex, follow" />`
            )
            .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>\s*/i, () => '')
            .replace(
              /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
              () => `<meta property="og:title" content="${title}" />`
            )
            .replace(
              /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
              () => `<meta property="og:description" content="${desc}" />`
            )
            .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>\s*/i, () => '')
            .replace(
              /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
              () => `<meta property="og:image:alt" content="${title}" />`
            )
            .replace(
              /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
              () => `<meta name="twitter:title" content="${title}" />`
            )
            .replace(
              /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
              () => `<meta name="twitter:description" content="${desc}" />`
            )
            .replace(
              /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i,
              () => `<meta name="twitter:image:alt" content="${title}" />`
            )
            .replace(
              /<script\s+type="application\/ld\+json"\s+id="app-jsonld">[\s\S]*?<\/script>\s*/i,
              () => ''
            )
            .replace(
              /<noscript>[\s\S]*?<\/noscript>/i,
              () => `<noscript>
      <main style="max-width:760px;margin:40px auto;padding:24px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;">
        <h1>${title}</h1>
        <p>${desc}</p>
        <p><a href="/">Back to FIGXO Dashboard</a></p>
      </main>
    </noscript>`
            );
          fs.writeFileSync(dist404, html404, 'utf-8');
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
