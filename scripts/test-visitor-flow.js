'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash, webcrypto } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const root = join(__dirname, '..');
const stateKey = '2048cupcakes.active.v3';
const now = Date.UTC(2026, 10, 24, 18);
const active = {
  version: 4, mode: 'classic', theme: 'cupcakes', dailyDate: '2026-11-24',
  board: [0, 2, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  moves: 1, score: 0, totalMerges: 0, rngState: 9, shuffleLeft: 1,
  questId: 'reach-128', previous: null
};

function gameAssets(markup) {
  return {
    style: markup.match(/rel="stylesheet" href="([^"]+)"/)?.[1],
    script: markup.match(/<script src="([^"]+)"/)?.[1]
  };
}

// Run the shipped handlers with in-memory events, focus, storage, and time.
function mount({
  route = 'index.html', markup = readFileSync(join(root, route), 'utf8'),
  script = readFileSync(join(root, gameAssets(markup).script), 'utf8'),
  saved, data = new Map(saved ? [[stateKey, JSON.stringify(saved)]] : []),
  rejectWrite = false, rejectDialog = false, confirm = false
} = {}) {
  const elements = new Map();
  const modes = [];
  const frames = new Map();
  const intervals = new Map();
  const document = { activeElement: null, visibilityState: 'visible' };
  let clock = now;
  let handle = 0;
  let confirmations = 0;

  function element(attributes = '', content = '') {
    const attrs = new Map(Array.from(attributes.matchAll(/([-\w]+)(?:="([^"]*)")?/g), ([, name, value]) => [name, value || '']));
    const listeners = new Map();
    const el = {
      dataset: { mode: attrs.get('data-mode') },
      classList: { add() {}, toggle() {} },
      style: {}, children: [], hidden: attrs.has('hidden'),
      disabled: attrs.has('disabled'), tabIndex: Number(attrs.get('tabindex') ?? -1),
      textContent: content.trim(), open: false,
      setAttribute(name, value) { attrs.set(name, String(value)); },
      getAttribute(name) { return attrs.get(name); },
      append(...children) { this.children.push(...children); },
      appendChild(child) { this.append(child); },
      replaceChildren(...children) { this.children = children; },
      addEventListener(type, callback) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(callback);
      },
      fire(type, values = {}) {
        const event = {
          currentTarget: this, defaultPrevented: false,
          preventDefault() { this.defaultPrevented = true; }, ...values
        };
        for (const callback of listeners.get(type) || []) callback(event);
        return event;
      },
      focus() {
        if (this.hidden || this.disabled || document.activeElement === this) return;
        document.activeElement = this;
        this.fire('focus');
      },
      showModal() {
        if (rejectDialog) throw new Error('Synthetic dialog failure');
        this.open = true;
        elements.get('restartCancel')?.focus();
      },
      close(value = '') {
        this.open = false;
        this.returnValue = value;
        this.fire('close');
      }
    };
    return el;
  }

  for (const [, attributes, content] of markup.matchAll(/<[a-z][\w-]*(\s[^<>]*?)>([^<]*)/gi)) {
    if (!/\bid=|\bdata-mode=/.test(attributes)) continue;
    const el = element(attributes, content);
    if (el.getAttribute('id')) elements.set(el.getAttribute('id'), el);
    if (el.dataset.mode) modes.push(el);
  }
  const byId = (id) => elements.get(id);
  Object.assign(document, {
    body: element(), createElement: () => element(), createDocumentFragment: () => element(),
    querySelector: (selector) => byId(selector.slice(1)),
    querySelectorAll: (selector) => selector === '.mode-button' ? modes : [],
    addEventListener() {}
  });
  const window = {
    localStorage: {
      getItem: (key) => data.get(key),
      setItem(key, value) {
        if (rejectWrite) throw new Error('Synthetic storage write failure');
        data.set(key, value);
      }
    },
    matchMedia: () => ({ matches: true }),
    confirm() { confirmations++; return confirm; },
    addEventListener() {}, setTimeout() {},
    requestAnimationFrame(callback) { frames.set(++handle, callback); return handle; },
    cancelAnimationFrame(id) { frames.delete(id); },
    setInterval(callback) { intervals.set(++handle, callback); return handle; },
    clearInterval(id) { intervals.delete(id); }
  };
  class Clock extends Date {
    constructor(value = clock) { super(value); }
    static now() { return clock; }
  }
  runInNewContext(script, { window, document, navigator: {}, Date: Clock }, { filename: gameAssets(markup).script });
  return {
    byId, modes, markup, document,
    confirmations: () => confirmations,
    current: () => JSON.parse(data.get(stateKey)),
    status() {
      for (const [id, callback] of frames) {
        frames.delete(id);
        callback();
      }
      return byId('gameStatus').textContent;
    },
    advance(ms) {
      clock += ms;
      for (const callback of [...intervals.values()]) callback();
    }
  };
}

test('a dialog opening failure falls back to confirmation and can be retried', () => {
  const game = mount({ saved: active, rejectDialog: true });
  const trigger = game.byId('newGame');
  trigger.fire('click');
  trigger.fire('click');
  assert.equal(game.confirmations(), 2);
  assert.equal(game.document.activeElement, trigger);
  assert.deepEqual(game.current().board, active.board);

  const confirmed = mount({ saved: active, rejectDialog: true, confirm: true });
  confirmed.byId('newGame').fire('click');
  assert.equal(confirmed.current().moves, 0);
  assert.equal(confirmed.document.activeElement, confirmed.byId('board'));
});

test('both play routes offer the same confirmation and keep the Blitz clock visible', () => {
  for (const route of ['index.html', 'unblocked/index.html']) {
    const game = mount({ route, saved: { ...active, mode: 'blitz', timerEndsAt: now + 1000 } });
    const trigger = game.byId('newGame');
    trigger.fire('click');
    const dialog = game.byId('restartDialog');
    assert.equal(dialog.open, true, route);
    assert.match(game.byId('restartDescription').textContent, /timer keeps running/i);
    game.advance(1000);
    assert.equal(dialog.open, true);
    assert.equal(game.document.activeElement, game.byId('restartCancel'));
    dialog.close();
    assert.equal(game.document.activeElement, trigger);
    assert.equal(game.current().timeLeft, 0);
    assert.deepEqual(game.current().board, active.board);
  }
});

test('a saved result offers Undo and restores keyboard play after recovery', () => {
  const game = mount({ saved: { ...active, over: true, previous: active } });
  const board = game.byId('board');
  assert.equal(board.tabIndex, -1);
  board.focus();
  assert.equal(game.document.activeElement, game.byId('overlayUndo'));
  game.byId('overlayUndo').fire('click');
  assert.equal(game.byId('resultOverlay').hidden, true);
  assert.equal(game.document.activeElement, board);
  assert.equal(board.tabIndex, 0);
  assert.equal(board.fire('keydown', { key: 'ArrowLeft' }).defaultPrevented, true);
  assert.equal(game.current().moves, 2);
});

test('expired Blitz Undo restores the board without claiming the clock restarted', () => {
  const timed = { ...active, mode: 'blitz', timeLeft: 1, timerEndsAt: now };
  const game = mount({ saved: { ...timed, previous: timed } });
  assert.match(game.byId('overlayText').textContent, /time is up/i);
  game.byId('undoMove').fire('click');
  assert.match(game.status(), /time is up/i);
  assert.equal(game.byId('resultOverlay').hidden, false);
  assert.equal(game.byId('overlayUndo').hidden, true);
  assert.equal(game.document.activeElement, game.byId('overlayNew'));
  assert.equal(game.current().timeLeft, 0);
});

test('win instructions accurately describe the pause and resume keyboard play', () => {
  const game = mount({ saved: { ...active, mode: 'blitz', timerEndsAt: now + 30000, won: true } });
  assert.match(game.byId('overlayText').textContent, /timer keeps running/i);
  game.byId('hintMove').fire('click');
  assert.match(game.status(), /keep playing/i);
  game.byId('overlayContinue').fire('click');
  assert.equal(game.document.activeElement, game.byId('board'));
  assert.equal(game.current().continued, true);
  assert.equal(game.current().timerEndsAt, now + 30000);
});

test('a move and quest completed together use one announcement channel', () => {
  const game = mount({ saved: { ...active, board: [64, 64, ...Array(14).fill(0)] } });
  game.byId('board').fire('keydown', { key: 'ArrowLeft' });
  assert.match(game.status(), /Score 128.*Quest complete: Reach a 128 tile/);
  assert.doesNotMatch(game.byId('board').getAttribute('aria-describedby'), /gameStatus/);
  assert.equal(game.byId('toastStack').getAttribute('aria-hidden'), 'true');
});

test('saved and fresh boards are explicit, and a failed save leaves the game playable', () => {
  const saved = mount({ saved: active });
  assert.match(saved.byId('saveStatus').textContent, /saved board loaded/i);
  saved.byId('newGame').fire('click');
  saved.byId('restartDialog').close('restart');
  assert.match(saved.byId('saveStatus').textContent, /fresh board/i);

  const failed = mount({ saved: active, rejectWrite: true });
  failed.byId('board').fire('keydown', { key: 'ArrowLeft' });
  assert.match(failed.byId('saveStatus').textContent, /could not save/i);
  assert.equal(failed.byId('moves').textContent, '2');
  assert.deepEqual(failed.current().board, active.board);
});

test('the timed mode exposes its selected state and the countdown uses seconds', () => {
  const game = mount({ saved: { ...active, mode: 'blitz', timerEndsAt: now + 30000 } });
  assert.equal(game.modes.find((button) => button.dataset.mode === 'blitz').getAttribute('aria-pressed'), 'true');
  assert.equal(game.modes.find((button) => button.dataset.mode === 'classic').getAttribute('aria-pressed'), 'false');
  assert.match(game.markup, /id="timerStat"[^>]*><span>Seconds left<\/span>/);
});

test('a second touch cannot move the board or cancel the primary swipe', () => {
  const game = mount({ saved: active });
  const board = game.byId('board');
  const primary = { pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: 90, clientY: 20 };
  const second = { ...primary, pointerId: 8, isPrimary: false };
  board.fire('pointerdown', primary);
  board.fire('pointerdown', second);
  board.fire('pointerup', { ...second, clientX: 20 });
  board.fire('pointercancel', second);
  assert.equal(game.current().moves, 1);
  board.fire('pointerup', { ...primary, clientX: 20 });
  assert.equal(game.current().moves, 2);
});

test('keyboard instructions precede the board on both play routes', () => {
  for (const route of ['index.html', 'unblocked/index.html']) {
    const { markup, byId } = mount({ route, saved: active });
    assert.ok(markup.indexOf('id="controlHelp"') < markup.indexOf('id="board"'), route);
    assert.match(byId('controlHelp').textContent, /tab .*arrow keys or WASD/i, route);
    assert.match(byId('controlHelp').textContent, /swipe/i, route);
  }
});

test('Keep playing returns to the playable board while Escape returns to the trigger', () => {
  for (const route of ['index.html', 'unblocked/index.html']) {
    const game = mount({ route, saved: active });
    const trigger = game.byId('newGame');
    const dialog = game.byId('restartDialog');
    const board = game.byId('board');

    trigger.fire('click');
    dialog.close();
    assert.equal(game.document.activeElement, trigger, route);

    trigger.fire('click');
    dialog.close('cancel');
    assert.equal(game.document.activeElement?.getAttribute('id'), 'board', route);
    assert.deepEqual(game.current().board, active.board, route);
    game.status();
    assert.equal(board.fire('keydown', { key: 'ArrowLeft' }).defaultPrevented, true, route);
    assert.equal(game.current().moves, 2, route);
  }
});

test('Undo on an expired legacy Blitz board restores tiles and preserves timeout', () => {
  const previous = { ...active, timeLeft: 20 };
  const game = mount({ saved: {
    ...active, version: 3, mode: 'blitz', over: true, timeLeft: 0,
    board: [4, ...Array(15).fill(0)], moves: 2, previous
  } });
  assert.match(game.byId('overlayText').textContent, /time is up/i);
  game.byId('overlayUndo').fire('click');
  assert.deepEqual(game.current().board, previous.board);
  assert.equal(game.current().timeLeft, 0);
  assert.equal(game.byId('resultOverlay').hidden, false);
  assert.equal(game.document.activeElement, game.byId('overlayNew'));
  assert.match(game.status(), /time is up/i);
  game.advance(500);
  assert.equal(game.byId('timer').textContent, '0');
});

test('Undo on a running legacy Blitz board preserves the current deadline', () => {
  const previous = { ...active, timeLeft: 20 };
  const game = mount({ saved: { ...active, version: 3, mode: 'blitz', timeLeft: 5, previous } });
  game.byId('undoMove').fire('click');
  assert.equal(game.current().timeLeft, 5);
  assert.equal(game.current().timerEndsAt, now + 5000);
  game.advance(5000);
  assert.match(game.status(), /time is up/i);
  assert.equal(game.byId('resultOverlay').hidden, false);
});

test('Blitz timeout and a quest completed before the next frame are both announced', () => {
  const game = mount({ saved: {
    ...active, mode: 'blitz', timerEndsAt: now + 1000, board: [64, 64, ...Array(14).fill(0)]
  } });
  game.byId('board').fire('keydown', { key: 'ArrowLeft' });
  assert.match(game.byId('questProgressText').textContent, /100%/);
  game.advance(1000);
  const status = game.status();
  assert.match(status, /Blitz time is up\./);
  assert.match(status, /Quest complete: Reach a 128 tile!/);
});

test('the first touch on the board can swipe while another touch is held outside it', () => {
  const game = mount({ saved: active });
  const board = game.byId('board');
  const firstOnBoard = {
    pointerId: 8, pointerType: 'touch', isPrimary: false, button: 0, clientX: 90, clientY: 20
  };
  const secondOnBoard = { ...firstOnBoard, pointerId: 9 };
  board.fire('pointerdown', firstOnBoard);
  board.fire('pointerdown', secondOnBoard);
  board.fire('pointerup', { ...secondOnBoard, clientX: 20 });
  assert.equal(game.current().moves, 1);
  board.fire('pointerup', { ...firstOnBoard, clientX: 20 });
  assert.equal(game.current().moves, 2);
});

const release7 = '8834106';
const release11 = 'd594bdd';
const release12 = 'babeb250';
const release13 = 'cf56571';
const release13Alias = 'a90c4b4';
const candidateCache = '2048cupcakes-static-v13-stable-entry';
const currentAssets = {
  script: '/assets/cupcakes-v13/app.66723807418a.js',
  style: '/assets/cupcakes-v13/styles.46913ee75dcc.css'
};
const origin = 'https://2048cupcakes.app';
const shellPages = ['/', '/index.html', '/how-to-play/', '/strategy/', '/cupcake-tiles/', '/unblocked/', '/privacy/', '/terms/'];
const legacyPaths = ['/app.js', '/styles.css'];
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

function releaseFile(revision, url) {
  const path = url.slice(1) + (url.endsWith('/') ? 'index.html' : '');
  return revision
    ? execFileSync('git', ['show', `${revision}:${path}`], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] })
    : readFileSync(join(root, path));
}

