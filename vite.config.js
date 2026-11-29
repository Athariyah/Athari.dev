import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const page = (p) => fileURLToPath(new URL(p, import.meta.url));

/**
 * Кейсы лежат как /projects/<slug>.html и открываются по чистому адресу
 * /projects/<slug> (Vite и большинство статических хостингов делают это сами).
 * Здесь только нормализуем вариант со слешем на конце: /projects/<slug>/ → /projects/<slug>.
 */
function trailingSlashRedirect() {
  const handler = (req, res, next) => {
    const match = req.url && req.url.match(/^\/projects\/([a-z0-9-]+)\/(\?.*)?$/);
    if (!match) return next();
    res.statusCode = 301;
    res.setHeader('Location', `/projects/${match[1]}${match[2] || ''}`);
    res.end();
  };
  return {
    name: 'athari:trailing-slash-redirect',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

/**
 * Open Graph требует абсолютный адрес картинки превью. Адрес сайта задаётся при сборке:
 *   SITE_URL=https://example.com npm run build
 * Без SITE_URL пути остаются относительными, а сборка напоминает об этом.
 */
function absoluteOgImage() {
  const site = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  let warned = false;
  return {
    name: 'athari:absolute-og-image',
    apply: 'build',
    transformIndexHtml(html) {
      if (!site) {
        if (!warned) {
          warned = true;
          console.warn('[athari] SITE_URL не задан: og:image останется относительным, превью в соцсетях может не появиться.');
        }
        return html;
      }
      return html.replace(/(<meta\s+property="og:image"\s+content=")\//g, `$1${site}/`);
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  plugins: [trailingSlashRedirect(), absoluteOgImage()],
  build: {
    rolldownOptions: {
      input: {
        main: page('./index.html'),
        scorekeeper: page('./projects/scorekeeper.html'),
        foresail: page('./projects/foresail.html'),
      },
    },
  },
});
