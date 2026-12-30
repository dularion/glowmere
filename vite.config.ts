import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { areDabs } from './src/dabs-check.ts';

// A build knows the commit it was made from (src/news.ts shows it beside the version before the game): the
// pipeline says which, a build on this computer asks git, and where neither answers the build goes without.
// The development copy says nothing: it runs whatever is in the folder.
if (process.argv.includes('build') && !process.env.VITE_BUILD) {
  try {
    process.env.VITE_BUILD = process.env.CI_COMMIT_SHORT_SHA || execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    // No git here (a copy of the files alone).
  }
}

// The sculpting tool (sculpt.html) saves its brush strokes into the project through the development server. Only
// this computer may do that, and only a well-formed list is written.
const keepsDabs: Plugin = {
  name: 'keeps-dabs',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__dabs', (request, response) => {
      const from = request.socket.remoteAddress ?? '';
      if (request.method !== 'POST' || !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(from)) {
        response.statusCode = 403;
        response.end();
        return;
      }
      let body = '';
      request.on('data', (chunk: Buffer) => {
        body += chunk;
        if (body.length > 2_000_000) request.destroy();
      });
      request.on('end', () => {
        try {
          const list: unknown = JSON.parse(body);
          if (!areDabs(list)) throw new Error('not a list of dabs');
          writeFileSync(new URL('./src/dabs.json', import.meta.url), `[\n${list.map((d) => `  ${JSON.stringify(d)}`).join(',\n')}\n]\n`);
          response.statusCode = 204;
        } catch {
          response.statusCode = 400;
        }
        response.end();
      });
    });
  },
};

// The browser only ever talks to its own origin; Vite hands the game socket to the server on 5198, so no CORS is needed.
const proxy = { '/ws': { target: 'ws://127.0.0.1:5198', ws: true } };
// The stable copy for playtesting: the built game on 5199 with its own game server on 5200.
const stable = { '/ws': { target: 'ws://127.0.0.1:5200', ws: true } };

export default defineConfig({
  plugins: [keepsDabs],
  // It never reloads by itself and only changes after `bun run build`.
  preview: { port: 5199, strictPort: true, host: true, proxy: stable, allowedHosts: ['.fritz.box', '.local'] },
  server: {
    port: 5197,
    strictPort: true,
    host: true,
    proxy,
    // Devices in the home network may open the page by this Mac's name as well as by its address.
    allowedHosts: ['.fritz.box', '.local'],
  },
});
