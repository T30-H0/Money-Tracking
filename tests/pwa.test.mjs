import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import sharp from 'sharp';
import { loadSource } from '../scripts/load-source.mjs';

const workerSource = await fs.readFile('public/sw.js', 'utf8');
function worker() {
  const listeners = new Map();
  const entries = new Map();
  const deleted = [];
  let names = ['money-tracking-offline-old', 'unrelated-cache'];
  let network = async () => new Response('online');
  let claims = 0;
  let opened;
  const cache = {
    async addAll(requests) {
      for (const request of requests) entries.set(new URL(request.url).pathname, new Response('cached:' + new URL(request.url).pathname));
    },
    async match(key) { return entries.get(key)?.clone(); },
  };
  vm.runInNewContext(workerSource, {
    self: { location: { origin: 'https://app.test' }, clients: { async claim() { claims++; } }, addEventListener: (name, callback) => listeners.set(name, callback) },
    caches: { async open(name) { opened = name; return cache; }, async keys() { return names; }, async delete(name) { deleted.push(name); return true; } },
    Request: class extends Request { constructor(url, options) { super(new URL(url, 'https://app.test'), options); } },
    Response, URL, fetch: (...args) => network(...args),
  });
  return {
    entries, deleted,
    network(fn) { network = fn; },
    async lifecycle(name) { let promise; listeners.get(name)({ waitUntil(value) { promise = value; } }); await promise; names = [...names, opened]; },
    get claims() { return claims; },
    request(path, options = {}) {
      let promise;
      listeners.get('fetch')({ request: { url: new URL(path, 'https://app.test').href, method: 'GET', mode: 'cors', ...options }, respondWith(value) { promise = value; } });
      return promise;
    },
  };
}

test('worker only precaches the three public offline resources; activation preserves other caches', async () => {
  const sw = worker();
  await sw.lifecycle('install');
  assert.deepEqual([...sw.entries.keys()], ['/pwa/offline.html', '/pwa/offline.css', '/pwa/icon-192.png']);
  await sw.lifecycle('activate');
  assert.deepEqual(sw.deleted, ['money-tracking-offline-old']);
  assert.equal(sw.claims, 1);
  assert.ok(!workerSource.includes('skipWaiting('));
});

test('navigation uses network, falls back only on network failure, and recovers online', async () => {
  const sw = worker();
  await sw.lifecycle('install');
  assert.equal(await (await sw.request('/transactions/123', { mode: 'navigate' })).text(), 'online');
  sw.network(async () => { throw new TypeError('offline'); });
  assert.equal(await (await sw.request('/transactions/123', { mode: 'navigate' })).text(), 'cached:/pwa/offline.html');
  assert.equal(await (await sw.request('/pwa/offline.css')).text(), 'cached:/pwa/offline.css');
  sw.network(async () => new Response('server error', { status: 500 }));
  assert.equal((await sw.request('/', { mode: 'navigate' })).status, 500);
  sw.network(async () => new Response('back online'));
  assert.equal(await (await sw.request('/', { mode: 'navigate' })).text(), 'back online');
  assert.equal(sw.entries.size, 3);
});

test('worker does not intercept API, RSC, Server Actions or cross-origin requests', () => {
  const sw = worker();
  for (const [path, options] of [
    ['/api/finance?resource=month:2026-11', {}], ['/transactions?_rsc=123', {}],
    ['/', { method: 'POST', mode: 'navigate' }], ['/auth/callback?code=123', {}],
    ['https://example.supabase.co/rest/v1/transactions', {}], ['/pwa/offline.css?anything=1', {}],
  ]) assert.equal(sw.request(path, options), undefined);
});

test('manifest and every startup image reference a correctly sized generated asset', async () => {
  const manifest = loadSource('app/manifest').default();
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.id, '/');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.background_color, '#f6f8f7');
  for (const icon of manifest.icons) {
    const metadata = await sharp('public' + icon.src).metadata();
    assert.equal(`${metadata.width}x${metadata.height}`, icon.sizes);
    assert.equal(metadata.hasAlpha, false);
  }
  const { STARTUP_IMAGES } = loadSource('lib/pwa/config');
  assert.equal(new Set(STARTUP_IMAGES.map((image) => image.media)).size, STARTUP_IMAGES.length);
  await Promise.all(STARTUP_IMAGES.map(async (image) => {
    const metadata = await sharp('public' + image.url).metadata();
    assert.equal(metadata.width, image.width);
    assert.equal(metadata.height, image.height);
  }));
  const html = await fs.readFile('public/pwa/offline.html', 'utf8');
  assert.ok(html.includes('lang="en"'));
  assert.ok(!html.includes('<script'));
  assert.ok(!html.includes('/_next/'));
});

test('public PWA documents bypass auth without initializing Supabase', async () => {
  const { proxy } = loadSource('proxy');
  const { NextRequest } = await import('next/server.js');
  for (const path of ['/manifest.webmanifest', '/sw.js', '/pwa/offline.html', '/pwa/offline.css']) {
    const response = await proxy(new NextRequest('https://app.test' + path));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('location'), null);
    assert.equal(response.headers.get('set-cookie'), null);
  }
});
