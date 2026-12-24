// Tidekeeper server: static page + Server-Sent Events signal stream.
// Zero dependencies. `npm run demo` = simulated signals, `npm start` = live SDK.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { simulatedPacket } from './simulator.mjs';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'public');
const mode = process.argv.includes('--live') ? 'live' : 'demo';
const port = Number(process.env.PORT || 4173);
const clients = new Set();

function broadcast(event, data) {
  const frame = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(frame);
}

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml' };

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(`event: mode\ndata: ${JSON.stringify({ mode })}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  const path = normalize(join(root, url.pathname === '/' ? 'index.html' : url.pathname));
  if (!path.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(path);
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
});

server.listen(port, async () => {
  console.log(`Tidekeeper (${mode} mode) at http://127.0.0.1:${port}`);
  if (mode === 'demo') {
    const started = Date.now();
    setInterval(() => broadcast('packet', simulatedPacket(Date.now() - started)), 100);
  } else {
    try {
      const { startLive } = await import('./live.mjs');
      await startLive(
        (packet) => broadcast('packet', packet),
        (status) => { console.log('[smartspectra]', status); broadcast('status', status); },
      );
    } catch (err) {
      console.error(err.message);
      broadcast('status', { kind: 'error', message: err.message });
    }
  }
});
