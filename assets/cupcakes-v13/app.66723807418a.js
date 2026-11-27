(() => {
  'use strict';

  const GRID = 4;
  const CELLS = GRID * GRID;
  const VERSION = 4;
  const SITE_ORIGIN = 'https://2048cupcakes.app';
  const STORAGE = {
    state: '2048cupcakes.active.v3',
    achievements: '2048cupcakes.achievements.v3',
    sound: '2048cupcakes.sound.v3',
    theme: '2048cupcakes.theme.v3',
    bestPrefix: '2048cupcakes.best.v3.'
  };

  const VALUES = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048];
  const DIRECTIONS = ['up', 'right', 'down', 'left'];
  const DIRECTION_LABELS = {
    up: '↑ up',
    right: '→ right',
    down: '↓ down',
    left: '← left'
  };

  const THEMES = {
    cupcakes: {
      name: 'Cupcakes',
      unit: 'cupcake',
      tiles: {
        2: { emoji: '🧁', label: 'Vanilla Pop', image: '/assets/tiles/cupcakes/2-vanilla-pop.png' },
        4: { emoji: '🍓', label: 'Berry Swirl', image: '/assets/tiles/cupcakes/4-berry-swirl.png' },
        8: { emoji: '🍫', label: 'Mocha Cloud', image: '/assets/tiles/cupcakes/8-mocha-cloud.png' },
        16: { emoji: '🍋', label: 'Lemon Spark', image: '/assets/tiles/cupcakes/16-lemon-spark.png' },
        32: { emoji: '🫐', label: 'Blueberry Bloom', image: '/assets/tiles/cupcakes/32-blueberry-bloom.png' },
        64: { emoji: '🍵', label: 'Matcha Dream', image: '/assets/tiles/cupcakes/64-matcha-dream.png' },
        128: { emoji: '🍮', label: 'Caramel Crown', image: '/assets/tiles/cupcakes/128-caramel-crown.png' },
        256: { emoji: '🍒', label: 'Cherry Velvet', image: '/assets/tiles/cupcakes/256-cherry-velvet.png' },
        512: { emoji: '🥥', label: 'Coconut Snow', image: '/assets/tiles/cupcakes/512-coconut-snow.png' },
        1024: { emoji: '🌈', label: 'Rainbow Frost', image: '/assets/tiles/cupcakes/1024-rainbow-frost.png' },
        2048: { emoji: '👑', label: 'Ultimate Cupcake', image: '/assets/tiles/cupcakes/2048-ultimate-cupcake.png' }
      }
    },
    donuts: {
      name: 'Donuts',
      unit: 'donut',
      tiles: {
        2: ['🍩', 'Sugar Ring'],
        4: ['🍓', 'Pink Glaze'],
        8: ['🍫', 'Choco Dip'],
        16: ['🍯', 'Honey Twist'],
        32: ['🍋', 'Lemon Zest'],
        64: ['🍵', 'Matcha Loop'],
        128: ['🥜', 'Nut Crunch'],
        256: ['🍒', 'Cherry Hole'],
        512: ['🥥', 'Coconut Halo'],
        1024: ['🌈', 'Rainbow Ring'],
        2048: ['👑', 'Royal Donut']
      }
    },
    pizza: {
      name: 'Pizza',
      unit: 'slice',
      tiles: {
        2: ['🍕', 'Cheese Slice'],
        4: ['🍅', 'Tomato Melt'],
        8: ['🧀', 'Double Cheese'],
        16: ['🌶️', 'Pepper Pop'],
        32: ['🍄', 'Mushroom Moon'],
        64: ['🫒', 'Olive Orbit'],
        128: ['🧅', 'Onion Crown'],
        256: ['🥬', 'Basil Burst'],
        512: ['🔥', 'Fire Oven'],
        1024: ['⭐', 'Star Crust'],
        2048: ['👑', 'Ultimate Pizza']
      }
    },
    candy: {
      name: 'Candy',
      unit: 'candy',
      tiles: {
        2: ['🍬', 'Mint Dot'],
        4: ['🍭', 'Lolly Pop'],
        8: ['🍫', 'Cocoa Bite'],
        16: ['🍪', 'Cookie Crunch'],
        32: ['🍯', 'Honey Drop'],
        64: ['🍇', 'Grape Gem'],
        128: ['🍒', 'Cherry Chew'],
        256: ['🥨', 'Pretzel Twist'],
        512: ['🍧', 'Snow Cone'],
        1024: ['🌈', 'Rainbow Candy'],
        2048: ['👑', 'Ultimate Candy']
      }
    }
  };

  const QUESTS = [
    {
      id: 'reach-128',
      title: 'Reach a 128 tile',
      progress: (s) => Math.min(maxTile(s.board) / 128, 1),
      text: (s) => `${maxTile(s.board)} / 128 tile`
    },
    {
      id: 'reach-512',
      title: 'Bake a 512 tile',
      progress: (s) => Math.min(maxTile(s.board) / 512, 1),
      text: (s) => `${maxTile(s.board)} / 512 tile`
    },
    {
      id: 'score-2500',
      title: 'Score 2,500 points',
      progress: (s) => Math.min(s.score / 2500, 1),
      text: (s) => `${formatNumber(s.score)} / 2,500 points`
    },
    {
      id: 'make-35-merges',
      title: 'Make 35 merges',
      progress: (s) => Math.min(s.totalMerges / 35, 1),
      text: (s) => `${s.totalMerges} / 35 merges`
    },
    {
      id: 'survive-60-moves',
      title: 'Survive 60 moves',
      progress: (s) => Math.min(s.moves / 60, 1),
      text: (s) => `${s.moves} / 60 moves`
    }
  ];

  const ACHIEVEMENTS = [
    { id: 'first-merge', icon: '✨', title: 'First Frosting', desc: 'Make your first merge.', check: (s) => s.totalMerges >= 1 },
    { id: 'tile-128', icon: '🧁', title: 'Flavor Stack', desc: 'Reach any 128 tile.', check: (s) => maxTile(s.board) >= 128 },
    { id: 'tile-512', icon: '🌈', title: 'Rainbow Run', desc: 'Reach any 512 tile.', check: (s) => maxTile(s.board) >= 512 },
    { id: 'tile-2048', icon: '👑', title: 'Ultimate Baker', desc: 'Reach the 2048 tile.', check: (s) => maxTile(s.board) >= 2048 },
    { id: 'combo-3', icon: '🔥', title: 'Triple Combo', desc: 'Merge three or more pairs in one move.', check: (s) => s.lastMergeCount >= 3 },
    { id: 'score-5000', icon: '🏆', title: 'Sugar Rush', desc: 'Score 5,000 points in one run.', check: (s) => s.score >= 5000 },
    { id: 'daily-player', icon: '📅', title: 'Daily Taster', desc: 'Start a Daily Challenge.', check: (s) => s.mode === 'daily' && s.moves >= 1 },
    { id: 'blitz-1200', icon: '⏱️', title: 'Blitz Baker', desc: 'Score 1,200 points in Blitz Mode.', check: (s) => s.mode === 'blitz' && s.score >= 1200 }
  ];

  const $ = (selector) => document.querySelector(selector);
  const dom = {
    board: $('#board'),
    score: $('#score'),
    bestScore: $('#bestScore'),
    moves: $('#moves'),
    timer: $('#timer'),
    timerStat: $('#timerStat'),
    modeLabel: $('#modeLabel'),
    comboLabel: $('#comboLabel'),
    dailySeedLabel: $('#dailySeedLabel'),
    modeButtons: [...document.querySelectorAll('.mode-button')],
    themeSelect: $('#themeSelect'),
    newGame: $('#newGame'),
    restartDialog: $('#restartDialog'),
    restartDescription: $('#restartDescription'),
    undoMove: $('#undoMove'),
    shuffleBoard: $('#shuffleBoard'),
    hintMove: $('#hintMove'),
    shareScore: $('#shareScore'),
    soundToggle: $('#soundToggle'),
    tileLadder: $('#tileLadder'),
    achievements: $('#achievements'),
    questTitle: $('#questTitle'),
    questProgressBar: $('#questProgressBar'),
    questProgressText: $('#questProgressText'),
    resultOverlay: $('#resultOverlay'),
    overlayKicker: $('#overlayKicker'),
    overlayTitle: $('#overlayTitle'),
    overlayText: $('#overlayText'),
    overlayNew: $('#overlayNew'),
    overlayContinue: $('#overlayContinue'),
    overlayUndo: $('#overlayUndo'),
    toastStack: $('#toastStack'),
    installButton: $('#installButton'),
    gameStatus: $('#gameStatus'),
    saveStatus: $('#saveStatus')
  };

  if (!dom.board) return;

  let state;
  let restoredRun = false;
  let timerId = null;
  let audioContext = null;
  let deferredInstallPrompt = null;
  let soundOn = getStorageItem(STORAGE.sound) === 'on';
  let unlockedAchievements = readAchievementSet();
  let lastMoveDirection = null;
  let lastShuffleMotion = false;
  let announceFrame = null;
  let pendingQuestMessage = '';

  function getStorageItem(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function setStorageItem(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (_) {
      return false;
    }
  }

  function todayKeyUtc() {
    const d = new Date();
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function hash32(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) || 1;
  }

  function randomFromState() {
    state.rngState = (state.rngState + 0x6D2B79F5) >>> 0;
    let t = state.rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function formatNumber(n) {
    return new Intl.NumberFormat('en-US').format(n || 0);
  }

  function maxTile(board) {
    return Math.max(0, ...board);
  }

  function emptyCount(board) {
    return board.filter((v) => v === 0).length;
  }

  function arraysEqual(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  function readAchievementSet() {
    try {
      const parsed = JSON.parse(getStorageItem(STORAGE.achievements) || '[]');
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveAchievementSet() {
    setStorageItem(STORAGE.achievements, JSON.stringify([...unlockedAchievements]));
  }

  function bestKey(mode) {
    return `${STORAGE.bestPrefix}${mode}`;
  }

  function getBest(mode) {
    return Number(getStorageItem(bestKey(mode)) || 0);
  }

  function setBest(mode, value) {
    setStorageItem(bestKey(mode), String(value));
  }

  function timeRemainingFromEndsAt(timerEndsAt, fallbackSeconds = 0) {
    if (typeof timerEndsAt !== 'number') return Math.max(0, fallbackSeconds);
    return Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000));
  }

  function normalizeSnapshot(snap, mode) {
    if (!snap || !Array.isArray(snap.board) || snap.board.length !== CELLS) return null;
    const normalized = {
      board: [...snap.board],
      score: Number(snap.score) || 0,
      moves: Number(snap.moves) || 0,
      totalMerges: Number(snap.totalMerges) || 0,
      lastMergeCount: Number(snap.lastMergeCount) || 0,
      combo: Number(snap.combo) || 0,
      rngState: Number(snap.rngState) || 1,
      shuffleLeft: Number.isFinite(snap.shuffleLeft) ? snap.shuffleLeft : 1,
      won: Boolean(snap.won),
      over: Boolean(snap.over),
      continued: Boolean(snap.continued),
      timeLeft: snap.timeLeft,
      timerEndsAt: snap.timerEndsAt
    };

    if (mode === 'blitz') {
      const fallbackTime = Number.isFinite(normalized.timeLeft) ? normalized.timeLeft : 0;
      if (!normalized.over && typeof normalized.timerEndsAt !== 'number') {
        normalized.timerEndsAt = Date.now() + Math.max(0, fallbackTime) * 1000;
      }
      normalized.timeLeft = normalized.over
        ? Math.max(0, fallbackTime)
        : timeRemainingFromEndsAt(normalized.timerEndsAt, fallbackTime);
      if (!normalized.over && normalized.timeLeft <= 0) {
        normalized.timeLeft = 0;
        normalized.over = true;
        normalized.continued = false;
      }
    } else {
      normalized.timeLeft = null;
      normalized.timerEndsAt = null;
    }

    return normalized;
  }

  function announce(message, questMessage) {
    if (!dom.gameStatus) return;
    if (questMessage) pendingQuestMessage = questMessage;
    dom.gameStatus.textContent = '';
    if (announceFrame) window.cancelAnimationFrame(announceFrame);
    announceFrame = window.requestAnimationFrame(() => {
      dom.gameStatus.textContent = pendingQuestMessage ? `${message} ${pendingQuestMessage}` : message;
      pendingQuestMessage = '';
      announceFrame = null;
    });
  }

  function createState(mode = 'classic', theme = 'cupcakes') {
    const dailyDate = todayKeyUtc();
    const seedBase = mode === 'daily'
      ? `daily:${dailyDate}:2048cupcakes.app`
      : `${mode}:${Date.now()}:${Math.random()}:2048cupcakes.app`;

    const next = {
      version: VERSION,
      mode,
      theme,
      board: new Array(CELLS).fill(0),
      score: 0,
      moves: 0,
      totalMerges: 0,
      lastMergeCount: 0,
      combo: 0,
      best: getBest(mode),
      rngState: hash32(seedBase),
      previous: null,
      newIndex: null,
      mergedIndices: [],
      shuffleLeft: 1,
      won: false,
      over: false,
      continued: false,
      timeLeft: mode === 'blitz' ? 90 : null,
      timerEndsAt: mode === 'blitz' ? Date.now() + 90000 : null,
      dailyDate,
      questId: getQuestForDate(dailyDate).id
    };

    state = next;
    spawnTile();
    spawnTile();
    state.previous = null;
    state.newIndex = null;
    persistState();
    return state;
  }

  function snapshot() {
    return {
      board: [...state.board],
      score: state.score,
      moves: state.moves,
      totalMerges: state.totalMerges,
      lastMergeCount: state.lastMergeCount,
      combo: state.combo,
      rngState: state.rngState,
      shuffleLeft: state.shuffleLeft,
      won: state.won,
      over: state.over,
      continued: state.continued,
      timeLeft: state.timeLeft,
      timerEndsAt: state.timerEndsAt
    };
  }

  function restoreSnapshot(snap) {
    const normalized = normalizeSnapshot(snap, state.mode);
    if (!normalized) return;
    state.board = [...normalized.board];
    state.score = normalized.score;
    state.moves = normalized.moves;
    state.totalMerges = normalized.totalMerges;
    state.lastMergeCount = normalized.lastMergeCount;
    state.combo = normalized.combo;
    state.rngState = normalized.rngState;
    state.shuffleLeft = normalized.shuffleLeft;
    state.won = normalized.won;
    state.over = normalized.over;
    state.continued = normalized.continued;
    state.timeLeft = normalized.timeLeft;
    state.timerEndsAt = normalized.timerEndsAt;
    state.previous = null;
    state.newIndex = null;
    state.mergedIndices = [];
  }

  function persistState() {
    renderSaveStatus(setStorageItem(STORAGE.state, JSON.stringify(state)));
  }

  function renderSaveStatus(saveSucceeded) {
    if (!dom.saveStatus) return;
    const source = restoredRun ? 'Saved board loaded from this browser.' : 'Fresh board.';
    const message = saveSucceeded ? source : `${source} This browser could not save your latest progress.`;
    if (dom.saveStatus.textContent !== message) dom.saveStatus.textContent = message;
  }

  function loadState() {
    try {
      const parsed = JSON.parse(getStorageItem(STORAGE.state) || 'null');
      if (!parsed || !Array.isArray(parsed.board) || parsed.board.length !== CELLS) return null;
      if (![3, 4].includes(parsed.version)) return null;
      if (parsed.mode === 'daily' && parsed.dailyDate !== todayKeyUtc()) return null;
      if (!THEMES[parsed.theme]) parsed.theme = 'cupcakes';
      if (!['classic', 'daily', 'blitz'].includes(parsed.mode)) parsed.mode = 'classic';
      parsed.version = VERSION;
      parsed.best = getBest(parsed.mode);
      parsed.mergedIndices = Array.isArray(parsed.mergedIndices) ? parsed.mergedIndices : [];
      parsed.previous = normalizeSnapshot(parsed.previous, parsed.mode);
      if (parsed.mode === 'blitz') {
        const fallbackTime = Number.isFinite(parsed.timeLeft) ? parsed.timeLeft : 90;
        if (typeof parsed.timerEndsAt !== 'number' && !parsed.over) {
          parsed.timerEndsAt = Date.now() + Math.max(0, fallbackTime) * 1000;
        }
        parsed.timeLeft = parsed.over
          ? Math.max(0, fallbackTime)
          : timeRemainingFromEndsAt(parsed.timerEndsAt, fallbackTime);
        if (!parsed.over && parsed.timeLeft <= 0) {
          parsed.timeLeft = 0;
          parsed.over = true;
          parsed.continued = false;
        }
      } else {
        parsed.timeLeft = null;
        parsed.timerEndsAt = null;
      }
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function syncBlitzClock(notify = false) {
    if (state.mode !== 'blitz') {
      state.timeLeft = null;
      state.timerEndsAt = null;
      return false;
    }

    if (!state.over && typeof state.timerEndsAt !== 'number') {
      state.timerEndsAt = Date.now() + Math.max(0, state.timeLeft ?? 90) * 1000;
    }

    const remaining = state.over
      ? Math.max(0, state.timeLeft ?? 0)
      : timeRemainingFromEndsAt(state.timerEndsAt, state.timeLeft ?? 90);

    state.timeLeft = remaining;

    if (!state.over && remaining <= 0) {
      state.timeLeft = 0;
      state.over = true;
      state.continued = false;
      if (notify) {
        playSound('gameover');
        toast('Time is up!');
        announce('Blitz time is up.');
      }
      return true;
    }

    return false;
  }

  function finishExpiredBlitz() {
    if (!syncBlitzClock(true)) return false;
    window.clearInterval(timerId);
    timerId = null;
    persistState();
    render();
    return true;
  }

  function spawnTile() {
    const empties = [];
    state.board.forEach((v, i) => { if (v === 0) empties.push(i); });
    if (!empties.length) return null;
    const index = empties[Math.floor(randomFromState() * empties.length)];
    state.board[index] = randomFromState() < 0.9 ? 2 : 4;
    state.newIndex = index;
    return index;
  }

  function getLineIndices(direction, line) {
    if (direction === 'left') return [0, 1, 2, 3].map((c) => line * GRID + c);
    if (direction === 'right') return [3, 2, 1, 0].map((c) => line * GRID + c);
    if (direction === 'up') return [0, 1, 2, 3].map((r) => r * GRID + line);
    return [3, 2, 1, 0].map((r) => r * GRID + line);
  }

  function processLine(line) {
    const compact = line.filter((v) => v !== 0);
    const out = [];
    const mergePositions = [];
    let gained = 0;
    let merges = 0;

    for (let i = 0; i < compact.length; i++) {
      if (compact[i] === compact[i + 1]) {
        const merged = compact[i] * 2;
        mergePositions.push(out.length);
        out.push(merged);
        gained += merged;
        merges += 1;
        i += 1;
      } else {
        out.push(compact[i]);
      }
    }

    while (out.length < GRID) out.push(0);
    return { line: out, gained, merges, mergePositions };
  }

  function simulateMove(board, direction) {
    const newBoard = new Array(CELLS).fill(0);
    let gained = 0;
    let merges = 0;
    const mergeIndices = [];

    for (let lineNo = 0; lineNo < GRID; lineNo++) {
      const indices = getLineIndices(direction, lineNo);
      const line = indices.map((i) => board[i]);
      const processed = processLine(line);
      gained += processed.gained;
      merges += processed.merges;
      processed.mergePositions.forEach((pos) => mergeIndices.push(indices[pos]));
      processed.line.forEach((value, pos) => {
        newBoard[indices[pos]] = value;
      });
    }

    return {
      board: newBoard,
      moved: !arraysEqual(board, newBoard),
      gained,
      merges,
      mergeIndices
    };
  }

  function possibleMergeCount(board) {
    let count = 0;
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const value = board[r * GRID + c];
        if (!value) continue;
        if (c < GRID - 1 && board[r * GRID + c + 1] === value) count++;
        if (r < GRID - 1 && board[(r + 1) * GRID + c] === value) count++;
      }
    }
    return count;
  }

  function maxInCorner(board) {
    const max = maxTile(board);
    return [0, 3, 12, 15].some((i) => board[i] === max);
  }

  function monotonicityScore(board) {
    let score = 0;
    for (let r = 0; r < GRID; r++) {
      const row = board.slice(r * GRID, r * GRID + GRID);
      const inc = row.every((v, i, arr) => i === 0 || arr[i - 1] <= v);
      const dec = row.every((v, i, arr) => i === 0 || arr[i - 1] >= v);
      if (inc || dec) score += 40;
    }
    for (let c = 0; c < GRID; c++) {
      const col = [0, 1, 2, 3].map((r) => board[r * GRID + c]);
      const inc = col.every((v, i, arr) => i === 0 || arr[i - 1] <= v);
      const dec = col.every((v, i, arr) => i === 0 || arr[i - 1] >= v);
      if (inc || dec) score += 40;
    }
    return score;
  }

  function evaluateBoard(board) {
    return emptyCount(board) * 380 +
      possibleMergeCount(board) * 180 +
      (maxInCorner(board) ? 280 : 0) +
      monotonicityScore(board) +
      Math.log2(Math.max(2, maxTile(board))) * 12;
  }

  function hasMoves(board = state.board) {
    return DIRECTIONS.some((dir) => simulateMove(board, dir).moved);
  }

  function performMove(direction) {
    if (finishExpiredBlitz()) return;
    if (state.over) {
      toast('This board is over. Start a new game or undo the last move.');
      announce('This board is over. Start a new game or undo the last move.');
      return;
    }
    if (waitingOnWin()) return;

    const result = simulateMove(state.board, direction);
    if (!result.moved) {
      playSound('bump');
      announce(`${DIRECTION_LABELS[direction]} is blocked.`);
      return;
    }

    state.previous = snapshot();
    lastMoveDirection = direction;
    state.board = result.board;
    state.score += result.gained;
    state.moves += 1;
    state.totalMerges += result.merges;
    state.lastMergeCount = result.merges;
    state.combo = result.merges;
    state.mergedIndices = result.mergeIndices;
    spawnTile();

    if (state.score > state.best) {
      state.best = state.score;
      setBest(state.mode, state.best);
    }

    if (result.merges > 0) playSound(result.merges >= 3 ? 'combo' : 'merge');
    else playSound('move');

    unlockAchievements();
    const questMessage = maybeCelebrateQuest();

    const highest = maxTile(state.board);
    let message = `${DIRECTION_LABELS[direction]}. Score ${formatNumber(state.score)}. ${emptyCount(state.board)} empty cells left.`;
    if (highest >= 2048 && !state.won) {
      state.won = true;
      state.continued = false;
      playSound('win');
      confetti();
      message = 'You reached the 2048 tile. Choose Keep playing to resume or start a new game.';
    }

    if (!hasMoves(state.board)) {
      state.over = true;
      playSound('gameover');
      message = `Game over. Final score ${formatNumber(state.score)} with a highest tile of ${highest}.`;
    }

    announce(message, questMessage);
    persistState();
    render();
  }

  function undo() {
    if (!state.previous) {
      toast('No move to undo yet.');
      announce('No move to undo yet.');
      return;
    }
    // The board snapshot can be older than the current Blitz clock.
    const previous = state.mode === 'blitz'
      ? { ...state.previous, timeLeft: state.timeLeft, timerEndsAt: state.timerEndsAt }
      : state.previous;
    restoreSnapshot(previous);
    playSound('move');
    const message = `Last move undone.${blitzTimeIsUp() ? ' Blitz time is up.' : ''}`;
    toast(message);
    announce(`${message} Score ${formatNumber(state.score)}.`);
    persistState();
    render();
    resetTimer();
    if (dom.resultOverlay.hidden) dom.board.focus({ preventScroll: true });
    else focusResult();
  }

  function shuffleBoard() {
    if (finishExpiredBlitz() || state.over || waitingOnWin()) return;
    if (state.shuffleLeft <= 0) {
      toast('Frosting shuffle is already used for this run.');
      announce('Frosting shuffle is already used for this run.');
      return;
    }

    const filled = state.board.filter(Boolean);
    if (filled.length < 2) {
      toast('You need at least two tiles before shuffling.');
      announce('You need at least two tiles before shuffling.');
      return;
    }

    state.previous = snapshot();
    const shuffled = new Array(CELLS).fill(0);
    const positions = [...Array(CELLS).keys()];
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(randomFromState() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }

    filled.forEach((value, i) => {
      shuffled[positions[i]] = value;
    });

    state.board = shuffled;
    lastShuffleMotion = true;
    state.shuffleLeft -= 1;
    state.moves += 1;
    state.combo = 0;
    state.lastMergeCount = 0;
    state.mergedIndices = [];
    state.newIndex = null;
    playSound('combo');
    toast('Frosting shuffle mixed the board. Use it wisely.');
    announce(`Board shuffled. ${emptyCount(state.board)} empty cells left.`);
    persistState();
    render();
  }

  function showHint() {
    if (finishExpiredBlitz()) return;
    if (state.over) {
      toast('No hint available after game over.');
      announce('No hint is available after game over.');
      return;
    }

    const ranked = DIRECTIONS
      .map((direction) => ({ direction, result: simulateMove(state.board, direction) }))
      .filter((entry) => entry.result.moved)
      .map((entry) => ({
        ...entry,
        score: evaluateBoard(entry.result.board) + entry.result.gained * 0.65 + entry.result.merges * 120
      }))
      .sort((a, b) => b.score - a.score);

    if (!ranked.length) {
      toast('No legal moves left.');
      announce('No legal moves are left.');
      return;
    }

    const best = ranked[0];
    const empty = emptyCount(best.result.board);
    const mergeText = best.result.merges === 1 ? '1 merge' : `${best.result.merges} merges`;
    const resume = waitingOnWin() ? 'Choose Keep playing to resume. ' : '';
    const message = `${resume}Hint: try ${DIRECTION_LABELS[best.direction]}. It leaves ${empty} empty cells and creates ${mergeText}.`;
    toast(message);
    announce(message);
  }

  function startNewGame(mode = state?.mode || 'classic') {
    const theme = state?.theme || getStorageItem(STORAGE.theme) || 'cupcakes';
    restoredRun = false;
    createState(mode, THEMES[theme] ? theme : 'cupcakes');
    const message = mode === 'daily'
      ? `Daily Challenge loaded for ${state.dailyDate} UTC.`
      : `${modeLabel(mode)} started.`;
    toast(message);
    announce(message);
    render();
    resetTimer();
    dom.board.focus();
  }

  function modeLabel(mode) {
    if (mode === 'daily') return 'Daily Challenge';
    if (mode === 'blitz') return 'Blitz 90s';
    return 'Classic run';
  }

  function normalizeTileData(tile, value, theme) {
    if (Array.isArray(tile)) {
      const [emoji, label, image = null] = tile;
      return { emoji, label, image };
    }
    if (tile && typeof tile === 'object') {
      return {
        emoji: tile.emoji || '✨',
        label: tile.label || `${theme.name} ${value}`,
        image: tile.image || null
      };
    }
    return { emoji: '✨', label: `${theme.name} ${value}` };
  }

  function getThemeTile(value) {
    const theme = THEMES[state.theme] || THEMES.cupcakes;
    return normalizeTileData(theme.tiles[value], value, theme);
  }

  function render() {
    dom.score.textContent = formatNumber(state.score);
    dom.bestScore.textContent = formatNumber(state.best);
    dom.moves.textContent = formatNumber(state.moves);
    dom.comboLabel.textContent = state.combo > 0 ? `Combo x${state.combo}` : 'Combo x0';
    dom.modeLabel.textContent = modeLabel(state.mode);
    dom.dailySeedLabel.textContent = state.mode === 'daily' ? `Seed ${state.dailyDate} UTC` : '';
    dom.timerStat.hidden = state.mode !== 'blitz';
    if (state.mode === 'blitz') dom.timer.textContent = String(state.timeLeft ?? 90);

    dom.modeButtons.forEach((btn) => {
      const active = btn.dataset.mode === state.mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    dom.themeSelect.value = state.theme;
    dom.undoMove.disabled = !state.previous;
    dom.shuffleBoard.disabled = state.shuffleLeft <= 0 || state.over || waitingOnWin();
    dom.shuffleBoard.textContent = state.shuffleLeft > 0 ? 'Frosting shuffle' : 'Shuffle used';
    dom.soundToggle.textContent = soundOn ? 'Sound on' : 'Sound off';
    dom.soundToggle.setAttribute('aria-pressed', String(soundOn));

    renderBoard();
    renderQuest();
    renderTileLadder();
    renderAchievements();
    renderOverlay();
  }

  function renderBoard() {
    const highest = maxTile(state.board);
    const rows = Array.from({ length: GRID }, (_, index) => {
      const row = document.createElement('div');
      row.className = 'board-row';
      row.setAttribute('role', 'row');
      row.setAttribute('aria-rowindex', String(index + 1));
      return row;
    });

    state.board.forEach((value, index) => {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.setAttribute('role', 'gridcell');
      tile.setAttribute('aria-colindex', String(index % GRID + 1));

      if (value === 0) {
        tile.classList.add('tile-empty');
        tile.setAttribute('aria-label', 'Empty cell');
      } else {
        const classValue = value > 2048 ? 'super' : value;
        const tileData = getThemeTile(value);
        tile.classList.add(`tile-value-${classValue}`);
        const isNew = state.newIndex === index;
        const isMerged = state.mergedIndices.includes(index);
        if (isNew) tile.classList.add('tile-new');
        if (isMerged) tile.classList.add('tile-merged');
        if (!isNew && !isMerged && lastMoveDirection) tile.classList.add(`tile-move-${lastMoveDirection}`);
        if (lastShuffleMotion) tile.classList.add('tile-shuffle');
        tile.setAttribute('aria-label', `${tileData.label}, value ${value}`);
        tile.appendChild(createTileInner(tileData, value));
        if (value === highest && highest >= 128) tile.title = 'Current highest tile';
      }

      rows[Math.floor(index / GRID)].appendChild(tile);
    });
    dom.board.replaceChildren(...rows);
    lastMoveDirection = null;
    lastShuffleMotion = false;
  }

  function createTileInner(tileData, value) {
    const inner = document.createElement('div');
    const label = document.createElement('span');
    const tileValue = document.createElement('span');

    inner.className = 'tile-inner';
    if (tileData.image) {
      const image = document.createElement('img');
      image.className = 'tile-image';
      image.src = tileData.image;
      image.alt = '';
      image.width = 512;
      image.height = 512;
      image.decoding = 'async';
      image.draggable = false;
      image.setAttribute('aria-hidden', 'true');
      inner.appendChild(image);
    } else {
      const emoji = document.createElement('span');
      emoji.className = 'tile-emoji';
      emoji.setAttribute('aria-hidden', 'true');
      emoji.textContent = tileData.emoji;
      inner.appendChild(emoji);
    }
    label.className = 'tile-label';
    label.textContent = tileData.label;
    tileValue.className = 'tile-value';
    tileValue.textContent = String(value);

    inner.append(label, tileValue);
    return inner;
  }

  function waitingOnWin() {
    return state.won && !state.continued;
  }

  function blitzTimeIsUp() {
    return state.mode === 'blitz' && state.timeLeft <= 0;
  }

  function focusResult() {
    const action = [dom.overlayContinue, dom.overlayUndo, dom.overlayNew].find((button) => button && !button.hidden);
    action.focus({ preventScroll: true });
  }

  function renderOverlay() {
    const activeElement = document.activeElement;
    const showWin = waitingOnWin() && !state.over;
    dom.resultOverlay.hidden = !(showWin || state.over);
    dom.board.tabIndex = dom.resultOverlay.hidden ? 0 : -1;
    dom.overlayContinue.hidden = !showWin;
    if (dom.overlayUndo) dom.overlayUndo.hidden = !(state.over && state.previous);

    if (state.over) {
      const timeUp = blitzTimeIsUp();
      const moves = state.moves === 1 ? '1 move' : `${state.moves} moves`;
      const summary = `You made ${moves} and reached ${maxTile(state.board)}.`;
      const recovery = !state.previous ? 'Start a new game to play again.' : timeUp
        ? 'Undo restores the previous board. Start a new game for more time.'
        : 'Undo the last move or start a new game.';
      dom.overlayKicker.textContent = 'Game over';
      dom.overlayTitle.textContent = `Score ${formatNumber(state.score)}`;
      dom.overlayText.textContent = `${timeUp ? 'Blitz time is up. ' : ''}${summary} ${recovery}`;
    } else if (showWin) {
      dom.overlayKicker.textContent = 'Ultimate tile baked';
      dom.overlayTitle.textContent = 'You reached 2048!';
      const timerNote = state.mode === 'blitz' ? ' The Blitz timer keeps running.' : '';
      dom.overlayText.textContent = `Choose Keep playing to resume and aim for a super tile.${timerNote}`;
    }

    if (!dom.resultOverlay.hidden && (activeElement === dom.board
      || (activeElement === dom.overlayContinue && dom.overlayContinue.hidden)
      || (activeElement === dom.overlayUndo && dom.overlayUndo?.hidden))) {
      focusResult();
    }
  }

  function getQuestForDate(date = todayKeyUtc()) {
    return QUESTS[hash32(`quest:${date}`) % QUESTS.length];
  }

  function currentQuest() {
    return QUESTS.find((q) => q.id === state.questId) || getQuestForDate(state.dailyDate);
  }

  function renderQuest() {
    const quest = currentQuest();
    const progress = Math.max(0, Math.min(1, quest.progress(state)));
    dom.questTitle.textContent = quest.title;
    dom.questProgressBar.style.width = `${Math.round(progress * 100)}%`;
    dom.questProgressText.textContent = `${quest.text(state)} • ${Math.round(progress * 100)}%`;
  }

  function maybeCelebrateQuest() {
    const quest = currentQuest();
    const key = `2048cupcakes.quest.${state.dailyDate}.${quest.id}`;
    if (quest.progress(state) >= 1 && getStorageItem(key) !== 'done') {
      setStorageItem(key, 'done');
      const message = `Quest complete: ${quest.title}!`;
      toast(message);
      confetti(['🧁', '✨', '🍓', '🏆']);
      return message;
    }
  }

  function renderTileLadder() {
    const highest = maxTile(state.board);
    const theme = THEMES[state.theme] || THEMES.cupcakes;
    const fragment = document.createDocumentFragment();

    VALUES.forEach((value) => {
      const tileData = normalizeTileData(theme.tiles[value], value, theme);
      const locked = value > highest;
      fragment.appendChild(createLadderItem(tileData, value, locked));
    });

    dom.tileLadder.replaceChildren(fragment);
  }

  function createLadderItem(tileData, value, locked) {
    const item = document.createElement('div');
    const copy = document.createElement('span');
    const title = document.createElement('strong');
    const valueText = document.createElement('span');

    item.className = `ladder-item ${locked ? 'locked' : ''}`.trim();
    if (tileData.image) {
      const icon = document.createElement('img');
      icon.className = 'ladder-image';
      icon.src = tileData.image;
      icon.alt = '';
      icon.width = 512;
      icon.height = 512;
      icon.loading = 'lazy';
      icon.decoding = 'async';
      icon.draggable = false;
      icon.setAttribute('aria-hidden', 'true');
      item.appendChild(icon);
    } else {
      const icon = document.createElement('span');
      icon.className = 'ladder-emoji';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = tileData.emoji;
      item.appendChild(icon);
    }
    copy.className = 'ladder-copy';
    title.textContent = tileData.label;
    valueText.textContent = String(value);

    copy.append(title, valueText);
    item.appendChild(copy);
    return item;
  }

  function unlockAchievements() {
    ACHIEVEMENTS.forEach((achievement) => {
      if (!unlockedAchievements.has(achievement.id) && achievement.check(state)) {
        unlockedAchievements.add(achievement.id);
        saveAchievementSet();
        toast(`Achievement unlocked: ${achievement.title}`);
      }
    });
  }

  function renderAchievements() {
    const fragment = document.createDocumentFragment();

    ACHIEVEMENTS.forEach((achievement) => {
      const unlocked = unlockedAchievements.has(achievement.id);
      fragment.appendChild(createAchievementItem(achievement, unlocked));
    });

    dom.achievements.replaceChildren(fragment);
  }

  function createAchievementItem(achievement, unlocked) {
    const item = document.createElement('div');
    const icon = document.createElement('span');
    const copy = document.createElement('span');
    const title = document.createElement('strong');
    const desc = document.createElement('span');

    item.className = `achievement-item ${unlocked ? '' : 'locked'}`.trim();
    icon.className = 'achievement-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = unlocked ? achievement.icon : '🔒';
    copy.className = 'achievement-copy';
    title.textContent = achievement.title;
    desc.textContent = achievement.desc;

    copy.append(title, desc);
    item.append(icon, copy);
    return item;
  }

  function toast(message, timeout = 2600) {
    const item = document.createElement('div');
    item.className = 'toast';
    item.textContent = message;
    dom.toastStack.appendChild(item);
    window.setTimeout(() => {
      item.style.opacity = '0';
      item.style.transform = 'translateY(6px)';
      item.addEventListener('transitionend', () => item.remove(), { once: true });
      window.setTimeout(() => item.remove(), 280);
    }, timeout);
  }

  function confetti(items = ['🧁', '🍓', '✨', '🍫', '👑', '🌈']) {
    const count = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 34;
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.textContent = items[Math.floor(Math.random() * items.length)];
      piece.style.left = `${Math.random() * 100}vw`;
      piece.style.animationDelay = `${Math.random() * 0.5}s`;
      piece.style.animationDuration = `${1.4 + Math.random() * 1.4}s`;
      document.body.appendChild(piece);
      window.setTimeout(() => piece.remove(), 3200);
    }
  }

  function ensureAudio() {
    if (!audioContext) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioContext = new AudioContext();
    }
    if (audioContext && audioContext.state === 'suspended') audioContext.resume();
    return audioContext;
  }

  function playSound(type) {
    if (!soundOn) return;
    const ctx = ensureAudio();
    if (!ctx) return;

    const map = {
      move: [260, 0.035],
      merge: [440, 0.06],
      combo: [620, 0.085],
      bump: [130, 0.04],
      win: [880, 0.16],
      gameover: [92, 0.12]
    };
    const [freq, duration] = map[type] || map.move;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type === 'gameover' ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (type === 'win') osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + duration);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  }

  function resetTimer() {
    window.clearInterval(timerId);
    timerId = null;
    syncBlitzClock(false);
    if (state.mode === 'blitz' && !state.over) {
      timerId = window.setInterval(() => {
        if (state.mode !== 'blitz' || state.over) return;
        if (finishExpiredBlitz()) return;
        dom.timer.textContent = String(state.timeLeft);
        persistState();
      }, 500);
    }
  }

  function handleKeydown(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (dom.restartDialog?.open) return;
    const keyMap = {
      ArrowUp: 'up',
      ArrowRight: 'right',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      w: 'up',
      d: 'right',
      s: 'down',
      a: 'left',
      W: 'up',
      D: 'right',
      S: 'down',
      A: 'left'
    };
    if (keyMap[event.key]) {
      event.preventDefault();
      performMove(keyMap[event.key]);
    }
  }

  function setupPointerControls() {
    let start = null;
    dom.board.addEventListener('pointerdown', (event) => {
      if (start || event.button !== 0 || (event.pointerType !== 'touch' && !event.isPrimary)) return;
      start = { x: event.clientX, y: event.clientY, id: event.pointerId };
      dom.board.setPointerCapture?.(event.pointerId);
    });
    dom.board.addEventListener('pointerup', (event) => {
      if (!start || start.id !== event.pointerId) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      start = null;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      if (Math.max(absX, absY) < 26) return;
      if (absX > absY) performMove(dx > 0 ? 'right' : 'left');
      else performMove(dy > 0 ? 'down' : 'up');
    });
    function cancelSwipe(event) {
      if (start?.id === event.pointerId) start = null;
    }
    dom.board.addEventListener('pointercancel', cancelSwipe);
    dom.board.addEventListener('lostpointercapture', cancelSwipe);
  }

  function setupEvents() {
    dom.board.addEventListener('keydown', handleKeydown);
    dom.board.addEventListener('focus', () => {
      if (!dom.resultOverlay.hidden) focusResult();
    });
    setupPointerControls();

    let pendingRestart = null;

    function requestNewGame(event) {
      if (pendingRestart) return;
      const trigger = event.currentTarget;
      const mode = trigger.dataset.mode || state.mode;
      if (state.over || state.moves === 0) {
        startNewGame(mode);
        return;
      }
      const timerNote = state.mode === 'blitz' ? ' The Blitz timer keeps running.' : '';
      const description = `Starting a new game will replace your current board.${timerNote}`;
      if (dom.restartDialog?.showModal) {
        if (dom.restartDescription) dom.restartDescription.textContent = description;
        dom.restartDialog.returnValue = '';
        try {
          dom.restartDialog.showModal();
          if (dom.restartDialog.open) {
            pendingRestart = { trigger, mode };
            return;
          }
        } catch (_) {
          // Use browser confirmation if the dialog could not open.
        }
      }
      if (window.confirm(`Start a new game? ${description}`)) startNewGame(mode);
      else trigger.focus();
    }

    dom.restartDialog?.addEventListener('close', () => {
      if (!pendingRestart) return;
      const { trigger, mode } = pendingRestart;
      pendingRestart = null;
      const { returnValue } = dom.restartDialog;
      if (returnValue === 'restart') startNewGame(mode);
      else if (returnValue === 'cancel' && dom.resultOverlay.hidden) dom.board.focus();
      else trigger.focus();
    });

    dom.modeButtons.forEach((button) => button.addEventListener('click', requestNewGame));

    dom.themeSelect.addEventListener('change', () => {
      state.theme = dom.themeSelect.value;
      setStorageItem(STORAGE.theme, state.theme);
      const message = `${THEMES[state.theme].name} theme applied.`;
      toast(message);
      announce(message);
      persistState();
      render();
    });

    dom.newGame.addEventListener('click', requestNewGame);
    dom.overlayNew.addEventListener('click', requestNewGame);
    dom.overlayUndo?.addEventListener('click', undo);
    dom.overlayContinue.addEventListener('click', () => {
      if (finishExpiredBlitz()) return;
      state.continued = true;
      persistState();
      render();
      dom.board.focus({ preventScroll: true });
      toast('Keep going. Super tiles are possible.');
      announce('Keep going. Super tiles are possible.');
    });
    dom.undoMove.addEventListener('click', undo);
    dom.shuffleBoard.addEventListener('click', shuffleBoard);
    dom.hintMove.addEventListener('click', showHint);
    dom.shareScore.addEventListener('click', shareScore);
    dom.soundToggle.addEventListener('click', () => {
      soundOn = !soundOn;
      setStorageItem(STORAGE.sound, soundOn ? 'on' : 'off');
      if (soundOn) {
        ensureAudio();
        playSound('merge');
      }
      announce(soundOn ? 'Sound turned on.' : 'Sound turned off.');
      render();
    });

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredInstallPrompt = event;
      dom.installButton.hidden = false;
      announce('Install app is available in this browser.');
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      dom.installButton.hidden = true;
      toast('App installed.');
      announce('App installed.');
    });

    dom.installButton?.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      dom.installButton.hidden = true;
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || state.mode !== 'blitz') return;
      if (finishExpiredBlitz()) return;
      persistState();
      render();
      resetTimer();
    });
  }

  async function shareScore() {
    const url = `${SITE_ORIGIN}/`;
    const text = `I scored ${formatNumber(state.score)} in ${modeLabel(state.mode)} on 2048 Cupcakes and reached ${maxTile(state.board)}. Play: ${url}`;

    if (navigator.share && (!navigator.canShare || navigator.canShare({ title: '2048 Cupcakes', text, url }))) {
      try {
        await navigator.share({ title: '2048 Cupcakes', text, url });
        announce('Score shared.');
        return;
      } catch (_) {
        // User cancelled or share failed. Fallback below.
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      toast('Score copied to clipboard.');
      announce('Score copied to clipboard.');
    } catch (_) {
      toast(text, 5200);
      announce(text);
    }
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('/service-worker.js').catch(() => {});
    }
  }

  function init() {
    const saved = loadState();
    restoredRun = Boolean(saved);
    state = saved || createState('classic', getStorageItem(STORAGE.theme) || 'cupcakes');
    if (saved) renderSaveStatus(true);
    state.best = getBest(state.mode);
    if (!state.questId) state.questId = getQuestForDate(state.dailyDate || todayKeyUtc()).id;
    syncBlitzClock(false);
    setupEvents();
    render();
    resetTimer();
    registerServiceWorker();
    window.setTimeout(() => toast('Tip: keep your biggest tile in a corner and build around it.'), 650);
  }

  init();
})();