// Keep the HTTP cache separate from Cache Storage and run the real worker for each release.
function browserCache() {
  const http = new Map();
  const edge = new Map();
  const storage = new Map();
  const requests = [];
  const openedCaches = new Set();
  let release;
  let offline = false;
  let controller;
  const url = (value) => new URL(value.url || value, origin).href;
  async function fetch(request, options = {}) {
    if (offline) throw new TypeError('Offline');
    const key = url(request);
    const pathname = new URL(key).pathname;
    const cache = options.cache || request.cache || 'default';
    requests.push({ key, cache });
    if (cache === 'default' && http.has(key)) return http.get(key).clone();
    if (edge.has(key)) return edge.get(key).clone();
    try {
      const response = assetResponse(pathname, releaseFile(release, pathname));
      http.set(key, response.clone());
      return response;
    } catch (_) {
      return new Response(null, { status: 404 });
    }
  }
  const snapshot = async (response) => ({
    body: await response.arrayBuffer(),
    status: response.status,
    headers: [...response.headers]
  });
  const readSnapshot = async (stored) => {
    const value = await stored;
    return value && new Response(value.body, { status: value.status, headers: value.headers });
  };
  const caches = {
    async keys() { return [...storage.keys()]; },
    async delete(name) { return storage.delete(name); },
    async open(name) {
      openedCaches.add(name);
      if (!storage.has(name)) storage.set(name, new Map());
      const entries = storage.get(name);
      return {
        async addAll(items) {
          const responses = await Promise.all(items.map(async (request) => {
            const response = await fetch(request);
            if (!response.ok) throw new TypeError(`Cache install failed for ${url(request)}`);
            return [url(request), await snapshot(response)];
          }));
          for (const [key, response] of responses) entries.set(key, response);
        },
        async put(request, response) {
          const pending = snapshot(response);
          entries.set(url(request), pending);
          await pending;
        },
        async match(request) { return readSnapshot(entries.get(url(request))); }
      };
    },
    async match(request) {
      for (const entries of storage.values()) {
        const response = entries.get(url(request));
        if (response) return readSnapshot(response);
      }
    }
  };
  async function update(revision) {
    release = revision;
    const worker = releaseFile(revision, '/service-worker.js').toString();
    if (worker === controller?.worker) return;
    const handlers = new Map();
    let waiting = false;
    const self = {
      location: { origin },
      addEventListener: (type, callback) => handlers.set(type, callback),
      skipWaiting: async () => { waiting = true; },
      clients: { claim: async () => { controller = { worker, handlers }; } }
    };
    class OriginRequest extends Request {
      constructor(input, options) { super(typeof input === 'string' ? url(input) : input, options); }
    }
    runInNewContext(worker, { self, caches, fetch, Request: OriginRequest, URL, crypto: webcrypto, Response }, { filename: 'service-worker.js' });
    const dispatch = async (type) => {
      let lifetime;
      handlers.get(type)({ waitUntil: (promise) => { lifetime = promise; } });
      await lifetime;
    };
    await dispatch('install');
    if (waiting) await dispatch('activate');
  }
  async function fetchThroughWorker(path, { method = 'GET', mode = 'same-origin' } = {}) {
    const request = { url: url(path), method, mode };
    let response;
    controller.handlers.get('fetch')({ request, respondWith: (promise) => { response = promise; } });
    return response;
  }
  async function read(path, mode = 'same-origin') {
    const result = await fetchThroughWorker(path, { mode });
    assert.ok(result?.ok, `Expected ${path} from the active worker`);
    return Buffer.from(await result.arrayBuffer());
  }
  return {
    caches, requests, update, read, fetchThroughWorker, openedCaches,
    goOffline() { offline = true; },
    clearHttpCache() { http.clear(); },
    prime(path, revision) { http.set(url(path), assetResponse(path, releaseFile(revision, path))); },
    edgeResponse(path, response) { edge.set(url(path), response); }
  };
}

