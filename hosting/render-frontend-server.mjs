/**
 * Mallqui Gym: lightweight static Angular hosting + same-origin Laravel API.
 * Alternate hosting while the Vercel free-plan deployment quota is exhausted.
 * No application components, routes, data, or auth flows are changed.
 */
import http from 'node:http';
import https from 'node:https';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(dirname, '../FRONTEND/suma-angular/dist/mallqui-gym-frontend/browser');
const port = Number(process.env.PORT || 10000);
const apiOrigin = new URL('https://mallqui-gym-api.onrender.com');
const mimeTypes = {
  '.html':'text/html; charset=utf-8',
  '.js':'application/javascript; charset=utf-8',
  '.mjs':'application/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml',
  '.png':'image/png',
  '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg',
  '.webp':'image/webp',
  '.gif':'image/gif',
  '.ico':'image/x-icon',
  '.woff':'font/woff',
  '.woff2':'font/woff2',
  '.ttf':'font/ttf',
  '.avif':'image/avif',
  '.mp4':'video/mp4',
  '.pdf':'application/pdf'
};

function serveFile(file, req, res) {
  let info;
  try { info = statSync(file); } catch { res.writeHead(404); res.end('No encontrado'); return; }
  if (!info.isFile()) { res.writeHead(404); res.end('No encontrado'); return; }
  const suffix = path.extname(file).toLowerCase();
  const cache = suffix === '.html' ? 'no-cache, no-store, must-revalidate' : /\.[a-zA-Z0-9_-]{12,}\./.test(path.basename(file))
    ? 'public, max-age=31536000, immutable' : 'public, max-age=3600';
  res.writeHead(200, {
    'Content-Type': mimeTypes[suffix] || 'application/octet-stream',
    'Content-Length': info.size,
    'Cache-Control': cache,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  });
  if (req.method === 'HEAD') { res.end(); return; }
  createReadStream(file).pipe(res);
}

function relayApi(req, res) {
  const requestPath = req.url || '/';
  const url = new URL(requestPath, apiOrigin);
  const headers = { ...req.headers };
  delete headers.host;
  delete headers.connection;
  headers['x-forwarded-host'] = req.headers.host || '';
  headers['x-forwarded-proto'] = 'https';
  const upstream = https.request(url, {
    method: req.method,
    headers,
    timeout: 60000
  }, upstreamResponse => {
    const responseHeaders = { ...upstreamResponse.headers };
    delete responseHeaders.connection;
    res.writeHead(upstreamResponse.statusCode || 502, responseHeaders);
    if (req.method === 'HEAD') { upstreamResponse.resume(); res.end(); return; }
    upstreamResponse.pipe(res);
  });
  upstream.on('timeout', () => upstream.destroy(new Error('Tiempo de espera agotado')));
  upstream.on('error', error => {
    if (!res.headersSent) {
      res.writeHead(502, { 'content-type':'application/json; charset=utf-8' });
      res.end(JSON.stringify({ message: 'No se pudo contactar el servidor de Mallqui Gym.' }));
    } else res.destroy(error);
  });
  req.pipe(upstream);
}

if (!existsSync(path.join(publicDir, 'index.html'))) {
  console.error('Angular no compilado en', publicDir);
  process.exit(1);
}

const server = http.createServer((req, res) => {
  if (req.url?.startsWith('/healthz')) {
    res.writeHead(200, { 'Content-Type':'application/json' });
    res.end(JSON.stringify({ status:'ok', service:'mallqui-gym-frontend' }));
    return;
  }
  let url;
  try { url = new URL(req.url || '/', 'http://local.mg'); }
  catch { res.writeHead(400); res.end('Solicitud no válida'); return; }
  if (/^\/(?:api|uploads|storage)(?:\/|$)/.test(url.pathname)) {
    relayApi(req, res);
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow:'GET, HEAD' }); res.end('Método no permitido'); return;
  }
  let requested;
  try { requested = decodeURIComponent(url.pathname); }
  catch { res.writeHead(400); res.end('Ruta no válida'); return; }
  // Constrain traversal and symlinks to the compiled Angular directory.
  const candidate = path.resolve(publicDir, '.' + requested);
  if (candidate !== publicDir && !candidate.startsWith(publicDir + path.sep)) {
    res.writeHead(403); res.end('Acceso denegado'); return;
  }
  if (requested !== '/' && path.extname(requested) && !existsSync(candidate)) {
    res.writeHead(404); res.end('Recurso no encontrado'); return;
  }
  if (requested !== '/' && existsSync(candidate)) {
    serveFile(candidate, req, res);
    return;
  }
  serveFile(path.join(publicDir, 'index.html'), req, res);
});

server.listen(port, '0.0.0.0', () => {
  console.info('Mallqui Gym disponible en el puerto', port);
});
