import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '_site');
const port = Number(process.env.PORT || 4173);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.gz': 'application/gzip',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(root + path.sep) && file !== root) {
      res.writeHead(403);
      return res.end();
    }
    const target = url.pathname.endsWith('/') ? path.join(file, 'index.html') : file;
    const body = await fs.readFile(target);
    const headers = {
      'Content-Type': mime[path.extname(target)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    };
    // The local dev server must behave like a range-capable static origin
    // for real audio seeking, including when a service worker is blocked.
    // A test-only query opts out so the service-worker 200-to-206 fallback
    // remains exercised in the separate offline regression.
    if (path.extname(target) === '.mp3' && !url.searchParams.has('nightfall-range-fallback')) {
      headers['Accept-Ranges'] = 'bytes';
      const range = req.headers.range;
      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        let start = 0, end = body.length - 1;
        if (match?.[1]) {
          start = Number(match[1]);
          if (match[2]) end = Math.min(Number(match[2]), end);
        } else if (match?.[2]) start = Math.max(0, body.length - Number(match[2]));
        if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) ||
            !Number.isSafeInteger(end) || start < 0 || start >= body.length || end < start) {
          res.writeHead(416, {...headers, 'Content-Range': 'bytes */' + body.length});
          return res.end();
        }
        const part = body.subarray(start, end + 1);
        res.writeHead(206, {...headers, 'Content-Range': `bytes ${start}-${end}/${body.length}`, 'Content-Length': part.length});
        return res.end(req.method === 'HEAD' ? undefined : part);
      }
    }
    res.writeHead(200, {...headers, 'Content-Length': body.length});
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Unbound available on port ${server.address().port}`);
});
