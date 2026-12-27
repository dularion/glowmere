import { defineConfig } from 'vite';

// The browser only ever talks to its own origin; Vite hands the game socket to the server on 5198, so no CORS is needed.
const proxy = { '/ws': { target: 'ws://127.0.0.1:5198', ws: true } };
// The stable copy for playtesting: the built game on 5199 with its own game server on 5200.
const stable = { '/ws': { target: 'ws://127.0.0.1:5200', ws: true } };

export default defineConfig({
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
