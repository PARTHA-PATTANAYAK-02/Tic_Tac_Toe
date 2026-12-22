/* ==========================================================================
   TIC-TAC-TOE — Neon Brick Arcade Engine
   Zero-scroll main arena + Tabbed Settings Popup with Draft & Save Changes
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'ttt_neon_brick_state_v2';

  const NEON_COLORS = [
    { id: 'blue', name: 'Electric Blue', hex: '#00b4ff', core: '#d4f4ff', rgb: '0, 180, 255' },
    { id: 'red', name: 'Crimson Red', hex: '#ff2a4b', core: '#ffd4dc', rgb: '255, 42, 75' },
    { id: 'cyan', name: 'Cyber Mint', hex: '#00f5c4', core: '#d2fff5', rgb: '0, 245, 196' },
    { id: 'gold', name: 'Solar Gold', hex: '#ffd60a', core: '#fff7c4', rgb: '255, 214, 10' },
    { id: 'pink', name: 'Hot Pink', hex: '#ff2e97', core: '#ffd1ea', rgb: '255, 46, 151' },
    { id: 'violet', name: 'Ultraviolet', hex: '#9d4edd', core: '#eed9ff', rgb: '157, 78, 221' },
    { id: 'green', name: 'Neon Lime', hex: '#39ff14', core: '#dcffd4', rgb: '57, 255, 20' },
    { id: 'orange', name: 'Lava Orange', hex: '#ff6b1a', core: '#ffe0cc', rgb: '255, 107, 26' },
  ];

  const THEMES = {
    classic: { p1: 'blue', p2: 'red' },
    cyber: { p1: 'cyan', p2: 'gold' },
    vapor: { p1: 'violet', p2: 'pink' },
    inferno: { p1: 'blue', p2: 'orange' },
  };

  const NEON_ICONS = [
    { id: 'ring', label: 'Ring (O)', markup: () => `<circle class="draw-seg" pathLength="100" cx="50" cy="50" r="33" fill="none" />` },
    { id: 'cross', label: 'Cross (X)', markup: () => `<line class="draw-seg" pathLength="100" x1="22" y1="22" x2="78" y2="78" /><line class="draw-seg draw-seg-2" pathLength="100" x1="78" y1="22" x2="22" y2="78" />` },
    { id: 'star', label: 'Star', markup: () => `<polygon class="draw-seg" pathLength="100" fill="none" points="50,12 61,37 88,39 67,56 74,83 50,69 26,83 33,56 12,39 39,37" />` },
    { id: 'heart', label: 'Heart', markup: () => `<path class="draw-seg" pathLength="100" fill="none" d="M50 82 C20 62 12 42 18 28 C24 14 42 15 50 30 C58 15 76 14 82 28 C88 42 80 62 50 82 Z" />` },
    { id: 'bolt', label: 'Lightning', markup: () => `<polygon class="draw-seg" pathLength="100" fill="none" points="58,10 22,55 48,55 42,90 78,45 52,45" />` },
    { id: 'crown', label: 'Crown', markup: () => `<path class="draw-seg" pathLength="100" fill="none" d="M16 74 L14 34 L34 50 L50 22 L66 50 L86 34 L84 74 Z" />` },
    { id: 'diamond', label: 'Diamond', markup: () => `<polygon class="draw-seg" pathLength="100" fill="none" points="50,12 86,50 50,88 14,50" />` },
    { id: 'triangle', label: 'Triangle', markup: () => `<polygon class="draw-seg" pathLength="100" fill="none" points="50,14 86,80 14,80" />` },
  ];

  const WIN_PATTERNS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];

  const getColorObj = (id) => NEON_COLORS.find((c) => c.id === id) || NEON_COLORS[0];
  const getIconObj = (id) => NEON_ICONS.find((i) => i.id === id) || NEON_ICONS[0];

  function renderNeonSVG(iconId, colorObj, { compact = false, animate = false } = {}) {
    const geom = getIconObj(iconId).markup();
    const glowW = compact ? 15 : 22;
    const tubeW = compact ? 10 : 12.5;
    const coreW = compact ? 3.5 : 4.2;
    const blur = compact ? 3 : 5;
    const cls = animate ? ` class="neon-svg-draw icon-${iconId}"` : '';

    return `
      <svg${cls} viewBox="0 0 100 100" aria-hidden="true">
        <g stroke="${colorObj.hex}" stroke-width="${glowW}" stroke-linecap="round" stroke-linejoin="round" opacity="0.48" style="filter: blur(${blur}px)">${geom}</g>
        <g stroke="${colorObj.hex}" stroke-width="${tubeW}" stroke-linecap="round" stroke-linejoin="round">${geom}</g>
        <g stroke="${colorObj.core}" stroke-width="${coreW}" stroke-linecap="round" stroke-linejoin="round" opacity="0.95">${geom}</g>
      </svg>
    `;
  }

  // ---- Persistent State ----
  const defaultState = {
    theme: 'classic',
    texture: 'brick', // 'brick' | 'carbon' | 'obsidian' | 'grid'
    showHints: true,
    rule: 'classic', // 'classic' | 'infinite'
    seriesTarget: 0, // 0 = Endless, 3 = First to 3, 5 = First to 5
    turnTimer: 0, // 0 = Off, 5 | 10 | 15 seconds
    bgIntensity: 'high', // 'high' | 'subtle' | 'static'
    soundPack: 'arcade', // 'arcade' | 'glass' | 'retro'
    mode: 'pvp',
    difficulty: 'smart',
    starter: 'p1',
    lastRoundStarter: 'p1',
    sound: true,
    names: { p1: 'Player 1', p2: 'Player 2' },
    icons: { p1: 'ring', p2: 'cross' },
    colors: { p1: 'blue', p2: 'red' },
    scores: { p1: 0, p2: 0, draw: 0 },
    round: 1,
    streak: { player: null, count: 0 },
    bestStreak: { player: null, name: '', count: 0 },
    fastestWin: null,
    totalMovesPlayed: 0,
    finishedRounds: 0,
    history: [],
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(defaultState),
        ...parsed,
        names: { ...defaultState.names, ...(parsed.names || {}) },
        icons: { ...defaultState.icons, ...(parsed.icons || {}) },
        colors: { ...defaultState.colors, ...(parsed.colors || {}) },
        scores: { ...defaultState.scores, ...(parsed.scores || {}) },
        streak: { ...defaultState.streak, ...(parsed.streak || {}) },
        bestStreak: { ...defaultState.bestStreak, ...(parsed.bestStreak || {}) },
        history: Array.isArray(parsed.history) ? parsed.history.slice(0, 25) : [],
      };
    } catch {
      return structuredClone(defaultState);
    }
  }

  let state = loadState();
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { /* ignore */ }
  }

  // ---- Runtime Match & Draft State ----
  let board = Array(9).fill(null);
  let queues = { p1: [], p2: [] }; // For Infinite 3-Mark Mode
  let moveStack = [];
  let currentTurn = state.starter === 'p2' ? 'p2' : 'p1';
  let gameOver = false;
  let roundResult = null; // null | 'p1' | 'p2' | 'draw'
  let championWinner = null; // null | 'p1' | 'p2'
  let aiBusy = false;
  let aiTimer = null;
  let winTimer = null;
  let toastTimer = null;
  let blitzInterval = null;
  let blitzRemainingMs = 0;
  let blitzLastSec = 0;
  let bgRafId = null;

  // Draft object used inside Settings popup (applied ONLY on Save Changes!)
  let draft = null;
  let draftSnapshot = '';
  let editingPlayer = 'p1';

  // ---- DOM Elements ----
  const body = document.body;
  const brandIconP1 = document.getElementById('brand-icon-p1');
  const brandIconP2 = document.getElementById('brand-icon-p2');
  const modeTag = document.getElementById('mode-tag');
  const streakChip = document.getElementById('streak-chip');
  const streakValue = document.getElementById('streak-value');
  const streakHolder = document.getElementById('streak-holder');
  const btnNewMatch = document.getElementById('btn-new-match');
  const soundBtn = document.getElementById('sound-btn');
  const openSettingsBtn = document.getElementById('open-settings-btn');

  const turnDuel = document.getElementById('turn-duel');
  const duelP1 = document.getElementById('duel-p1');
  const duelP2 = document.getElementById('duel-p2');
  const duelBadgeP1 = document.getElementById('duel-badge-p1');
  const duelBadgeP2 = document.getElementById('duel-badge-p2');
  const duelIconP1 = document.getElementById('duel-icon-p1');
  const duelIconP2 = document.getElementById('duel-icon-p2');
  const duelNameP1 = document.getElementById('duel-name-p1');
  const duelNameP2 = document.getElementById('duel-name-p2');

  const turnIcon = document.getElementById('turn-icon');
  const turnName = document.getElementById('turn-name');
  const turnStatus = document.getElementById('turn-status');
  const blitzChip = document.getElementById('blitz-chip');
  const blitzTime = document.getElementById('blitz-time');
  const duelBar = document.getElementById('duel-bar');
  const duelBarFill = document.getElementById('duel-bar-fill');
  const seriesBar = document.getElementById('series-bar');
  const seriesLabel = document.getElementById('series-label');
  const seriesScore = document.getElementById('series-score');
  const seriesPipsP1 = document.getElementById('series-pips-p1');
  const seriesPipsP2 = document.getElementById('series-pips-p2');
  const postRoundBar = document.getElementById('post-round-bar');
  const sideNewMatch = document.getElementById('side-new-match');
  const sideNextRound = document.getElementById('side-next-round');
  const roundNumber = document.getElementById('round-number');
  const btnUndo = document.getElementById('btn-undo');
  const btnRefresh = document.getElementById('btn-refresh');

  const boardShell = document.getElementById('board-shell');
  const boxes = Array.from(document.querySelectorAll('.box'));
  const winBeamSvg = document.getElementById('win-beam-svg');
  const beamOuter = document.getElementById('beam-outer');
  const beamMid = document.getElementById('beam-mid');
  const beamCore = document.getElementById('beam-core');

  const cardP1 = document.getElementById('card-p1');
  const cardP2 = document.getElementById('card-p2');
  const scoreIconP1 = document.getElementById('score-icon-p1');
  const scoreIconP2 = document.getElementById('score-icon-p2');
  const scoreNameP1 = document.getElementById('score-name-p1');
  const scoreNameP2 = document.getElementById('score-name-p2');
  const scoreP1 = document.getElementById('score-p1');
  const scoreP2 = document.getElementById('score-p2');
  const scoreDraw = document.getElementById('score-draw');
  const winpctP1 = document.getElementById('winpct-p1');
  const winpctP2 = document.getElementById('winpct-p2');

  // Settings Modal Elements
  const settingsBackdrop = document.getElementById('settings-backdrop');
  const settingsClose = document.getElementById('settings-close');
  const settingsCancel = document.getElementById('settings-cancel');
  const settingsSave = document.getElementById('settings-save');
  const smDirtyHint = document.getElementById('sm-dirty-hint');

  const draftNameP1 = document.getElementById('draft-name-p1');
  const draftNameP2 = document.getElementById('draft-name-p2');
  const draftDotP1 = document.getElementById('draft-dot-p1');
  const draftDotP2 = document.getElementById('draft-dot-p2');
  const draftDiffGroup = document.getElementById('draft-diff-group');
  const draftHintsToggle = document.getElementById('draft-hints-toggle');
  const btnResetScores = document.getElementById('btn-reset-scores');
  const btnFactoryReset = document.getElementById('btn-factory-reset');

  const draftPreviewP1 = document.getElementById('draft-preview-p1');
  const draftPreviewP2 = document.getElementById('draft-preview-p2');
  const draftPreviewLblP1 = document.getElementById('draft-preview-lbl-p1');
  const draftPreviewLblP2 = document.getElementById('draft-preview-lbl-p2');
  const editTabP1 = document.getElementById('edit-tab-p1');
  const editTabP2 = document.getElementById('edit-tab-p2');
  const iconPickerGrid = document.getElementById('icon-picker-grid');
  const colorPickerRow = document.getElementById('color-picker-row');
  const btnSwapDraft = document.getElementById('btn-swap-draft');

  // Stats inside Settings Modal
  const statTotal = document.getElementById('stat-total');
  const statBestStreak = document.getElementById('stat-best-streak');
  const statBestHolder = document.getElementById('stat-best-holder');
  const statFastest = document.getElementById('stat-fastest');
  const statAvgMoves = document.getElementById('stat-avg-moves');
  const ratioLabelP1 = document.getElementById('ratio-label-p1');
  const ratioLabelDraw = document.getElementById('ratio-label-draw');
  const ratioLabelP2 = document.getElementById('ratio-label-p2');
  const ratioSegP1 = document.getElementById('ratio-seg-p1');
  const ratioSegDraw = document.getElementById('ratio-seg-draw');
  const ratioSegP2 = document.getElementById('ratio-seg-p2');
  const btnClearHistory = document.getElementById('btn-clear-history');
  const historyList = document.getElementById('history-list');

  // Win Modal Elements
  const winBackdrop = document.getElementById('win-backdrop');
  const winModal = document.getElementById('win-modal');
  const winClose = document.getElementById('win-close');
  const winTag = document.getElementById('win-tag');
  const winIcon = document.getElementById('win-icon');
  const winTitle = document.getElementById('win-title');
  const winSub = document.getElementById('win-sub');
  const winView = document.getElementById('win-view');
  const winNewMatch = document.getElementById('win-new-match');
  const winNext = document.getElementById('win-next');

  const toastEl = document.getElementById('toast');
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');
  const bgCanvas = document.getElementById('bg-canvas');
  const bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;

  // ---- Helpers ----
  function getName(src, p) {
    const custom = (src.names[p] || '').trim();
    if (custom) return custom;
    if (p === 'p1') return 'Player 1';
    return src.mode === 'ai' ? 'AI Bot' : 'Player 2';
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2200);
  }

  // ---- Web Audio FX ----
  let audioCtx = null;
  function ensureAudio() {
    if (!state.sound) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function tone(freq, endFreq, dur, type = 'triangle', vol = 0.08, delay = 0) {
    const ac = ensureAudio();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  const SFX = {
    place: (p) => {
      const pack = state.soundPack || 'arcade';
      if (pack === 'glass') {
        tone(p === 'p1' ? 680 : 540, p === 'p1' ? 880 : 720, 0.16, 'sine', 0.065);
        tone(p === 'p1' ? 1020 : 810, p === 'p1' ? 1240 : 960, 0.09, 'sine', 0.025, 0.02);
      } else if (pack === 'retro') {
        tone(p === 'p1' ? 320 : 220, p === 'p1' ? 640 : 420, 0.08, 'square', 0.045);
      } else {
        tone(p === 'p1' ? 390 : 320, p === 'p1' ? 580 : 440, 0.11, 'triangle', 0.09);
      }
    },
    vanish: () => {
      const pack = state.soundPack || 'arcade';
      if (pack === 'retro') tone(480, 140, 0.14, 'square', 0.035);
      else tone(520, 190, 0.18, 'sine', 0.055);
    },
    tick: () => tone(920, 760, 0.04, 'sine', 0.03),
    click: () => {
      const pack = state.soundPack || 'arcade';
      if (pack === 'retro') tone(600, 760, 0.045, 'square', 0.03);
      else if (pack === 'glass') tone(820, 960, 0.06, 'sine', 0.04);
      else tone(540, 680, 0.06, 'sine', 0.05);
    },
    save: () => { tone(520, 680, 0.09, 'triangle', 0.07); tone(780, 960, 0.12, 'triangle', 0.06, 0.06); },
    undo: () => tone(420, 260, 0.1, 'sine', 0.06),
    win: () => {
      const type = state.soundPack === 'retro' ? 'square' : state.soundPack === 'glass' ? 'sine' : 'triangle';
      const vol = state.soundPack === 'retro' ? 0.045 : 0.08;
      [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => tone(n, n, 0.28, type, vol, i * 0.08));
    },
    champion: () => {
      const type = state.soundPack === 'retro' ? 'square' : 'triangle';
      const vol = state.soundPack === 'retro' ? 0.05 : 0.09;
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => tone(n, n, 0.38, type, vol, i * 0.09));
    },
    draw: () => { tone(300, 230, 0.2, 'sine', 0.07); tone(240, 185, 0.24, 'triangle', 0.06, 0.11); },
  };

  // ---- Particle Canvas FX ----
  let particles = [];
  let cw = 0;
  let ch = 0;
  let rafId = null;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = window.innerWidth;
    ch = window.innerHeight;
    canvas.width = Math.floor(cw * dpr);
    canvas.height = Math.floor(ch * dpr);
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function burstSparks(x, y, hex, count = 16) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = Math.random() * 4.5 + 1.6;
      particles.push({
        x, y,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        r: Math.random() * 2.8 + 1.4,
        c: i % 3 === 0 ? '#ffffff' : hex,
        life: 1, decay: Math.random() * 0.03 + 0.025, g: 0.08, confetti: false,
      });
    }
    startFxLoop();
  }

  function burstConfetti(hex) {
    const colors = [hex, '#ffffff', '#ffd60a', '#70e0ff'];
    for (let i = 0; i < 65; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
      const spd = Math.random() * 9 + 4;
      particles.push({
        x: cw * 0.5 + (Math.random() - 0.5) * 140,
        y: ch * 0.38 + (Math.random() - 0.5) * 40,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 2,
        w: Math.random() * 8 + 5, h: Math.random() * 4 + 3,
        rot: Math.random() * Math.PI * 2, vRot: (Math.random() - 0.5) * 0.2,
        c: colors[i % colors.length],
        life: 1, decay: Math.random() * 0.008 + 0.007, g: 0.2, confetti: true,
      });
    }
    startFxLoop();
  }

  function startFxLoop() {
    if (rafId !== null) return;
    const step = () => {
      ctx.clearRect(0, 0, cw, ch);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= p.decay;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        p.vy += p.g; p.x += p.vx; p.y += p.vy;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.c;
        if (p.confetti) {
          p.rot += p.vRot;
          ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        } else {
          ctx.shadowColor = p.c; ctx.shadowBlur = 8;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      if (particles.length > 0) rafId = requestAnimationFrame(step);
      else { rafId = null; ctx.clearRect(0, 0, cw, ch); }
    };
    rafId = requestAnimationFrame(step);
  }

  // ---- Main Screen Rendering ----
  function applyThemeVars() {
    const c1 = getColorObj(state.colors.p1);
    const c2 = getColorObj(state.colors.p2);
    const root = document.documentElement.style;
    root.setProperty('--p1-color', c1.hex);
    root.setProperty('--p1-core', c1.core);
    root.setProperty('--p1-rgb', c1.rgb);
    root.setProperty('--p2-color', c2.hex);
    root.setProperty('--p2-core', c2.core);
    root.setProperty('--p2-rgb', c2.rgb);
    body.dataset.theme = state.theme;
    body.dataset.texture = state.texture || 'brick';
    body.dataset.hints = state.showHints === false ? 'off' : 'on';
    body.dataset.bg = state.bgIntensity || 'high';
    syncBgAnimationLoop();

    // Sync live brand header mini-icons to actual chosen icons & colors
    if (brandIconP1) brandIconP1.innerHTML = renderNeonSVG(state.icons.p1, c1, { compact: true });
    if (brandIconP2) brandIconP2.innerHTML = renderNeonSVG(state.icons.p2, c2, { compact: true });

    const diffMap = { easy: 'Easy', smart: 'Smart', hard: 'Pro' };
    const ruleBadge = state.rule === 'infinite' ? '∞ Infinite' : 'Classic';
    const tourBadge = state.seriesTarget > 0 ? ` · FT${state.seriesTarget}` : '';
    modeTag.textContent = state.mode === 'ai'
      ? `vs AI (${diffMap[state.difficulty]}) · ${ruleBadge}${tourBadge}`
      : `2P · ${ruleBadge}${tourBadge}`;
    soundBtn.setAttribute('aria-pressed', String(state.sound));
  }

  function renderBoard({ force = false } = {}) {
    const expiringIdx =
      !gameOver && state.rule === 'infinite' && queues[currentTurn].length >= 3
        ? queues[currentTurn][0]
        : -1;

    boxes.forEach((box, idx) => {
      const owner = board[idx];
      if (owner) {
        if (force || !box.classList.contains(`is-${owner}`) || !box.querySelector('.neon-mark')) {
          box.classList.remove('is-p1', 'is-p2');
          const col = getColorObj(state.colors[owner]);
          box.classList.add(`is-${owner}`);
          box.disabled = true;
          box.innerHTML = `<span class="neon-mark">${renderNeonSVG(state.icons[owner], col)}</span>`;
          box.setAttribute('aria-label', `Cell ${idx + 1}, ${getName(state, owner)}`);
        } else {
          box.disabled = true;
        }
        box.classList.toggle('is-expiring', idx === expiringIdx);
      } else {
        box.classList.remove('is-p1', 'is-p2', 'is-just-placed', 'is-expiring');
        const col = getColorObj(state.colors[currentTurn]);
        box.disabled = gameOver;
        const hintHTML = gameOver ? '' : `<span class="key-hint" aria-hidden="true">${idx + 1}</span>`;
        box.innerHTML = gameOver
          ? ''
          : `${hintHTML}<span class="ghost-wrap">${renderNeonSVG(state.icons[currentTurn], col)}</span>`;
        box.setAttribute('aria-label', `Cell ${idx + 1}, empty`);
      }
    });
  }

  function renderHUD() {
    const c1 = getColorObj(state.colors.p1);
    const c2 = getColorObj(state.colors.p2);
    const p1Name = getName(state, 'p1');
    const p2Name = getName(state, 'p2');

    body.dataset.turn = roundResult === 'draw' ? 'p1' : currentTurn;
    duelIconP1.innerHTML = renderNeonSVG(state.icons.p1, c1, { compact: true });
    duelIconP2.innerHTML = renderNeonSVG(state.icons.p2, c2, { compact: true });
    duelNameP1.textContent = p1Name;
    duelNameP2.textContent = p2Name;

    turnDuel.classList.toggle('is-draw', roundResult === 'draw');
    boardShell.classList.toggle('is-ai-thinking', aiBusy && !gameOver);
    boardShell.classList.toggle('is-draw', roundResult === 'draw');
    duelP1.classList.remove('is-active', 'is-winner');
    duelP2.classList.remove('is-active', 'is-winner');

    if (roundResult === 'draw') {
      turnStatus.textContent = 'ROUND TIED';
      duelBadgeP1.textContent = 'TIE';
      duelBadgeP2.textContent = 'TIE';
      duelP1.classList.add('is-active');
      duelP2.classList.add('is-active');
      turnIcon.innerHTML = '<span style="font-size:15px;line-height:1">🤝</span>';
      turnName.textContent = "It's a Draw!";
    } else if (roundResult === 'p1' || roundResult === 'p2') {
      const winner = roundResult;
      turnStatus.textContent = 'ROUND OVER';
      if (winner === 'p1') {
        duelP1.classList.add('is-active', 'is-winner');
        duelBadgeP1.textContent = 'WIN!';
        duelBadgeP2.textContent = 'LOST';
      } else {
        duelP2.classList.add('is-active', 'is-winner');
        duelBadgeP2.textContent = 'WIN!';
        duelBadgeP1.textContent = 'LOST';
      }
      turnIcon.innerHTML = renderNeonSVG(state.icons[winner], getColorObj(state.colors[winner]), { compact: true });
      turnName.textContent = `${getName(state, winner)} Wins!`;
    } else {
      const isAI = state.mode === 'ai' && currentTurn === 'p2';
      turnStatus.textContent = isAI ? 'AI THINKING…' : 'NOW PLAYING';
      if (currentTurn === 'p1') {
        duelP1.classList.add('is-active');
        duelBadgeP1.textContent = 'TURN';
        duelBadgeP2.textContent = 'WAIT';
      } else {
        duelP2.classList.add('is-active');
        duelBadgeP2.textContent = isAI ? 'AI' : 'TURN';
        duelBadgeP1.textContent = 'WAIT';
      }
      turnIcon.innerHTML = renderNeonSVG(state.icons[currentTurn], getColorObj(state.colors[currentTurn]), { compact: true });
      turnName.textContent = `${getName(state, currentTurn)}'s Turn`;
    }

    const total = state.scores.p1 + state.scores.p2 + state.scores.draw;
    // Keep round counter always consistent with completed games
    if (total + 1 > state.round && !gameOver) {
      state.round = total + 1;
    }
    roundNumber.textContent = state.round;

    streakValue.textContent = state.streak.count;
    streakChip.classList.remove('has-p1', 'has-p2');
    if (state.streak.count > 0 && (state.streak.player === 'p1' || state.streak.player === 'p2')) {
      streakHolder.textContent = getName(state, state.streak.player);
      streakChip.classList.add(`has-${state.streak.player}`);
    } else {
      streakHolder.textContent = 'Streak';
    }
    btnUndo.disabled = moveStack.length === 0 || gameOver || aiBusy;

    scoreIconP1.innerHTML = renderNeonSVG(state.icons.p1, c1, { compact: true });
    scoreIconP2.innerHTML = renderNeonSVG(state.icons.p2, c2, { compact: true });
    scoreNameP1.textContent = p1Name;
    scoreNameP2.textContent = p2Name;
    scoreP1.textContent = state.scores.p1;
    scoreP2.textContent = state.scores.p2;
    scoreDraw.textContent = state.scores.draw;

    winpctP1.textContent = total ? `${Math.round((state.scores.p1 / total) * 100)}% win` : '0% win';
    winpctP2.textContent = total ? `${Math.round((state.scores.p2 / total) * 100)}% win` : '0% win';

    cardP1.classList.toggle('is-turn', currentTurn === 'p1' && !gameOver);
    cardP2.classList.toggle('is-turn', currentTurn === 'p2' && !gameOver);

    // Render Tournament Series Progress Bar & Pips
    if (state.seriesTarget > 0) {
      seriesBar.hidden = false;
      seriesLabel.textContent = `FIRST TO ${state.seriesTarget}`;
      seriesScore.textContent = `${state.scores.p1} – ${state.scores.p2}`;
      const makePips = (count, cls) =>
        Array.from({ length: state.seriesTarget }, (_, i) =>
          `<span class="pip${i < count ? ` ${cls}` : ''}"></span>`
        ).join('');
      seriesPipsP1.innerHTML = makePips(state.scores.p1, 'is-filled-p1');
      seriesPipsP2.innerHTML = makePips(state.scores.p2, 'is-filled-p2');
    } else {
      seriesBar.hidden = true;
    }

    // Show post-round bar only when viewing a finished board with modal closed
    if (postRoundBar) {
      postRoundBar.hidden = !(gameOver && winBackdrop.hidden);
    }
  }

  function refreshMainScreen({ forceBoard = false } = {}) {
    applyThemeVars();
    renderBoard({ force: forceBoard });
    renderHUD();
  }

  // ---- Stats & Match History (inside Settings Popup Tab 3) ----
  function renderStatsPane() {
    const total = state.scores.p1 + state.scores.p2 + state.scores.draw;
    statTotal.textContent = total;
    statBestStreak.textContent = state.bestStreak.count;
    statBestHolder.textContent = state.bestStreak.count > 0 ? `By ${state.bestStreak.name}` : 'No streak yet';
    statFastest.textContent = state.fastestWin ? `${state.fastestWin} moves` : '—';
    statAvgMoves.textContent = state.finishedRounds > 0
      ? (state.totalMovesPlayed / state.finishedRounds).toFixed(1)
      : '—';

    if (total === 0) {
      ratioLabelP1.textContent = `${getName(state, 'p1')}: 0%`;
      ratioLabelDraw.textContent = 'Ties: 0%';
      ratioLabelP2.textContent = `${getName(state, 'p2')}: 0%`;
      ratioSegP1.style.width = '33.3%';
      ratioSegDraw.style.width = '33.4%';
      ratioSegP2.style.width = '33.3%';
    } else {
      const p1Pct = Math.round((state.scores.p1 / total) * 100);
      const p2Pct = Math.round((state.scores.p2 / total) * 100);
      const dPct = Math.max(0, 100 - p1Pct - p2Pct);
      ratioLabelP1.textContent = `${getName(state, 'p1')}: ${p1Pct}%`;
      ratioLabelDraw.textContent = `Ties: ${dPct}%`;
      ratioLabelP2.textContent = `${getName(state, 'p2')}: ${p2Pct}%`;
      ratioSegP1.style.width = `${p1Pct}%`;
      ratioSegDraw.style.width = `${dPct}%`;
      ratioSegP2.style.width = `${dPct}%`;
    }

    if (state.history.length === 0) {
      historyList.innerHTML = '<li class="history-empty">Play your first round to log results!</li>';
      return;
    }

    historyList.innerHTML = '';
    state.history.forEach((entry) => {
      const li = document.createElement('li');
      li.className = 'history-item';

      const badge = document.createElement('div');
      badge.className = 'hi-badge';
      if (entry.winner === 'draw') badge.textContent = '🤝';
      else badge.innerHTML = renderNeonSVG(entry.winnerIcon, getColorObj(entry.winnerColor), { compact: true });

      const main = document.createElement('div');
      main.className = 'hi-main';
      const t = document.createElement('strong');
      t.textContent = entry.winner === 'draw' ? 'Round Tied' : `${entry.winnerName} Won`;
      const m = document.createElement('span');
      m.textContent = `${entry.moves} moves · ${entry.mode === 'ai' ? 'vs AI' : '2 Players'}`;
      main.append(t, m);

      const time = document.createElement('span');
      time.className = 'hi-time';
      time.textContent = entry.time;

      li.append(badge, main, time);
      historyList.appendChild(li);
    });
  }

  // ---- SETTINGS POPUP (Draft Pattern — Nothing Changes Until "Save Changes"!) ----
  function makeDraftFromState() {
    return {
      theme: state.theme,
      texture: state.texture || 'brick',
      showHints: state.showHints !== false,
      rule: state.rule || 'classic',
      seriesTarget: Number(state.seriesTarget) || 0,
      turnTimer: Number(state.turnTimer) || 0,
      bgIntensity: state.bgIntensity || 'high',
      soundPack: state.soundPack || 'arcade',
      mode: state.mode,
      difficulty: state.difficulty,
      starter: state.starter,
      names: { p1: state.names.p1, p2: state.names.p2 },
      icons: { p1: state.icons.p1, p2: state.icons.p2 },
      colors: { p1: state.colors.p1, p2: state.colors.p2 },
    };
  }

  function updateDirtyIndicator() {
    const isDirty = JSON.stringify(draft) !== draftSnapshot;
    smDirtyHint.textContent = isDirty ? '● Unsaved changes — click Save Changes' : 'Edit anything above, then save';
    smDirtyHint.classList.toggle('is-dirty', isDirty);
  }

  function renderDraftUI() {
    if (!draft) return;

    const c1 = getColorObj(draft.colors.p1);
    const c2 = getColorObj(draft.colors.p2);

    draftNameP1.value = draft.names.p1;
    draftNameP2.value = draft.names.p2;
    draftDotP1.style.background = c1.hex;
    draftDotP1.style.boxShadow = `0 0 10px ${c1.hex}`;
    draftDotP2.style.background = c2.hex;
    draftDotP2.style.boxShadow = `0 0 10px ${c2.hex}`;

    document.querySelectorAll('[data-draft-mode]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.draftMode === draft.mode);
    });
    draftDiffGroup.hidden = draft.mode !== 'ai';

    document.querySelectorAll('[data-draft-diff]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.draftDiff === draft.difficulty);
    });
    document.querySelectorAll('[data-draft-starter]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.draftStarter === draft.starter);
    });
    document.querySelectorAll('[data-draft-theme]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.draftTheme === draft.theme);
    });
    document.querySelectorAll('[data-draft-texture]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.draftTexture === draft.texture);
    });
    document.querySelectorAll('[data-draft-rule]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.draftRule === draft.rule);
    });
    document.querySelectorAll('[data-draft-series]').forEach((b) => {
      b.classList.toggle('is-active', Number(b.dataset.draftSeries) === Number(draft.seriesTarget));
    });
    document.querySelectorAll('[data-draft-timer]').forEach((b) => {
      b.classList.toggle('is-active', Number(b.dataset.draftTimer) === Number(draft.turnTimer));
    });
    document.querySelectorAll('[data-draft-bg]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.draftBg === draft.bgIntensity);
    });
    document.querySelectorAll('[data-draft-sfx]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.draftSfx === draft.soundPack);
    });
    if (draftHintsToggle) {
      draftHintsToggle.setAttribute('aria-checked', String(draft.showHints));
    }

    // Live Icon Studio Preview (from Draft!)
    draftPreviewP1.innerHTML = renderNeonSVG(draft.icons.p1, c1);
    draftPreviewP1.style.boxShadow = `0 0 16px -4px rgba(${c1.rgb}, 0.72), inset 0 0 28px rgba(${c1.rgb}, 0.45)`;
    draftPreviewP2.innerHTML = renderNeonSVG(draft.icons.p2, c2);
    draftPreviewP2.style.boxShadow = `0 0 16px -4px rgba(${c2.rgb}, 0.72), inset 0 0 28px rgba(${c2.rgb}, 0.45)`;
    draftPreviewLblP1.textContent = getName(draft, 'p1');
    draftPreviewLblP2.textContent = getName(draft, 'p2');

    editTabP1.textContent = getName(draft, 'p1');
    editTabP2.textContent = getName(draft, 'p2');
    editTabP1.classList.toggle('is-active', editingPlayer === 'p1');
    editTabP2.classList.toggle('is-active', editingPlayer === 'p2');

    const editCol = getColorObj(draft.colors[editingPlayer]);
    const otherPlayer = editingPlayer === 'p1' ? 'p2' : 'p1';
    iconPickerGrid.style.setProperty('--edit-rgb', editCol.rgb);

    iconPickerGrid.innerHTML = '';
    NEON_ICONS.forEach((icon) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'icon-choice';
      btn.title = icon.label;
      btn.setAttribute('aria-label', icon.label);
      const isSelected = draft.icons[editingPlayer] === icon.id;
      const isTaken = draft.icons[otherPlayer] === icon.id;
      if (isSelected) btn.classList.add('is-selected');
      if (isTaken) {
        btn.classList.add('is-taken');
        btn.disabled = true;
      }
      btn.innerHTML = renderNeonSVG(icon.id, editCol, { compact: true });
      btn.addEventListener('click', () => {
        if (isTaken) return;
        SFX.click();
        draft.icons[editingPlayer] = icon.id;
        renderDraftUI();
      });
      iconPickerGrid.appendChild(btn);
    });

    colorPickerRow.innerHTML = '';
    NEON_COLORS.forEach((col) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'color-dot';
      dot.title = col.name;
      dot.setAttribute('aria-label', col.name);
      dot.style.background = col.hex;
      dot.style.setProperty('--swatch-c', col.hex);
      if (draft.colors[editingPlayer] === col.id) dot.classList.add('is-active');
      dot.addEventListener('click', () => {
        SFX.click();
        draft.colors[editingPlayer] = col.id;
        draft.theme = 'custom';
        renderDraftUI();
      });
      colorPickerRow.appendChild(dot);
    });

    updateDirtyIndicator();
  }

  function openSettingsModal(initialTab = 'match') {
    SFX.click();
    clearTimeout(aiTimer);
    stopBlitzTimer();
    aiBusy = false;
    factoryConfirmArmed = false;
    if (btnFactoryReset) btnFactoryReset.textContent = 'Factory Reset';
    draft = makeDraftFromState();
    draftSnapshot = JSON.stringify(draft);
    editingPlayer = 'p1';
    switchSettingsTab(initialTab);
    renderDraftUI();
    renderStatsPane();
    settingsBackdrop.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => settingsBackdrop.classList.add('is-open')));
  }

  function closeSettingsModal() {
    settingsBackdrop.classList.remove('is-open');
    draft = null;
    setTimeout(() => {
      if (!settingsBackdrop.classList.contains('is-open')) {
        settingsBackdrop.hidden = true;
        // Resume AI / Blitz timer if modal interrupted active play
        if (!gameOver) {
          if (state.mode === 'ai' && currentTurn === 'p2' && !aiBusy) {
            aiBusy = true;
            renderHUD();
            clearTimeout(aiTimer);
            aiTimer = setTimeout(() => {
              const mv = pickAIMove();
              aiBusy = false;
              if (mv !== -1) makeMove(mv, true);
            }, 360);
          } else {
            startBlitzTimer();
          }
        }
      }
    }, 240);
  }

  function saveSettingsFromDraft() {
    if (!draft) return;
    const modeChanged = draft.mode !== state.mode;
    const starterChanged = draft.starter !== state.starter;
    const ruleChanged = draft.rule !== state.rule;
    const seriesChanged = Number(draft.seriesTarget) !== Number(state.seriesTarget);

    state.theme = draft.theme;
    state.texture = draft.texture;
    state.showHints = draft.showHints;
    state.rule = draft.rule;
    state.seriesTarget = Number(draft.seriesTarget) || 0;
    state.turnTimer = Number(draft.turnTimer) || 0;
    state.bgIntensity = draft.bgIntensity;
    state.soundPack = draft.soundPack;
    state.mode = draft.mode;
    state.difficulty = draft.difficulty;
    state.starter = draft.starter;
    state.names = {
      p1: draft.names.p1.trim() || 'Player 1',
      p2: draft.names.p2.trim() || (draft.mode === 'ai' ? 'AI Bot' : 'Player 2'),
    };
    state.icons = { ...draft.icons };
    state.colors = { ...draft.colors };
    saveState();

    SFX.save();
    closeSettingsModal();

    if (modeChanged || starterChanged || ruleChanged || seriesChanged) {
      startNewRound({ advanceRound: false, resetScores: seriesChanged || ruleChanged });
    } else {
      refreshMainScreen({ forceBoard: true });
      startBlitzTimer();
    }
    showToast('Changes saved!');
  }

  function switchSettingsTab(tabKey) {
    document.querySelectorAll('.sm-tab').forEach((t) => {
      const active = t.dataset.tab === tabKey;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.sm-pane').forEach((p) => {
      p.classList.toggle('is-active', p.dataset.pane === tabKey);
    });
  }

  // ---- Win Detection & White Beam ----
  function checkWinner(grid) {
    for (const pattern of WIN_PATTERNS) {
      const [a, b, c] = pattern;
      if (grid[a] && grid[a] === grid[b] && grid[b] === grid[c]) {
        return { winner: grid[a], pattern };
      }
    }
    return null;
  }

  function showWinBeam(pattern) {
    const centers = [50, 150, 250];
    const x1 = centers[pattern[0] % 3];
    const y1 = centers[Math.floor(pattern[0] / 3)];
    const x2 = centers[pattern[2] % 3];
    const y2 = centers[Math.floor(pattern[2] / 3)];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const pad = 20;
    const ux = dx / len;
    const uy = dy / len;
    const totalLen = len + pad * 2;

    winBeamSvg.classList.remove('is-active');
    [beamOuter, beamMid, beamCore].forEach((line) => {
      line.setAttribute('x1', x1 - ux * pad);
      line.setAttribute('y1', y1 - uy * pad);
      line.setAttribute('x2', x2 + ux * pad);
      line.setAttribute('y2', y2 + uy * pad);
      line.style.strokeDasharray = `${totalLen}`;
      line.style.strokeDashoffset = `${totalLen}`;
    });

    requestAnimationFrame(() => requestAnimationFrame(() => {
      winBeamSvg.classList.add('is-active');
      [beamOuter, beamMid, beamCore].forEach((line) => { line.style.strokeDashoffset = '0'; });
    }));
  }

  function hideWinBeam() {
    winBeamSvg.classList.remove('is-active');
    [beamOuter, beamMid, beamCore].forEach((line) => { line.style.strokeDashoffset = '0'; });
  }

  // ---- Victory / Draw / Champion Trophy Modal ----
  function openWinModal(result, moves, isChampion = false) {
    winModal.classList.toggle('is-champion', isChampion);
    if (result === 'draw') {
      winModal.style.setProperty('--modal-rgb', '148, 163, 184');
      winTag.textContent = 'DEADLOCK';
      winIcon.innerHTML = '<div class="modal-draw-emoji">🤝</div>';
      winTitle.textContent = "It's a Tie!";
      winSub.textContent = `Board filled in ${moves} moves`;
      winNext.textContent = 'Next Round →';
    } else if (isChampion) {
      winModal.style.setProperty('--modal-rgb', '255, 214, 10');
      winTag.textContent = `TOURNAMENT CHAMPION · FT${state.seriesTarget}`;
      winIcon.innerHTML = '<div class="champ-trophy">🏆</div>';
      winTitle.textContent = `${getName(state, result)} Reigns!`;
      winSub.textContent = `Won the series ${state.scores.p1} – ${state.scores.p2}`;
      winNext.textContent = 'Play New Series →';
    } else {
      const col = getColorObj(state.colors[result]);
      winModal.style.setProperty('--modal-rgb', col.rgb);
      winTag.textContent = state.rule === 'infinite' ? 'INFINITE VICTORY' : 'VICTORY';
      winIcon.innerHTML = renderNeonSVG(state.icons[result], col);
      winTitle.textContent = `${getName(state, result)} Wins!`;
      winSub.textContent = state.seriesTarget > 0
        ? `Series ${state.scores.p1}–${state.scores.p2} (First to ${state.seriesTarget}) · ${moves} moves`
        : `Clean win in ${moves} moves`;
      winNext.textContent = 'Next Round →';
    }
    winBackdrop.hidden = false;
    if (postRoundBar) postRoundBar.hidden = true;
    requestAnimationFrame(() => requestAnimationFrame(() => winBackdrop.classList.add('is-open')));
  }

  function closeWinModal({ showBar = true } = {}) {
    winBackdrop.classList.remove('is-open');
    clearTimeout(winTimer);
    winTimer = setTimeout(() => {
      if (!winBackdrop.classList.contains('is-open')) {
        winBackdrop.hidden = true;
        if (showBar && gameOver && postRoundBar) {
          postRoundBar.hidden = false;
        }
      }
    }, 240);
  }

  // ---- AI (Easy / Smart / Pro Minimax) ----
  function minimax(grid, depth, isMax) {
    const res = checkWinner(grid);
    if (res) return res.winner === 'p2' ? 10 - depth : depth - 10;
    if (grid.every(Boolean)) return 0;
    let best = isMax ? -Infinity : Infinity;
    for (let i = 0; i < 9; i++) {
      if (!grid[i]) {
        grid[i] = isMax ? 'p2' : 'p1';
        const sc = minimax(grid, depth + 1, !isMax);
        grid[i] = null;
        best = isMax ? Math.max(best, sc) : Math.min(best, sc);
      }
    }
    return best;
  }

  // ---- Blitz Turn Timer Engine ----
  function stopBlitzTimer() {
    clearInterval(blitzInterval);
    blitzInterval = null;
    if (blitzChip) {
      blitzChip.hidden = true;
      blitzChip.classList.remove('is-urgent');
    }
    if (duelBar) {
      duelBar.classList.remove('is-blitz', 'is-urgent');
    }
    if (duelBarFill) {
      duelBarFill.style.transform = '';
    }
  }

  function startBlitzTimer() {
    stopBlitzTimer();
    const limitSec = Number(state.turnTimer) || 0;
    if (limitSec <= 0 || gameOver || !settingsBackdrop.hidden || !winBackdrop.hidden) return;
    if (state.mode === 'ai' && currentTurn === 'p2') return; // AI replies immediately

    blitzRemainingMs = limitSec * 1000;
    blitzLastSec = limitSec;
    blitzChip.hidden = false;
    blitzTime.textContent = String(limitSec);
    duelBar.classList.add('is-blitz');
    duelBarFill.style.transform = 'scaleX(1)';

    const startTs = performance.now();
    const totalMs = limitSec * 1000;
    blitzInterval = setInterval(() => {
      if (gameOver || !settingsBackdrop.hidden || !winBackdrop.hidden) {
        stopBlitzTimer();
        return;
      }
      const elapsed = performance.now() - startTs;
      blitzRemainingMs = Math.max(0, totalMs - elapsed);
      const secLeft = Math.ceil(blitzRemainingMs / 1000);
      const frac = blitzRemainingMs / totalMs;

      blitzTime.textContent = String(secLeft);
      duelBarFill.style.transform = `scaleX(${frac.toFixed(3)})`;

      const urgent = blitzRemainingMs <= 3000;
      blitzChip.classList.toggle('is-urgent', urgent);
      duelBar.classList.toggle('is-urgent', urgent);

      if (secLeft !== blitzLastSec && secLeft > 0 && secLeft <= 3) {
        SFX.tick();
      }
      blitzLastSec = secLeft;

      if (blitzRemainingMs <= 0) {
        stopBlitzTimer();
        const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
        if (empty.length > 0 && !gameOver) {
          const randIdx = empty[Math.floor(Math.random() * empty.length)];
          showToast(`Time up! Auto-played cell ${randIdx + 1}`);
          makeMove(randIdx, false);
        }
      }
    }, 80);
  }

  function pickAIMove() {
    const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
    if (empty.length === 0) return -1;

    // Infinite Mode AI: checks immediate win/block accounting for vanishing oldest mark!
    if (state.rule === 'infinite') {
      const simulate = (player, idx) => {
        const c = [...board];
        if (queues[player].length >= 3) c[queues[player][0]] = null;
        c[idx] = player;
        return checkWinner(c);
      };
      if (state.difficulty !== 'easy') {
        for (const idx of empty) { if (simulate('p2', idx)) return idx; }
        for (const idx of empty) { if (simulate('p1', idx)) return idx; }
      }
      if (state.difficulty === 'hard' && board[4] === null) return 4;
      return empty[Math.floor(Math.random() * empty.length)];
    }

    if (state.difficulty === 'easy') return empty[Math.floor(Math.random() * empty.length)];
    if (state.difficulty === 'smart' && Math.random() < 0.28) {
      for (const idx of empty) { const c = [...board]; c[idx] = 'p2'; if (checkWinner(c)) return idx; }
      for (const idx of empty) { const c = [...board]; c[idx] = 'p1'; if (checkWinner(c)) return idx; }
      return empty[Math.floor(Math.random() * empty.length)];
    }
    let bestScore = -Infinity;
    let bestMoves = [];
    for (const idx of empty) {
      const c = [...board]; c[idx] = 'p2';
      const sc = minimax(c, 0, false);
      if (sc > bestScore) { bestScore = sc; bestMoves = [idx]; }
      else if (sc === bestScore) bestMoves.push(idx);
    }
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  // ---- Core Gameplay ----
  function makeMove(index, fromAI = false) {
    if (gameOver || board[index] !== null) return;
    if (!settingsBackdrop.hidden || !winBackdrop.hidden) return;
    if (aiBusy && !fromAI) return;

    stopBlitzTimer();
    const player = currentTurn;
    let removedEntry = null;

    // Infinite 3-Mark Twist: placing 4th mark smoothly vanishes oldest mark!
    if (state.rule === 'infinite' && queues[player].length >= 3) {
      const oldIdx = queues[player].shift();
      removedEntry = { index: oldIdx, player };
      board[oldIdx] = null;
      const oldBox = boxes[oldIdx];
      const oldCol = getColorObj(state.colors[player]);
      const ghostVanish = renderNeonSVG(state.icons[player], oldCol);
      oldBox.classList.remove('is-p1', 'is-p2', 'is-expiring', 'is-just-placed');
      oldBox.disabled = false;
      oldBox.innerHTML = `<span class="mark-vanish" aria-hidden="true">${ghostVanish}</span>`;
      SFX.vanish();
      setTimeout(() => {
        if (board[oldIdx] === null) {
          const hintHTML = gameOver ? '' : `<span class="key-hint" aria-hidden="true">${oldIdx + 1}</span>`;
          oldBox.innerHTML = gameOver
            ? ''
            : `${hintHTML}<span class="ghost-wrap">${renderNeonSVG(state.icons[currentTurn], getColorObj(state.colors[currentTurn]))}</span>`;
        }
      }, 340);
    }

    board[index] = player;
    queues[player].push(index);
    moveStack.push({ index, player, removed: removedEntry });

    const box = boxes[index];
    const col = getColorObj(state.colors[player]);
    box.classList.add(`is-${player}`, 'is-just-placed');
    box.disabled = true;
    box.innerHTML = `<span class="cell-ripple" aria-hidden="true"></span><span class="neon-mark is-fresh">${renderNeonSVG(state.icons[player], col, { animate: true })}</span>`;
    box.setAttribute('aria-label', `Cell ${index + 1}, ${getName(state, player)}`);
    setTimeout(() => {
      box.classList.remove('is-just-placed');
    }, 620);

    SFX.place(player);
    const rect = box.getBoundingClientRect();
    burstSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, col.hex, 16);

    const outcome = checkWinner(board);
    if (outcome) {
      gameOver = true;
      roundResult = outcome.winner;
      aiBusy = false;
      const moves = moveStack.length;

      state.scores[outcome.winner]++;
      state.finishedRounds++;
      state.totalMovesPlayed += moves;
      if (!state.fastestWin || moves < state.fastestWin) state.fastestWin = moves;

      if (state.streak.player === outcome.winner) state.streak.count++;
      else state.streak = { player: outcome.winner, count: 1 };
      if (state.streak.count > state.bestStreak.count) {
        state.bestStreak = { player: outcome.winner, name: getName(state, outcome.winner), count: state.streak.count };
      }

      const isChamp = state.seriesTarget > 0 && state.scores[outcome.winner] >= state.seriesTarget;
      championWinner = isChamp ? outcome.winner : null;

      state.history.unshift({
        winner: outcome.winner,
        winnerName: getName(state, outcome.winner),
        winnerIcon: state.icons[outcome.winner],
        winnerColor: state.colors[outcome.winner],
        moves,
        mode: state.mode,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      state.history = state.history.slice(0, 25);
      saveState();

      boardShell.classList.add('has-winner');
      boxes.forEach((b) => b.classList.remove('is-expiring'));
      outcome.pattern.forEach((i) => boxes[i].classList.add('is-winner'));
      boxes.forEach((b) => (b.disabled = true));
      showWinBeam(outcome.pattern);

      if (isChamp) {
        SFX.champion();
        burstConfetti('#ffd60a');
        setTimeout(() => burstConfetti(getColorObj(state.colors[outcome.winner]).hex), 240);
      } else {
        SFX.win();
        burstConfetti(getColorObj(state.colors[outcome.winner]).hex);
      }
      renderHUD();

      clearTimeout(winTimer);
      winTimer = setTimeout(() => openWinModal(outcome.winner, moves, isChamp), 650);
      return;
    }

    if (state.rule !== 'infinite' && board.every(Boolean)) {
      gameOver = true;
      roundResult = 'draw';
      championWinner = null;
      aiBusy = false;
      const moves = moveStack.length;
      state.scores.draw++;
      state.finishedRounds++;
      state.totalMovesPlayed += moves;
      state.streak = { player: null, count: 0 };
      state.history.unshift({
        winner: 'draw',
        winnerName: 'Draw',
        moves,
        mode: state.mode,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      state.history = state.history.slice(0, 25);
      saveState();
      SFX.draw();
      renderHUD();
      clearTimeout(winTimer);
      winTimer = setTimeout(() => openWinModal('draw', moves, false), 480);
      return;
    }

    currentTurn = player === 'p1' ? 'p2' : 'p1';
    renderBoard();
    renderHUD();

    if (state.mode === 'ai' && currentTurn === 'p2') {
      aiBusy = true;
      renderHUD();
      clearTimeout(aiTimer);
      aiTimer = setTimeout(() => {
        const mv = pickAIMove();
        aiBusy = false;
        if (mv !== -1) makeMove(mv, true);
      }, 360);
    } else {
      startBlitzTimer();
    }
  }

  function startNewRound({ advanceRound = true, resetScores = false } = {}) {
    clearTimeout(aiTimer);
    clearTimeout(winTimer);
    stopBlitzTimer();
    aiBusy = false;
    closeWinModal({ showBar: false });
    if (postRoundBar) postRoundBar.hidden = true;
    hideWinBeam();

    board = Array(9).fill(null);
    queues = { p1: [], p2: [] };
    moveStack = [];
    gameOver = false;
    roundResult = null;
    championWinner = null;
    boardShell.classList.remove('has-winner', 'is-draw', 'is-ai-thinking');
    boxes.forEach((b) => b.classList.remove('is-winner', 'is-p1', 'is-p2', 'is-expiring'));

    if (resetScores) {
      state.scores = { p1: 0, p2: 0, draw: 0 };
      state.round = 1;
      state.streak = { player: null, count: 0 };
      state.lastRoundStarter = state.starter === 'p2' ? 'p2' : 'p1';
      currentTurn = state.lastRoundStarter;
    } else {
      if (advanceRound) state.round++;
      if (state.starter === 'p2') currentTurn = 'p2';
      else if (state.starter === 'alt') {
        state.lastRoundStarter = state.lastRoundStarter === 'p1' ? 'p2' : 'p1';
        currentTurn = state.lastRoundStarter;
      } else {
        state.lastRoundStarter = 'p1';
        currentTurn = 'p1';
      }
    }

    saveState();
    refreshMainScreen();

    if (state.mode === 'ai' && currentTurn === 'p2') {
      aiBusy = true;
      renderHUD();
      aiTimer = setTimeout(() => {
        const mv = pickAIMove();
        aiBusy = false;
        if (mv !== -1) makeMove(mv, true);
      }, 360);
    } else {
      startBlitzTimer();
    }
  }

  function undoLastMove() {
    if (gameOver || moveStack.length === 0) return;
    clearTimeout(aiTimer);
    stopBlitzTimer();
    aiBusy = false;
    SFX.undo();
    const steps = state.mode === 'ai' && moveStack.length >= 2 && moveStack[moveStack.length - 1].player === 'p2' ? 2 : 1;
    for (let s = 0; s < steps; s++) {
      const last = moveStack.pop();
      if (!last) break;
      board[last.index] = null;
      queues[last.player] = queues[last.player].filter((idx) => idx !== last.index);
      if (last.removed) {
        board[last.removed.index] = last.removed.player;
        queues[last.removed.player].unshift(last.removed.index);
      }
      currentTurn = last.player;
    }
    renderBoard({ force: true });
    renderHUD();
    startBlitzTimer();
  }

  function triggerNewMatch() {
    const alreadyFresh =
      state.scores.p1 === 0 &&
      state.scores.p2 === 0 &&
      state.scores.draw === 0 &&
      state.round === 1 &&
      moveStack.length === 0 &&
      !gameOver;

    if (alreadyFresh) {
      SFX.click();
      showToast('Already a fresh match!');
      return;
    }
    SFX.save();
    startNewRound({ advanceRound: false, resetScores: true });
    showToast('New match started — scores reset!');
  }

  let factoryConfirmArmed = false;
  let factoryResetTimer = null;

  function triggerFactoryReset() {
    if (!factoryConfirmArmed) {
      factoryConfirmArmed = true;
      btnFactoryReset.textContent = 'Confirm Reset?';
      clearTimeout(factoryResetTimer);
      factoryResetTimer = setTimeout(() => {
        factoryConfirmArmed = false;
        btnFactoryReset.textContent = 'Factory Reset';
      }, 3200);
      return;
    }
    clearTimeout(factoryResetTimer);
    factoryConfirmArmed = false;
    btnFactoryReset.textContent = 'Factory Reset';
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    state = structuredClone(defaultState);
    saveState();
    draft = makeDraftFromState();
    draftSnapshot = JSON.stringify(draft);
    startNewRound({ advanceRound: false, resetScores: true });
    renderDraftUI();
    renderStatsPane();
    closeSettingsModal();
    SFX.save();
    showToast('Everything reset to default!');
  }

  // ---- Event Listeners ----
  boxes.forEach((box, idx) => box.addEventListener('click', () => makeMove(idx, false)));

  soundBtn.addEventListener('click', () => {
    state.sound = !state.sound;
    soundBtn.setAttribute('aria-pressed', String(state.sound));
    saveState();
    if (state.sound) SFX.click();
  });

  openSettingsBtn.addEventListener('click', () => openSettingsModal('match'));
  settingsClose.addEventListener('click', closeSettingsModal);
  settingsCancel.addEventListener('click', closeSettingsModal);
  settingsSave.addEventListener('click', saveSettingsFromDraft);
  settingsBackdrop.addEventListener('click', (e) => {
    if (e.target === settingsBackdrop) closeSettingsModal();
  });

  document.querySelectorAll('.sm-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      SFX.click();
      switchSettingsTab(tab.dataset.tab);
      if (tab.dataset.tab === 'stats') renderStatsPane();
    });
  });

  // Draft controls inside Settings Popup
  draftNameP1.addEventListener('input', () => {
    if (!draft) return;
    draft.names.p1 = draftNameP1.value;
    draftPreviewLblP1.textContent = getName(draft, 'p1');
    editTabP1.textContent = getName(draft, 'p1');
    updateDirtyIndicator();
  });
  draftNameP2.addEventListener('input', () => {
    if (!draft) return;
    draft.names.p2 = draftNameP2.value;
    draftPreviewLblP2.textContent = getName(draft, 'p2');
    editTabP2.textContent = getName(draft, 'p2');
    updateDirtyIndicator();
  });

  document.querySelectorAll('[data-draft-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!draft) return;
      SFX.click();
      draft.mode = btn.dataset.draftMode;
      if (draft.mode === 'ai' && (draft.names.p2 === 'Player 2' || !draft.names.p2.trim())) {
        draft.names.p2 = 'AI Bot';
      } else if (draft.mode === 'pvp' && draft.names.p2 === 'AI Bot') {
        draft.names.p2 = 'Player 2';
      }
      renderDraftUI();
    });
  });

  document.querySelectorAll('[data-draft-diff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!draft) return;
      SFX.click();
      draft.difficulty = btn.dataset.draftDiff;
      renderDraftUI();
    });
  });

  document.querySelectorAll('[data-draft-starter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!draft) return;
      SFX.click();
      draft.starter = btn.dataset.draftStarter;
      renderDraftUI();
    });
  });

  document.querySelectorAll('[data-draft-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!draft) return;
      const key = btn.dataset.draftTheme;
      if (!THEMES[key]) return;
      SFX.click();
      draft.theme = key;
      draft.colors.p1 = THEMES[key].p1;
      draft.colors.p2 = THEMES[key].p2;
      renderDraftUI();
    });
  });

  document.querySelectorAll('[data-draft-texture]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!draft) return;
      SFX.click();
      draft.texture = btn.dataset.draftTexture;
      renderDraftUI();
    });
  });

  document.querySelectorAll('[data-draft-rule]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!draft) return;
      SFX.click();
      draft.rule = btn.dataset.draftRule;
      renderDraftUI();
    });
  });

  document.querySelectorAll('[data-draft-series]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!draft) return;
      SFX.click();
      draft.seriesTarget = Number(btn.dataset.draftSeries) || 0;
      renderDraftUI();
    });
  });

  document.querySelectorAll('[data-draft-timer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!draft) return;
      SFX.click();
      draft.turnTimer = Number(btn.dataset.draftTimer) || 0;
      renderDraftUI();
    });
  });

  document.querySelectorAll('[data-draft-bg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!draft) return;
      SFX.click();
      draft.bgIntensity = btn.dataset.draftBg;
      renderDraftUI();
    });
  });

  document.querySelectorAll('[data-draft-sfx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!draft) return;
      draft.soundPack = btn.dataset.draftSfx;
      // Play live preview chime using the selected pack
      const prevPack = state.soundPack;
      state.soundPack = draft.soundPack;
      SFX.place('p1');
      state.soundPack = prevPack;
      renderDraftUI();
    });
  });

  if (draftHintsToggle) {
    draftHintsToggle.addEventListener('click', () => {
      if (!draft) return;
      SFX.click();
      draft.showHints = !draft.showHints;
      renderDraftUI();
    });
  }

  editTabP1.addEventListener('click', () => { SFX.click(); editingPlayer = 'p1'; renderDraftUI(); });
  editTabP2.addEventListener('click', () => { SFX.click(); editingPlayer = 'p2'; renderDraftUI(); });

  btnSwapDraft.addEventListener('click', () => {
    if (!draft) return;
    SFX.click();
    [draft.icons.p1, draft.icons.p2] = [draft.icons.p2, draft.icons.p1];
    [draft.colors.p1, draft.colors.p2] = [draft.colors.p2, draft.colors.p1];
    renderDraftUI();
  });

  btnResetScores.addEventListener('click', () => {
    SFX.click();
    startNewRound({ advanceRound: false, resetScores: true });
    renderStatsPane();
    showToast('Match scores reset to 0–0–0');
  });

  btnFactoryReset.addEventListener('click', triggerFactoryReset);

  btnNewMatch.addEventListener('click', triggerNewMatch);

  btnClearHistory.addEventListener('click', () => {
    SFX.click();
    state.history = [];
    state.bestStreak = { player: null, name: '', count: 0 };
    state.fastestWin = null;
    state.totalMovesPlayed = 0;
    state.finishedRounds = 0;
    saveState();
    renderStatsPane();
    showToast('Match log cleared');
  });

  btnUndo.addEventListener('click', undoLastMove);
  btnRefresh.addEventListener('click', () => {
    SFX.click();
    const wasFinished = gameOver;
    startNewRound({ advanceRound: wasFinished, resetScores: false });
    showToast(wasFinished ? 'Next round started!' : 'Board cleared');
  });

  // X button on win/draw modal directly starts Next Round (or New Series if Champion!)
  winClose.addEventListener('click', () => {
    SFX.click();
    if (championWinner) startNewRound({ advanceRound: false, resetScores: true });
    else startNewRound({ advanceRound: true, resetScores: false });
  });
  // View Board closes modal so player can inspect final board, revealing sidebar actions
  winView.addEventListener('click', () => closeWinModal({ showBar: true }));
  winNewMatch.addEventListener('click', () => {
    SFX.click();
    startNewRound({ advanceRound: false, resetScores: true });
    showToast('New match started!');
  });
  winNext.addEventListener('click', () => {
    SFX.click();
    if (championWinner) {
      startNewRound({ advanceRound: false, resetScores: true });
      showToast('New tournament started!');
    } else {
      startNewRound({ advanceRound: true, resetScores: false });
    }
  });
  sideNewMatch.addEventListener('click', () => {
    SFX.click();
    startNewRound({ advanceRound: false, resetScores: true });
    showToast('New match started!');
  });
  sideNextRound.addEventListener('click', () => {
    SFX.click();
    if (championWinner) startNewRound({ advanceRound: false, resetScores: true });
    else startNewRound({ advanceRound: true, resetScores: false });
  });
  winBackdrop.addEventListener('click', (e) => {
    if (e.target === winBackdrop) closeWinModal({ showBar: true });
  });

  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (!settingsBackdrop.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeSettingsModal(); }
      return;
    }
    if (!winBackdrop.hidden) {
      if (e.key === 'Enter') { e.preventDefault(); winNext.click(); }
      else if (e.key === 'Escape') { e.preventDefault(); closeWinModal(); }
      return;
    }

    if (e.key >= '1' && e.key <= '9') makeMove(parseInt(e.key, 10) - 1, false);
    else if (e.key.toLowerCase() === 'r') {
      SFX.click();
      const wasFinished = gameOver;
      startNewRound({ advanceRound: wasFinished, resetScores: false });
      showToast(wasFinished ? 'Next round started!' : 'Board cleared');
    }
    else if (e.key.toLowerCase() === 'n') triggerNewMatch();
    else if (e.key.toLowerCase() === 'z') undoLastMove();
    else if (e.key.toLowerCase() === 's') openSettingsModal('match');
  });

  // ---- Animated Background Canvas (Vibrant Floating Neon O, X, Stars & Streaks) ----
  let bgGlyphs = [];
  let bgStreaks = [];
  let bgW = 0;
  let bgH = 0;
  let bgStreakTimer = 0;

  function resizeBgCanvas() {
    if (!bgCanvas || !bgCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    bgW = window.innerWidth;
    bgH = window.innerHeight;
    bgCanvas.width = Math.floor(bgW * dpr);
    bgCanvas.height = Math.floor(bgH * dpr);
    bgCanvas.style.width = `${bgW}px`;
    bgCanvas.style.height = `${bgH}px`;
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initBgGlyphs() {
    bgGlyphs = [];
    const count = Math.min(34, Math.max(18, Math.floor((window.innerWidth * window.innerHeight) / 36000)));
    for (let i = 0; i < count; i++) {
      const kind = i % 4 === 0 ? 'spark' : i % 2 === 0 ? 'o' : 'x';
      bgGlyphs.push({
        kind,
        owner: i % 2 === 0 ? 'p1' : 'p2',
        x: Math.random() * (bgW || window.innerWidth),
        y: Math.random() * (bgH || window.innerHeight),
        size: kind === 'spark' ? Math.random() * 6 + 3.5 : Math.random() * 24 + 16,
        vy: -(Math.random() * 0.62 + 0.25),
        vx: (Math.random() - 0.5) * 0.3,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.012,
        alpha: Math.random() * 0.32 + 0.16,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  function drawBgFrame(ts) {
    if (!bgCtx || state.bgIntensity === 'static') {
      bgRafId = null;
      return;
    }
    bgCtx.clearRect(0, 0, bgW, bgH);

    const c1 = getColorObj(state.colors.p1);
    const c2 = getColorObj(state.colors.p2);
    const subtleScale = state.bgIntensity === 'subtle' ? 0.48 : 1;

    // Floating Neon Glyphs (X, O, Sparkles)
    for (let i = 0; i < bgGlyphs.length; i++) {
      const g = bgGlyphs[i];
      g.y += g.vy * subtleScale;
      g.x += (g.vx + Math.sin(ts * 0.0009 + g.swayPhase) * 0.24) * subtleScale;
      g.rot += g.vRot * subtleScale;

      if (g.y < -48) {
        g.y = bgH + 48;
        g.x = Math.random() * bgW;
      }
      if (g.x < -48) g.x = bgW + 48;
      if (g.x > bgW + 48) g.x = -48;

      const col = g.owner === 'p1' ? c1 : c2;
      bgCtx.save();
      bgCtx.translate(g.x, g.y);
      bgCtx.rotate(g.rot);
      bgCtx.globalAlpha = g.alpha * (state.bgIntensity === 'subtle' ? 0.55 : 1);
      bgCtx.strokeStyle = col.hex;
      bgCtx.fillStyle = col.core;
      bgCtx.shadowColor = col.hex;
      bgCtx.shadowBlur = state.bgIntensity === 'subtle' ? 8 : 18;
      bgCtx.lineWidth = Math.max(2.4, g.size * 0.15);
      bgCtx.lineCap = 'round';

      if (g.kind === 'o') {
        bgCtx.beginPath();
        bgCtx.arc(0, 0, g.size * 0.5, 0, Math.PI * 2);
        bgCtx.stroke();
      } else if (g.kind === 'x') {
        const s = g.size * 0.42;
        bgCtx.beginPath();
        bgCtx.moveTo(-s, -s);
        bgCtx.lineTo(s, s);
        bgCtx.moveTo(s, -s);
        bgCtx.lineTo(-s, s);
        bgCtx.stroke();
      } else {
        const r = g.size;
        bgCtx.beginPath();
        bgCtx.moveTo(0, -r);
        bgCtx.lineTo(r * 0.24, -r * 0.24);
        bgCtx.lineTo(r, 0);
        bgCtx.lineTo(r * 0.24, r * 0.24);
        bgCtx.lineTo(0, r);
        bgCtx.lineTo(-r * 0.24, r * 0.24);
        bgCtx.lineTo(-r, 0);
        bgCtx.lineTo(-r * 0.24, -r * 0.24);
        bgCtx.closePath();
        bgCtx.fill();
      }
      bgCtx.restore();
    }

    // Crisp Neon Shooting Streaks (only on High intensity)
    if (state.bgIntensity !== 'subtle') {
      bgStreakTimer += 1;
      if (bgStreakTimer > 95 && bgStreaks.length < 4) {
        bgStreakTimer = 0;
        const isP1 = Math.random() > 0.5;
        bgStreaks.push({
          x: Math.random() * bgW * 0.68,
          y: Math.random() * bgH * 0.48,
          len: Math.random() * 140 + 90,
          spd: Math.random() * 6.5 + 5,
          angle: 0.4 + (Math.random() - 0.5) * 0.16,
          color: isP1 ? c1.hex : c2.hex,
          life: 1,
        });
      }

      for (let i = bgStreaks.length - 1; i >= 0; i--) {
        const s = bgStreaks[i];
        s.x += Math.cos(s.angle) * s.spd;
        s.y += Math.sin(s.angle) * s.spd;
        s.life -= 0.013;
        if (s.life <= 0) {
          bgStreaks.splice(i, 1);
          continue;
        }
        const ex = s.x - Math.cos(s.angle) * s.len;
        const ey = s.y - Math.sin(s.angle) * s.len;
        const grad = bgCtx.createLinearGradient(s.x, s.y, ex, ey);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.28, s.color);
        grad.addColorStop(1, 'transparent');

        bgCtx.save();
        bgCtx.globalAlpha = Math.max(0, s.life * 0.72);
        bgCtx.strokeStyle = grad;
        bgCtx.lineWidth = 2.6;
        bgCtx.lineCap = 'round';
        bgCtx.beginPath();
        bgCtx.moveTo(s.x, s.y);
        bgCtx.lineTo(ex, ey);
        bgCtx.stroke();
        bgCtx.restore();
      }
    }

    bgRafId = requestAnimationFrame(drawBgFrame);
  }

  function syncBgAnimationLoop() {
    if (!bgCtx) return;
    if (state.bgIntensity === 'static') {
      if (bgRafId !== null) {
        cancelAnimationFrame(bgRafId);
        bgRafId = null;
      }
      bgCtx.clearRect(0, 0, bgW, bgH);
    } else if (bgRafId === null) {
      bgRafId = requestAnimationFrame(drawBgFrame);
    }
  }

  window.addEventListener('resize', () => {
    resizeCanvas();
    resizeBgCanvas();
    initBgGlyphs();
  });

  // ---- Init ----
  resizeCanvas();
  resizeBgCanvas();
  initBgGlyphs();
  refreshMainScreen();
  startBlitzTimer();
  syncBgAnimationLoop();
})();