function assetResponse(path, bytes) {
  const type = path.endsWith('.js') ? 'application/javascript' : path.endsWith('.css') ? 'text/css; charset=utf-8' : 'text/html';
  return new Response(bytes, { headers: { 'Content-Type': type } });
}

const predecessorGraphs = [
  ['v7', release7, release7],
  ['v11 with stale JS/CSS', release11, release7],
  ['v11 with current JS/CSS', release11, release11],
  ['v12 with its earlier fingerprinted URLs', release12, release7],
  ['the original v13 candidate', release13, release11],
  ['the v13 alias-safe candidate', release13Alias, release11]
];

for (const [name, revision, aliases] of predecessorGraphs) {
  test(`returning visitor from ${name} loads exact game assets offline and preserves play`, async () => {
    const browser = browserCache();
    for (const path of legacyPaths) browser.prime(path, aliases);
    await browser.update(revision);
    const oldMarkup = (await browser.read('/', 'navigate')).toString();
    const oldAssets = gameAssets(oldMarkup);
    for (const path of Object.values(oldAssets)) {
      assert.deepEqual(await browser.read(path), releaseFile(legacyPaths.includes(path) ? aliases : revision, path));
    }
    const oldScript = (await browser.read(oldAssets.script)).toString();
    const previous = { ...active, mode: 'blitz', timeLeft: 25, timerEndsAt: now + 25000 };
    const saved = {
      ...previous, board: [4, ...Array(15).fill(0)], moves: 2, mergedIndices: [],
      timeLeft: 15, timerEndsAt: now + 15000, previous
    };
    const bestKey = '2048cupcakes.best.v3.blitz';
    const data = new Map([[stateKey, JSON.stringify(saved)], [bestKey, '1024']]);
    const oldTab = mount({ markup: oldMarkup, script: oldScript, data: new Map(data) });
    await browser.caches.open('another-app');

    browser.requests.length = 0;
    await browser.update();
    browser.goOffline();
    const markup = (await browser.read('/', 'navigate')).toString();
    const { script, style } = gameAssets(markup);
    const newScript = await browser.read(script);
    assert.equal(hash(newScript), hash(releaseFile(release11, '/app.js')), 'offline JS digest');
    assert.equal(hash(await browser.read(style)), hash(releaseFile(release11, '/styles.css')), 'offline CSS digest');
    assert.equal(script, '/app.js');
    assert.equal(style, '/styles.css');
    const cache = await browser.caches.open(candidateCache);
    assert.deepEqual(await browser.read(currentAssets.script), newScript);
    assert.deepEqual(await browser.read(currentAssets.style), releaseFile(release11, style));
    assert.equal(await cache.match(script), undefined);
    assert.equal(await cache.match(style), undefined);
    assert.deepEqual(await browser.caches.keys(), ['another-app', candidateCache]);
    assert.ok(browser.requests.length > 0 && browser.requests.every((request) => request.cache === 'reload'));
    assert.deepEqual(gameAssets((await browser.read('/missing-offline', 'navigate')).toString()), { script, style });

    for (const path of shellPages) {
      const body = await browser.read(path, 'navigate');
      assert.deepEqual(body, releaseFile(release11, path), path);
      const assets = gameAssets(body.toString());
      assert.equal(assets.style, style, path);
      assert.equal(assets.script, ['/', '/index.html', '/unblocked/'].includes(path) ? script : undefined, path);
    }
    for (const path of legacyPaths) assert.deepEqual(await browser.read(path), releaseFile(release11, path));
    for (const path of Object.values(gameAssets(releaseFile(release12, '/').toString()))) {
      assert.deepEqual(await browser.read(path), releaseFile(release12, path));
    }
    assert.deepEqual(await browser.read('/assets/tiles/cupcakes/2-vanilla-pop.png'), releaseFile(release7, '/assets/tiles/cupcakes/2-vanilla-pop.png'));
    swipe(oldTab, 20, 90);
    assert.equal(oldTab.current().moves, 3, 'old tab still plays after activation');

    assert.equal(data.get(stateKey), JSON.stringify(saved));
    const game = mount({ markup, script: newScript.toString(), data });
    assert.match(game.byId('saveStatus').textContent, /saved board loaded/i);
    assert.equal(game.byId('moves').textContent, '2');
    assert.equal(game.byId('timer').textContent, '15');
    game.byId('undoMove').fire('click');
    assert.deepEqual(game.current().board, previous.board);
    assert.equal(game.current().timerEndsAt, saved.timerEndsAt);
    assert.equal(data.get(bestKey), '1024');
    game.advance(15000);
    assert.equal(game.byId('timer').textContent, '0');
    assert.match(game.status(), /time is up/i);
  });
}

