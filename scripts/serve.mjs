import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import site from '../site.config.json' with { type: 'json' };

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const base = new URL(site.productionUrl).pathname;
const port = Number(process.env.TITOVSKY_PORT || 4178);
const types = Object.freeze({
  '.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'
});

const server = http.createServer(async (req, res) => {
  try {
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (pathname === base.slice(0, -1) || pathname === '/') {
      res.writeHead(302, { Location: base }).end();
      return;
    }
    if (!pathname.startsWith(base)) {
      res.writeHead(404).end();
      return;
    }
    const decoded = decodeURIComponent(pathname.slice(base.length));
    const file = decoded === '' || decoded.endsWith('/') ? `${decoded}index.html` : decoded;
    const target = path.resolve(dist, file);
    const relative = path.relative(dist, target);
    if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
      res.writeHead(404).end();
      return;
    }
    const data = await fs.readFile(target);
    res.writeHead(200, {
      'Content-Type': types[path.extname(target)] ?? 'application/octet-stream',
      'Content-Length': data.length
    }).end(req.method === 'HEAD' ? undefined : data);
  } catch (error) {
    if (error instanceof URIError) {
      res.writeHead(400).end();
    } else if (['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code)) {
      const notFound = await fs.readFile(path.join(dist, '404.html')).catch(() => undefined);
      res.writeHead(404, { 'Content-Type': types['.html'] }).end(req.method === 'HEAD' ? undefined : notFound);
    } else {
      console.error(error);
      res.writeHead(500).end();
    }
  }
});
server.listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${base}`));
