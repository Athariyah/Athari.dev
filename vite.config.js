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

export default defineConfig({
  appType: 'mpa',
  plugins: [trailingSlashRedirect()],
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