test('a v12 tab refetches exact assets offline after an upgrade with all four alias edge URLs poisoned', async () => {
  const browser = browserCache();
  await browser.update(release12);
  const shell = (await browser.read('/', 'navigate')).toString();
  const { script, style } = gameAssets(shell);
  const oldScript = await browser.read(script);
  const oldStyle = await browser.read(style);
  assert.deepEqual(oldScript, releaseFile(release12, script));
  assert.deepEqual(oldStyle, releaseFile(release12, style));
  const oldTab = mount({ markup: shell, script: oldScript.toString(),
    saved: { ...active, mergedIndices: [] } });
  for (const path of [script, style, ...legacyPaths]) {
    browser.edgeResponse(path, new Response(releaseFile(release11, '/'), {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=31536000, immutable' }
    }));
  }
  browser.requests.length = 0;
  await browser.update();
  const fetched = browser.requests.map(({ key }) => new URL(key).pathname);
  assert.ok(fetched.includes(currentAssets.script) && fetched.includes(currentAssets.style));
  for (const path of [script, style, ...legacyPaths]) assert.ok(!fetched.includes(path), path);

  browser.goOffline();
  assert.deepEqual(await browser.read('/', 'navigate'), releaseFile(release11, '/'));
  for (const path of [script, style, ...legacyPaths]) {
    const response = await browser.fetchThroughWorker(path);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('Content-Type'), path.endsWith('.js') ? /javascript/ : /^text\/css/);
    assert.equal(response.headers.get('X-Content-Type-Options'), 'nosniff');
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), releaseFile(legacyPaths.includes(path) ? release11 : release12, path));
  }
  swipe(oldTab, 90, 20);
  assert.equal(oldTab.current().moves, 2);
});

