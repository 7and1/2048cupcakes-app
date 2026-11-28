'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { before, test } = require('node:test');

const directory = resolve(process.env.CUPCAKES_PAGES_UPLOAD || resolve(__dirname, '..'));
const scoped = '/assets/cupcakes-v13/';
const script = scoped + 'app.66723807418a.js';
const style = scoped + 'styles.46913ee75dcc.css';
let pages;

before(async () => {
  // Exercise the installed Wrangler Pages asset binding in-process, with no listener or proxy.
  const { unstable_generateASSETSBinding } = require(process.env.CUPCAKES_WRANGLER_MODULE || 'wrangler');
  const log = { log() {}, info() {}, debug() {}, warn: assert.fail, error: assert.fail };
  pages = await unstable_generateASSETSBinding({ directory, signal: AbortSignal.abort(), log });
});

function get(path) {
  return pages(new Request(new URL(path, 'https://cupcakes-offline.invalid')));
}

test('Pages returns a scoped no-store 404 for a missing game asset', async () => {
  for (const path of [scoped + 'missing.js', scoped + 'deep/missing.css']) {
    const response = await get(path);
    const header = response.headers.get('cache-control');
    const body = await response.text();
    assert.equal(response.status, 404, `Expected 404 for ${path}, cache-control: ${header}`);
    assert.equal(header, 'no-store');
    assert.equal(body, readFileSync(directory + scoped + '404.html', 'utf8'));
  }
});

test('Pages serves the fresh JS/CSS with exact bodies and a scoped no-store policy', async () => {
  for (const [path, mime] of [[script, /^(?:application|text)\/javascript(?:;|$)/], [style, /^text\/css(?:;|$)/]]) {
    const response = await get(path);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), mime);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), readFileSync(directory + path));
  }
});

test('Pages keeps the root fallback and historical asset policy outside the new namespace', async () => {
  const fallback = await get('/unknown-outside-game-assets');
  assert.equal(fallback.status, 200);
  assert.deepEqual(Buffer.from(await fallback.arrayBuffer()), readFileSync(directory + '/index.html'));
  const previous = await get('/assets/app.66723807418a.js');
  assert.equal(previous.status, 200);
  assert.match(previous.headers.get('cache-control'), /max-age=31536000, immutable/);
  assert.equal(previous.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(Buffer.from(await previous.arrayBuffer()), readFileSync(directory + '/assets/app.66723807418a.js'));
});

test('public entries still pair the raw legacy URLs with valid game assets', async () => {
  for (const path of ['/', '/unblocked/', '/how-to-play/', '/strategy/', '/cupcake-tiles/', '/privacy/', '/terms/']) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type'), /^text\/html(?:;|$)/i);
    const body = Buffer.from(await response.arrayBuffer());
    assert.deepEqual(body, readFileSync(directory + path + 'index.html'));
    assert.ok(body.includes('href="/styles.css"'), path);
    assert.equal(body.includes('src="/app.js"'), path === '/' || path === '/unblocked/', path);
  }
  for (const [alias, source, type] of [
    ['/app.js', script, /^(?:application|text)\/javascript(?:;|$)/i],
    ['/styles.css', style, /^text\/css(?:;|$)/i]
  ]) {
    const response = await get(alias);
    assert.equal(response.status, 200, alias);
    assert.match(response.headers.get('content-type'), type);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), readFileSync(directory + alias));
    assert.deepEqual(readFileSync(directory + alias), readFileSync(directory + source));
  }
});
