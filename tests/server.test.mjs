import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, copyFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';

test('local preview serves the root, preserves UTF-8 and rejects paths outside the build', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'unbound-server-test-'));
  const site = path.join(dir, '_site');
  await mkdir(site);
  await copyFile(new URL('../server.mjs', import.meta.url), path.join(dir, 'server.mjs'));
  const files = {
    'index.html': ['text/html', '<p>Crème brûlée — ✓</p>'],
    'app.js': ['text/javascript', 'const title = "Éléphant";'],
    'worker.mjs': ['text/javascript', 'export const title = "Éléphant";'],
    'styles.css': ['text/css', '/* café */'],
    'data.json': ['application/json', '{"city":"Montréal"}'],
    'manifest.webmanifest': ['application/manifest+json', '{"name":"Unbound – Déjà vu"}'],
    'icon.svg': ['image/svg+xml', '<svg><text>€</text></svg>'],
  };
  await Promise.all(Object.entries(files).map(([file, [, contents]]) => writeFile(path.join(site, file), contents)));
  const child = spawn(process.execPath, [path.join(dir, 'server.mjs')], {env: {...process.env, PORT: '0'}});
  t.after(async () => {
    child.kill();
    await new Promise(resolve => child.exitCode === null && child.signalCode === null ? child.once('exit', resolve) : resolve());
    await rm(dir, {recursive: true, force: true});
  });
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Preview server startup timed out')), 15000);
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('exit', (code, signal) => { clearTimeout(timer); reject(new Error(`Preview server exited: ${code || signal}`)); });
    child.stdout.on('data', chunk => {
      const result = /Unbound available on port (\d+)/.exec(chunk.toString());
      if (result) { clearTimeout(timer); resolve(Number(result[1])); }
    });
  });
  const root = `http://127.0.0.1:${port}`;
  for (const [file, [mime, body]] of Object.entries(files)) {
    const response = await fetch(root + (file === 'index.html' ? '/' : '/' + file));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), mime + '; charset=utf-8');
    assert.equal(await response.text(), body);
  }
  const escaped = await fetch(root + '/%2e%2e%2fserver.mjs');
  assert.equal(escaped.status, 403);
  await escaped.text();
  assert.equal((await fetch(root + '/missing')).status, 404);
});