test('the game alias mapping handles only exact same-origin GETs', async () => {
  const browser = browserCache();
  await browser.update();
  const { script, style } = gameAssets(releaseFile(release12, '/').toString());
  const cache = await browser.caches.open(candidateCache);
  browser.requests.length = 0;
  const paths = [script, style, ...legacyPaths];
  for (const path of paths) {
    const exact = await browser.fetchThroughWorker(path, { mode: 'navigate' });
    assert.equal(exact.status, 200);
    assert.equal(await browser.fetchThroughWorker(path, { method: 'POST' }), undefined);
    assert.equal(await browser.fetchThroughWorker('https://www.2048cupcakes.app' + path), undefined);
    assert.equal((await browser.fetchThroughWorker('/nested' + path)).status, 404);
    for (const query of ['?', '?mode=other']) {
      const queryPath = path + query;
      browser.edgeResponse(queryPath, new Response(releaseFile(release11, '/'), {
        headers: { 'Content-Type': 'text/html' }
      }));
      const response = await browser.fetchThroughWorker(queryPath);
      assert.equal(response.type, 'error');
      assert.equal(await cache.match(queryPath), undefined);
    }
  }
  assert.deepEqual(browser.requests.map(({ key }) => key), paths.flatMap((path) => [
    origin + '/nested' + path, origin + path + '?', origin + path + '?mode=other'
  ]));
});

