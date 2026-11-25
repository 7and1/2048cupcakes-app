'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const root = join(__dirname, '..');
const app = readFileSync(join(root, 'app.js'), 'utf8');
const stateKey = '2048cupcakes.active.v3';
const now = Date.UTC(2026, 10, 24, 18);
const active = {
  version: 4, mode: 'classic', theme: 'cupcakes', dailyDate: '2026-11-24',
  board: [0, 2, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  moves: 1, score: 0, totalMerges: 0, rngState: 9, shuffleLeft: 1,
  questId: 'reach-128', previous: null
};

// Run the shipped handlers with in-memory events, focus, storage, and time.
function mount({ route = 'index.html', saved, rejectWrite = false, rejectDialog = false, confirm = false } = {}) {
  const markup = readFileSync(join(root, route), 'utf8');
  const elements = new Map();
  const modes = [];
  const frames = new Map();
  const intervals = new Map();
  const data = new Map(saved ? [[stateKey, JSON.stringify(saved)]] : []);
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
  runInNewContext(app, { window, document, navigator: {}, Date: Clock }, { filename: 'app.js' });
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