test('a v12 request with an empty current cache rejects wrong source MIME and bytes', async () => {
  const browser = browserCache();
  await browser.update();
  await browser.caches.delete(candidateCache);
  browser.clearHttpCache();
  const prior = gameAssets(releaseFile(release12, '/').toString());
  const current = currentAssets;
  browser.requests.length = 0;
  for (const name of ['script', 'style']) {
    const path = current[name];
    const goodBytes = releaseFile(undefined, path);
    const wrongMime = new Response(goodBytes, { headers: { 'Content-Type': 'text/html' } });
    const wrongBytes = assetResponse(path, 'wrong content');
    for (const wrong of [wrongMime, wrongBytes]) {
      browser.edgeResponse(path, wrong);
      assert.equal((await browser.fetchThroughWorker(prior[name])).type, 'error');
      const cache = await browser.caches.open(candidateCache);
      assert.equal(await cache.match(path), undefined);
    }
    browser.edgeResponse(path, assetResponse(path, goodBytes));
    assert.deepEqual(await browser.read(prior[name]), goodBytes);
    assert.deepEqual(await browser.read(path), goodBytes);
  }
  assert.deepEqual(browser.requests.map(({ key }) => key), [
    origin + current.script, origin + current.script, origin + current.script,
    origin + current.style, origin + current.style, origin + current.style
  ]);
});

function swipe(game, startX, endX) {
  const board = game.byId('board');
  const pointer = { pointerId: 1, pointerType: 'touch', button: 0, clientY: 20 };
  board.fire('pointerdown', { ...pointer, clientX: startX });
  board.fire('pointerup', { ...pointer, clientX: endX });
}

for (const [name, revision, aliases] of predecessorGraphs) {
  for (const asset of ['script', 'style']) {
    for (const mistake of ['HTML fallback', 'wrong MIME only', 'wrong bytes only']) {
      test(`a v13 install rejects ${asset} ${mistake} and keeps ${name} working offline`, async () => {
        const browser = browserCache();
        for (const path of legacyPaths) browser.prime(path, aliases);
        await browser.update(revision);
        const cacheNames = await browser.caches.keys();
        const oldShell = await browser.read('/', 'navigate');
        const oldAssets = gameAssets(oldShell.toString());
        const target = currentAssets[asset];
        const body = mistake === 'wrong MIME only' ? releaseFile(undefined, target) : releaseFile(release11, '/');
        const response = mistake === 'wrong bytes only' ? assetResponse(target, body) : new Response(body, {
          headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=31536000, immutable' }
        });
        browser.edgeResponse(target, response);
        await assert.rejects(browser.update(), { message: `Invalid precache asset: ${target}` });
        assert.equal(browser.openedCaches.has(candidateCache), false);
        assert.deepEqual(await browser.caches.keys(), cacheNames);
        browser.goOffline();
        assert.deepEqual(await browser.read('/', 'navigate'), oldShell);
        for (const path of Object.values(oldAssets)) assert.deepEqual(await browser.read(path), releaseFile(legacyPaths.includes(path) ? aliases : revision, path));
        const tab = mount({ markup: oldShell.toString(), script: (await browser.read(oldAssets.script)).toString(),
          saved: { ...active, mergedIndices: [] } });
        swipe(tab, 90, 20);
        assert.equal(tab.current().moves, 2);
      });
    }
  }
}

test('a v13 runtime cache miss never serves or stores an invalid game asset', async () => {
  const browser = browserCache();
  await browser.update(release11);
  await browser.update();
  const { script, style } = currentAssets;
  for (const path of [script, style]) {
    const next = path + '?missing-from-cache';
    browser.edgeResponse(next, new Response('<!doctype html><title>Fallback</title>', { headers: { 'Content-Type': 'text/html' } }));
    await assert.rejects(browser.read(next), /from the active worker/);
    const cache = await browser.caches.open(candidateCache);
    assert.equal(await cache.match(next), undefined);
    assert.deepEqual(await browser.read(path), releaseFile(undefined, path));
  }
});

test('archived v7 HTML initializes with the currently published unversioned script', () => {
  const game = mount({ markup: releaseFile(release7, '/').toString(), script: releaseFile(release11, '/app.js').toString(),
    saved: { ...active, mergedIndices: [] } });
  assert.equal(game.byId('board').fire('keydown', { key: 'ArrowLeft' }).defaultPrevented, true);
  assert.deepEqual(game.current().board.filter(Boolean).sort(), [2, 2, 2]);
});

test('v7 remains playable through an online entry navigation after a rejected update, then a real disconnect', async () => {
  const browser = browserCache();
  await browser.update(release7);
  const corrupt = '/assets/cupcakes-v13/app.66723807418a.js';
  browser.edgeResponse(corrupt, new Response(releaseFile(release11, '/'), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=31536000, immutable' }
  }));
  await assert.rejects(browser.update(), { message: `Invalid precache asset: ${corrupt}` });
  assert.deepEqual(await browser.caches.keys(), ['2048cupcakes-static-v7']);
  const priorCache = await browser.caches.open('2048cupcakes-static-v7');
  assert.equal(hash(Buffer.from(await (await priorCache.match('/')).arrayBuffer())), hash(releaseFile(release7, '/')));
  browser.clearHttpCache();
  const online = await browser.read('/', 'navigate');
  assert.deepEqual(online, releaseFile(undefined, '/'));
  assert.equal(hash(Buffer.from(await (await priorCache.match('/')).arrayBuffer())), hash(online));
  browser.goOffline();
  const offline = await browser.read('/', 'navigate');
  assert.deepEqual(offline, online);
  const { script, style } = gameAssets(offline.toString());
  const [scriptBytes, styleBytes] = await Promise.all([browser.read(script), browser.read(style)]);
  assert.equal(script, '/app.js', 'older clients need the already-cached script key after a network navigation');
  assert.equal(style, '/styles.css', 'older clients need the already-cached stylesheet key');
  assert.deepEqual(scriptBytes, releaseFile(release7, script));
  assert.deepEqual(styleBytes, releaseFile(release7, style));
  const old = mount({ markup: offline.toString(), script: scriptBytes.toString(),
    saved: { ...active, mergedIndices: [] } });
  swipe(old, 90, 20);
  assert.equal(old.current().moves, 2);
});


test('public entry and game remain coherent before worker control or with service workers disabled', () => {
  for (const path of ['/', '/unblocked/']) {
    const html = releaseFile(undefined, path);
    assert.deepEqual(html, releaseFile(release11, path));
    const assets = gameAssets(html.toString());
    assert.deepEqual(assets, { script: '/app.js', style: '/styles.css' });
    const script = releaseFile(undefined, assets.script);
    assert.deepEqual(script, releaseFile(release11, assets.script));
    assert.deepEqual(releaseFile(undefined, assets.style), releaseFile(release11, assets.style));
    const game = mount({ markup: html.toString(), script: script.toString(),
      saved: { ...active, mergedIndices: [] } });
    assert.match(game.byId('saveStatus').textContent, /saved board loaded/i);
    swipe(game, 90, 20);
    assert.equal(game.current().moves, 2);
  }
});
