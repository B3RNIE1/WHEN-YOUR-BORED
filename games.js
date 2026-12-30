// ==========================================
// NAVIGATION & AUDIO ENGINE
// ==========================================
let activeCleanup = null;
const AudioContextClass = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContextClass();

function playTone(freq, type = 'sine', duration = 0.15, vol = 0.2) {
  try {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    closeGame();
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.game-grid').forEach(g => g.classList.remove('active'));
    btn.classList.add('active');
    const targetGrid = document.getElementById('grid-' + btn.dataset.mode);
    if (targetGrid) targetGrid.classList.add('active');
  });
});

function openGame(gameId) {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  document.getElementById('menu-view').classList.add('hidden');
  document.getElementById('arena-view').classList.remove('hidden');
  document.getElementById('arena-extra').innerHTML = '';
  const stage = document.getElementById('game-stage');
  stage.innerHTML = '';

  const titles = {
    'block-smash': 'BLOCK SMASH',
    'mini-sonic': 'MINI SONIC',
    'beat-maker': 'BEAT MAKER',
    'sliding-puzzle': 'SLIDING PUZZLE',
    'liars-button': "LIAR'S BUTTON",
    'dont-flinch': 'DONT FLINCH',
    'chess-2p': 'CHESS (2 PLAYER)',
    'tug-of-war': 'TUG-OF-WAR',
    'mind-reader': 'MIND READER',
    'blind-stopwatch': 'BLIND STOPWATCH',
    'chess-ai': 'CHESS (VS AI)',
    'copycat': 'COPYCAT',
    'rps-mind': 'RPS: MIND GAMES',
    'interrogator': 'THE INTERROGATOR'
  };
  document.getElementById('arena-title').textContent = titles[gameId] || 'GAME';

  const launchers = {
    'block-smash': initBlockSmash,
    'mini-sonic': initMiniSonic,
    'beat-maker': initBeatMaker,
    'sliding-puzzle': initSlidingPuzzle,
    'liars-button': initLiarsButton,
    'dont-flinch': initDontFlinch,
    'chess-2p': () => initChess(false),
    'tug-of-war': initTugOfWar,
    'mind-reader': initMindReader,
    'blind-stopwatch': initBlindStopwatch,
    'chess-ai': () => initChess(true),
    'copycat': initCopycat,
    'rps-mind': initRpsMindGames,
    'interrogator': initInterrogator
  };

  if (launchers[gameId]) launchers[gameId](stage);
}

function closeGame() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  document.getElementById('arena-view').classList.add('hidden');
  document.getElementById('menu-view').classList.remove('hidden');
}

// ==========================================
// 1. BLOCK SMASH (Guaranteed Solvable Sets)
// ==========================================
function initBlockSmash(stage) {
  const SHAPES = [
    [[1]], [[1, 1]], [[1], [1]], [[1, 1, 1]], [[1], [1], [1]],
    [[1, 1], [1, 1]], [[1, 1, 1], [0, 1, 0]], [[1, 0], [1, 1]],
    [[0, 1], [1, 1]], [[1, 1, 1, 1]], [[1], [1], [1], [1]]
  ];

  let grid = Array.from({ length: 8 }, () => Array(8).fill(0));
  let score = 0;
  let tray = [];
  let selectedIdx = 0;

  stage.innerHTML = `
    <div class="status-banner" id="bs-status">Score: 0 — Select a piece below, then click the board.</div>
    <div class="bs-board" id="bs-board"></div>
    <div class="bs-tray" id="bs-tray"></div>
    <div class="controls-row"><button class="grey-btn" id="bs-reset">NEW BOARD</button></div>
  `;

  function canPlace(board, shape, r, c) {
    for (let i = 0; i < shape.length; i++) {
      for (let j = 0; j < shape[0].length; j++) {
        if (shape[i][j]) {
          if (r + i >= 8 || c + j >= 8 || board[r + i][c + j]) return false;
        }
      }
    }
    return true;
  }

  function applyPlace(board, shape, r, c) {
    const copy = board.map(row => [...row]);
    for (let i = 0; i < shape.length; i++) {
      for (let j = 0; j < shape[0].length; j++) {
        if (shape[i][j]) copy[r + i][c + j] = 1;
      }
    }
    let fullRows = [], fullCols = [];
    for (let r2 = 0; r2 < 8; r2++) if (copy[r2].every(v => v === 1)) fullRows.push(r2);
    for (let c2 = 0; c2 < 8; c2++) if (copy.every(row => row[c2] === 1)) fullCols.push(c2);
    fullRows.forEach(r2 => copy[r2].fill(0));
    fullCols.forEach(c2 => copy.forEach(row => (row[c2] = 0)));
    return { board: copy, cleared: fullRows.length + fullCols.length };
  }

  function generateSolvableSet() {
    let simBoard = grid.map(r => [...r]);
    const chosen = [];
    for (let k = 0; k < 3; k++) {
      const shuffled = [...SHAPES].sort(() => Math.random() - 0.5);
      let found = false;
      for (const s of shuffled) {
        const placements = [];
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            if (canPlace(simBoard, s, r, c)) placements.push({ r, c });
          }
        }
        if (placements.length > 0) {
          const pick = placements[Math.floor(Math.random() * placements.length)];
          simBoard = applyPlace(simBoard, s, pick.r, pick.c).board;
          chosen.push(s);
          found = true;
          break;
        }
      }
      if (!found) chosen.push([[1]]);
    }
    tray = chosen;
    selectedIdx = 0;
  }

  function render() {
    const boardEl = document.getElementById('bs-board');
    boardEl.innerHTML = '';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = document.createElement('div');
        cell.className = 'bs-cell' + (grid[r][c] ? ' filled' : '');
        cell.onclick = () => {
          const piece = tray[selectedIdx];
          if (!piece || !canPlace(grid, piece, r, c)) return;
          const res = applyPlace(grid, piece, r, c);
          grid = res.board;
          score += 10 + res.cleared * 50;
          playTone(res.cleared > 0 ? 520 : 280, 'triangle', 0.15);
          tray[selectedIdx] = null;
          if (tray.every(p => p === null)) generateSolvableSet();
          else selectedIdx = tray.findIndex(p => p !== null);
          document.getElementById('bs-status').textContent = 'Score: ' + score;
          render();
        };
        boardEl.appendChild(cell);
      }
    }

    const trayEl = document.getElementById('bs-tray');
    trayEl.innerHTML = '';
    tray.forEach((shape, idx) => {
      if (!shape) return;
      const pEl = document.createElement('div');
      pEl.className = 'bs-piece' + (idx === selectedIdx ? ' selected' : '');
      pEl.style.gridTemplateColumns = 'repeat(' + shape[0].length + ', 20px)';
      shape.forEach(row =>
        row.forEach(v => {
          const m = document.createElement('div');
          m.className = 'bs-mini' + (v ? ' on' : '');
          pEl.appendChild(m);
        })
      );
      pEl.onclick = () => {
        selectedIdx = idx;
        render();
      };
      trayEl.appendChild(pEl);
    });
  }

  document.getElementById('bs-reset').onclick = () => {
    grid = Array.from({ length: 8 }, () => Array(8).fill(0));
    score = 0;
    document.getElementById('bs-status').textContent = 'Score: 0';
    generateSolvableSet();
    render();
  };

  generateSolvableSet();
  render();
}

// ==========================================
// 2. MINI SONIC
// ==========================================
function initMiniSonic(stage) {
  stage.innerHTML = `
    <div class="status-banner" id="sonic-hud">Rings: 0 | Arrows / WASD to Move & Jump</div>
    <canvas id="sonic-canvas" width="760" height="320"></canvas>
    <div class="controls-row"><button class="grey-btn" id="sonic-restart">RESTART LEVEL</button></div>
  `;
  const canvas = document.getElementById('sonic-canvas');
  const ctx = canvas.getContext('2d');

  let player, rings, enemies, platforms, goalX, keys, animId, won;

  function resetLevel() {
    player = { x: 60, y: 200, vx: 0, vy: 0, r: 16, grounded: false, ringCount: 0, spin: 0 };
    keys = {};
    won = false;
    goalX = 2500;
    platforms = [
      { x: 0, y: 270, w: 700, h: 50 },
      { x: 760, y: 240, w: 320, h: 80 },
      { x: 1140, y: 190, w: 260, h: 130 },
      { x: 1460, y: 270, w: 500, h: 50 },
      { x: 1620, y: 160, w: 180, h: 20 },
      { x: 2020, y: 270, w: 650, h: 50 }
    ];
    rings = [];
    for (let i = 180; i < 2400; i += 85) {
      rings.push({ x: i, y: i % 170 === 0 ? 120 : 210, collected: false });
    }
    enemies = [
      { x: 480, y: 252, minX: 350, maxX: 620, vx: 2, alive: true },
      { x: 920, y: 222, minX: 780, maxX: 1040, vx: -2.2, alive: true },
      { x: 1720, y: 252, minX: 1500, maxX: 1900, vx: 2.5, alive: true }
    ];
  }

  const onKeyDown = e => {
    keys[e.code] = true;
    if (['Space', 'ArrowUp', 'KeyW'].includes(e.code) && player.grounded) {
      player.vy = -12.5;
      player.grounded = false;
      playTone(440, 'square', 0.12);
    }
  };
  const onKeyUp = e => (keys[e.code] = false);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  document.getElementById('sonic-restart').onclick = resetLevel;

  function loop() {
    if (keys['ArrowRight'] || keys['KeyD']) player.vx = Math.min(player.vx + 0.55, 8.5);
    else if (keys['ArrowLeft'] || keys['KeyA']) player.vx = Math.max(player.vx - 0.55, -8.5);
    else player.vx *= 0.88;

    player.vy += 0.6;
    player.x += player.vx;
    player.y += player.vy;
    player.spin += player.vx * 0.15;
    player.grounded = false;

    platforms.forEach(p => {
      if (
        player.x + player.r > p.x &&
        player.x - player.r < p.x + p.w &&
        player.y + player.r >= p.y &&
        player.y + player.r <= p.y + 22 &&
        player.vy >= 0
      ) {
        player.y = p.y - player.r;
        player.vy = 0;
        player.grounded = true;
      }
    });

    if (player.y > 380) resetLevel();

    rings.forEach(rg => {
      if (!rg.collected && Math.hypot(player.x - rg.x, player.y - rg.y) < 26) {
        rg.collected = true;
        player.ringCount++;
        playTone(880, 'sine', 0.08);
      }
    });

    enemies.forEach(en => {
      if (!en.alive) return;
      en.x += en.vx;
      if (en.x < en.minX || en.x > en.maxX) en.vx *= -1;
      if (Math.hypot(player.x - en.x, player.y - en.y) < 28) {
        if (!player.grounded && player.vy > 0) {
          en.alive = false;
          player.vy = -9;
          playTone(220, 'sawtooth', 0.15);
        } else if (player.ringCount > 0) {
          player.ringCount = 0;
          player.vy = -8;
          player.vx = -6;
          playTone(150, 'sawtooth', 0.25);
        } else {
          resetLevel();
        }
      }
    });

    if (player.x >= goalX && !won) {
      won = true;
      playTone(660, 'triangle', 0.4);
    }

    document.getElementById('sonic-hud').textContent = won
      ? 'STAGE CLEAR! Rings Collected: ' + player.ringCount
      : 'Rings: ' + player.ringCount + ' | Speed: ' + Math.abs(Math.round(player.vx * 12)) + ' mph';

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const camX = Math.max(0, player.x - 220);
    ctx.save();
    ctx.translate(-camX, 0);

    platforms.forEach(p => {
      ctx.fillStyle = '#27272a';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(p.x, p.y, p.w, 6);
    });

    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(goalX, 170, 8, 100);
    ctx.fillStyle = won ? '#22c55e' : '#ff1a1a';
    ctx.beginPath();
    ctx.arc(goalX + 4, 165, 18, 0, Math.PI * 2);
    ctx.fill();

    rings.forEach(rg => {
      if (rg.collected) return;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, 9, 0, Math.PI * 2);
      ctx.stroke();
    });

    enemies.forEach(en => {
      if (!en.alive) return;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(en.x - 14, en.y - 14, 28, 28);
    });

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.spin);
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.arc(0, 0, player.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(player.r, 0);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
    animId = requestAnimationFrame(loop);
  }

  resetLevel();
  loop();
  activeCleanup = () => {
    cancelAnimationFrame(animId);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };
}

// ==========================================
// 3. BEAT MAKER
// ==========================================
function initBeatMaker(stage) {
  const TRACKS = [
    { name: 'SYNTH HI', freq: 523.25, type: 'sawtooth' },
    { name: 'PIANO MID', freq: 392.0, type: 'triangle' },
    { name: 'BASS LOW', freq: 130.81, type: 'square' },
    { name: 'HI-HAT', freq: 1200, type: 'square' },
    { name: 'SNARE', freq: 240, type: 'triangle' },
    { name: 'KICK', freq: 75, type: 'sine' }
  ];
  let pattern = Array.from({ length: TRACKS.length }, () => Array(16).fill(false));
  let isPlaying = false;
  let step = 0;
  let timer = null;
  let bpm = 120;

  stage.innerHTML = `
    <div class="controls-row">
      <button class="grey-btn" id="bm-play">▶ PLAY</button>
      <button class="grey-btn" id="bm-preset">LOAD PRESET</button>
      <button class="grey-btn" id="bm-clear">CLEAR</button>
      <label style="display:flex;align-items:center;gap:8px;font-weight:700;">
        BPM: <input type="range" id="bm-bpm" min="70" max="180" value="120" />
        <span id="bm-bpm-val">120</span>
      </label>
    </div>
    <div class="bm-grid" id="bm-grid"></div>
  `;

  function renderGrid() {
    const gridEl = document.getElementById('bm-grid');
    gridEl.innerHTML = '';
    TRACKS.forEach((tr, r) => {
      const lbl = document.createElement('div');
      lbl.className = 'bm-label';
      lbl.textContent = tr.name;
      gridEl.appendChild(lbl);

      for (let c = 0; c < 16; c++) {
        const cell = document.createElement('div');
        cell.className = 'bm-step' + (pattern[r][c] ? ' on' : '') + (isPlaying && step === c ? ' playing' : '');
        cell.onclick = () => {
          pattern[r][c] = !pattern[r][c];
          if (pattern[r][c]) playTone(tr.freq, tr.type, 0.14);
          renderGrid();
        };
        gridEl.appendChild(cell);
      }
    });
  }

  function tick() {
    TRACKS.forEach((tr, r) => {
      if (pattern[r][step]) playTone(tr.freq, tr.type, 0.16, 0.22);
    });
    renderGrid();
    step = (step + 1) % 16;
  }

  function startLoop() {
    clearInterval(timer);
    timer = setInterval(tick, (60 / bpm / 4) * 1000);
  }

  document.getElementById('bm-play').onclick = e => {
    isPlaying = !isPlaying;
    e.target.textContent = isPlaying ? '⏸ PAUSE' : '▶ PLAY';
    if (isPlaying) {
      step = 0;
      tick();
      startLoop();
    } else {
      clearInterval(timer);
      renderGrid();
    }
  };

  document.getElementById('bm-bpm').oninput = e => {
    bpm = Number(e.target.value);
    document.getElementById('bm-bpm-val').textContent = bpm;
    if (isPlaying) startLoop();
  };

  document.getElementById('bm-preset').onclick = () => {
    pattern = Array.from({ length: TRACKS.length }, () => Array(16).fill(false));
    [0, 4, 8, 12].forEach(i => (pattern[5][i] = true));
    [4, 12].forEach(i => (pattern[4][i] = true));
    [0, 2, 4, 6, 8, 10, 12, 14].forEach(i => (pattern[3][i] = true));
    [0, 3, 6, 10].forEach(i => (pattern[2][i] = true));
    [2, 7, 11, 14].forEach(i => (pattern[1][i] = true));
    renderGrid();
  };

  document.getElementById('bm-clear').onclick = () => {
    pattern = Array.from({ length: TRACKS.length }, () => Array(16).fill(false));
    renderGrid();
  };

  renderGrid();
  activeCleanup = () => clearInterval(timer);
}

// ==========================================
// 4. SLIDING PUZZLE (3x3, 4x4, 5x5)
// ==========================================
function initSlidingPuzzle(stage) {
  let size = 3;
  let tiles = [];
  let moves = 0;

  stage.innerHTML = `
    <div class="controls-row">
      <button class="grey-btn" id="sp-3">3x3</button>
      <button class="grey-btn" id="sp-4">4x4</button>
      <button class="grey-btn" id="sp-5">5x5</button>
    </div>
    <div class="status-banner" id="sp-status">Moves: 0</div>
    <div class="sp-board" id="sp-board"></div>
  `;

  function setup(newSize) {
    size = newSize;
    moves = 0;
    tiles = Array.from({ length: size * size }, (_, i) => (i + 1) % (size * size));
    let emptyIdx = tiles.indexOf(0);
    for (let i = 0; i < size * size * 35; i++) {
      const neighbors = getNeighbors(emptyIdx);
      const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
      [tiles[emptyIdx], tiles[pick]] = [tiles[pick], tiles[emptyIdx]];
      emptyIdx = pick;
    }
    document.getElementById('sp-status').textContent = 'Moves: 0';
    render();
  }

  function getNeighbors(idx) {
    const r = Math.floor(idx / size), c = idx % size, res = [];
    if (r > 0) res.push(idx - size);
    if (r < size - 1) res.push(idx + size);
    if (c > 0) res.push(idx - 1);
    if (c < size - 1) res.push(idx + 1);
    return res;
  }

  function render() {
    const board = document.getElementById('sp-board');
    const px = size === 3 ? 85 : size === 4 ? 70 : 58;
    board.style.gridTemplateColumns = 'repeat(' + size + ', ' + px + 'px)';
    board.innerHTML = '';

    tiles.forEach((val, idx) => {
      const tile = document.createElement('div');
      tile.style.height = px + 'px';
      if (val === 0) {
        tile.className = 'sp-tile empty';
      } else {
        tile.className = 'sp-tile' + (val === idx + 1 ? ' correct' : '');
        tile.textContent = val;
        tile.onclick = () => {
          const emptyIdx = tiles.indexOf(0);
          if (getNeighbors(emptyIdx).includes(idx)) {
            [tiles[emptyIdx], tiles[idx]] = [tiles[idx], tiles[emptyIdx]];
            moves++;
            playTone(360, 'sine', 0.08);
            const solved = tiles.every((v, i) => v === (i + 1) % (size * size));
            document.getElementById('sp-status').textContent = solved
              ? 'SOLVED IN ' + moves + ' MOVES!'
              : 'Moves: ' + moves;
            render();
          }
        };
      }
      board.appendChild(tile);
    });
  }

  document.getElementById('sp-3').onclick = () => setup(3);
  document.getElementById('sp-4').onclick = () => setup(4);
  document.getElementById('sp-5').onclick = () => setup(5);
  setup(3);
}

// ==========================================
// 5. LIAR'S BUTTON
// ==========================================
function initLiarsButton(stage) {
  const LINES = [
    "DO NOT PRESS THIS BUTTON.",
    "Seriously, stop. Pressing it deletes your high scores.",
    "Okay, press it one more time. I dare you.",
    "Why are you still clicking? Nothing happens.",
    "REVERSE PSYCHOLOGY: Do NOT press it right now!",
    "SYSTEM ERROR: Button jammed. Click to unjam.",
    "Ha! Made you click. Now STOP.",
    "If you press this again, you owe me $5.",
    "Alright, you win. Press it to claim your trophy."
  ];
  let clicks = 0;

  stage.innerHTML = `
    <div class="status-banner" id="lb-msg">${LINES[0]}</div>
    <button id="lb-btn" style="width:190px;height:190px;border-radius:50%;background:#dc2626;border:6px solid #9ca3af;color:#fff;font-size:1.3rem;font-weight:900;cursor:pointer;box-shadow:0 0 30px #ff1a1a;margin:1.5rem 0;">
      DO NOT PRESS
    </button>
    <div id="lb-count" style="color:#9ca3af;">Times You Disobeyed: 0</div>
  `;

  const btn = document.getElementById('lb-btn');
  btn.onclick = () => {
    clicks++;
    playTone(140 + (clicks % 6) * 60, 'sawtooth', 0.18);
    document.getElementById('lb-count').textContent = 'Times You Disobeyed: ' + clicks;
    document.getElementById('lb-msg').textContent = LINES[clicks % LINES.length];

    if (clicks % 4 === 0) {
      btn.style.transform = 'translate(' + (Math.random() * 120 - 60) + 'px, ' + (Math.random() * 40 - 20) + 'px)';
    } else {
      btn.style.transform = 'translate(0, 0)';
    }
  };
}

// ==========================================
// 6. DONT FLINCH (2 PLAYER)
// ==========================================
function initDontFlinch(stage) {
  let timer = null;
  let p1 = 0, p2 = 0;

  stage.innerHTML = `
    <div class="status-banner" id="df-hud">P1 Flinches: 0 | P2 Flinches: 0 (Turn Sound Up!)</div>
    <div id="df-box" style="width:100%;max-width:600px;height:300px;background:#000;border:2px solid #4b5563;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-direction:column;position:relative;overflow:hidden;">
      <p style="color:#9ca3af;">Both players stare at the black screen without blinking.</p>
    </div>
    <div class="controls-row" id="df-controls">
      <button class="grey-btn" id="df-start">START ROUND</button>
    </div>
  `;

  function startRound() {
    clearTimeout(timer);
    const box = document.getElementById('df-box');
    const controls = document.getElementById('df-controls');
    box.style.background = '#000';
    box.innerHTML = '<p style="color:#374151;letter-spacing:3px;">HOLD STILL...</p>';
    controls.innerHTML = '';

    const delay = Math.floor(Math.random() * 7000) + 3000;
    timer = setTimeout(() => {
      playTone(950, 'sawtooth', 0.6, 0.45);
      playTone(140, 'square', 0.6, 0.45);
      box.style.background = '#ff1a1a';
      box.innerHTML = `
        <svg width="200" height="200" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="45" fill="#000" />
          <circle cx="33" cy="38" r="9" fill="#ff1a1a" />
          <circle cx="67" cy="38" r="9" fill="#ff1a1a" />
          <ellipse cx="50" cy="70" rx="18" ry="22" fill="#ff1a1a" />
        </svg>
      `;
      controls.innerHTML = `
        <button class="grey-btn" id="p1-flinch">P1 FLINCHED!</button>
        <button class="grey-btn" id="p2-flinch">P2 FLINCHED!</button>
        <button class="grey-btn" id="df-again">NO ONE FLINCHED</button>
      `;
      document.getElementById('p1-flinch').onclick = () => { p1++; updateHud(); startRound(); };
      document.getElementById('p2-flinch').onclick = () => { p2++; updateHud(); startRound(); };
      document.getElementById('df-again').onclick = startRound;
    }, delay);
  }

  function updateHud() {
    document.getElementById('df-hud').textContent = 'P1 Flinches: ' + p1 + ' | P2 Flinches: ' + p2;
  }

  document.getElementById('df-start').onclick = startRound;
  activeCleanup = () => clearTimeout(timer);
}

// ==========================================
// 7 & 11. CHESS (2 PLAYER & VS AI)
// ==========================================
function initChess(vsAI) {
  const stage = document.getElementById('game-stage');
  const SYMBOLS = {
    r: '♜', n: '♞', b: '♝', q: '♛', k: '♚', p: '♟',
    R: '♖', N: '♘', B: '♗', Q: '♕', K: '♔', P: '♙'
  };
  let board, turn, selected, validMoves;

  stage.innerHTML = `
    <div class="status-banner" id="chess-status">White's Turn</div>
    <div class="chess-board" id="chess-board"></div>
    <div class="controls-row"><button class="grey-btn" id="chess-reset">RESET BOARD</button></div>
  `;

  function reset() {
    board = [
      ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
      ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', ''],
      ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
      ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
    ];
    turn = 'w';
    selected = null;
    validMoves = [];
    document.getElementById('chess-status').textContent = "White's Turn";
    render();
  }

  const isWhite = p => p && p === p.toUpperCase();
  const isBlack = p => p && p === p.toLowerCase();

  function getMoves(r, c) {
    const p = board[r][c];
    if (!p) return [];
    const white = isWhite(p);
    const enemy = white ? isBlack : isWhite;
    const moves = [];
    const add = (nr, nc) => {
      if (nr < 0 || nr > 7 || nc < 0 || nc > 7) return false;
      if (!board[nr][nc]) { moves.push([nr, nc]); return true; }
      if (enemy(board[nr][nc])) { moves.push([nr, nc]); return false; }
      return false;
    };

    const t = p.toLowerCase();
    if (t === 'p') {
      const dir = white ? -1 : 1;
      const start = white ? 6 : 1;
      if (!board[r + dir]?.[c]) {
        moves.push([r + dir, c]);
        if (r === start && !board[r + dir * 2]?.[c]) moves.push([r + dir * 2, c]);
      }
      [-1, 1].forEach(dc => {
        if (enemy(board[r + dir]?.[c + dc])) moves.push([r + dir, c + dc]);
      });
    } else if (t === 'n') {
      [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr, dc]) => add(r + dr, c + dc));
    } else if (t === 'k') {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (dr || dc) add(r + dr, c + dc);
    } else {
      const dirs = [];
      if (t === 'r' || t === 'q') dirs.push([1,0],[-1,0],[0,1],[0,-1]);
      if (t === 'b' || t === 'q') dirs.push([1,1],[1,-1],[-1,1],[-1,-1]);
      dirs.forEach(([dr, dc]) => {
        let nr = r + dr, nc = c + dc;
        while (add(nr, nc)) { nr += dr; nc += dc; }
      });
    }
    return moves;
  }

  function makeMove(fr, fc, tr, tc) {
    const captured = board[tr][tc];
    board[tr][tc] = board[fr][fc];
    board[fr][fc] = '';
    if (board[tr][tc] === 'P' && tr === 0) board[tr][tc] = 'Q';
    if (board[tr][tc] === 'p' && tr === 7) board[tr][tc] = 'q';
    playTone(captured ? 300 : 480, 'sine', 0.1);

    if (captured && captured.toLowerCase() === 'k') {
      document.getElementById('chess-status').textContent = (turn === 'w' ? 'WHITE' : 'RED') + ' WINS BY KING CAPTURE!';
      turn = 'done';
      render();
      return;
    }

    turn = turn === 'w' ? 'b' : 'w';
    document.getElementById('chess-status').textContent = turn === 'w' ? "White's Turn" : vsAI ? 'AI Thinking...' : "Red's Turn";
    render();

    if (vsAI && turn === 'b') {
      setTimeout(aiMove, 350);
    }
  }

  function aiMove() {
    if (turn !== 'b') return;
    const all = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (isBlack(board[r][c])) {
          getMoves(r, c).forEach(([tr, tc]) => {
            const val = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }[board[tr][tc]?.toLowerCase()] || 0;
            all.push({ fr: r, fc: c, tr, tc, score: val + Math.random() * 0.5 });
          });
        }
      }
    }
    if (all.length === 0) return;
    all.sort((a, b) => b.score - a.score);
    const best = all[0];
    makeMove(best.fr, best.fc, best.tr, best.tc);
  }

  function render() {
    const el = document.getElementById('chess-board');
    el.innerHTML = '';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = document.createElement('div');
        const isSel = selected && selected[0] === r && selected[1] === c;
        const isVal = validMoves.some(([vr, vc]) => vr === r && vc === c);
        sq.className = 'chess-sq ' + ((r + c) % 2 === 0 ? 'light' : 'dark') + (isSel ? ' selected' : '') + (isVal ? ' valid' : '');
        const p = board[r][c];
        if (p) {
          sq.textContent = SYMBOLS[p];
          sq.classList.add(isWhite(p) ? 'piece-w' : 'piece-b');
        }
        sq.onclick = () => {
          if (turn === 'done' || (vsAI && turn === 'b')) return;
          if (isVal) {
            makeMove(selected[0], selected[1], r, c);
            selected = null;
            validMoves = [];
            return;
          }
          if ((turn === 'w' && isWhite(p)) || (turn === 'b' && isBlack(p))) {
            selected = [r, c];
            validMoves = getMoves(r, c);
            render();
          }
        };
        el.appendChild(sq);
      }
    }
  }

  document.getElementById('chess-reset').onclick = reset;
  reset();
}

// ==========================================
// 8. TUG-OF-WAR (2 PLAYER)
// ==========================================
function initTugOfWar(stage) {
  let pos = 50;
  let active = true;

  stage.innerHTML = `
    <div class="status-banner" id="tow-status">P1: Mash [A] | P2: Mash [L]</div>
    <div style="width:100%;max-width:600px;height:44px;background:#1f2937;border:2px solid #9ca3af;border-radius:22px;position:relative;overflow:hidden;margin:1.5rem 0;">
      <div style="position:absolute;left:50%;top:0;bottom:0;width:4px;background:#fff;"></div>
      <div id="tow-orb" style="width:36px;height:36px;border-radius:50%;background:#ff1a1a;box-shadow:0 0 18px #ff1a1a;position:absolute;top:2px;left:calc(50% - 18px);transition:left 0.05s;"></div>
    </div>
    <div class="controls-row"><button class="grey-btn" id="tow-reset">REMATCH</button></div>
  `;

  const onKey = e => {
    if (!active) return;
    if (e.code === 'KeyA') pos -= 3.2;
    if (e.code === 'KeyL') pos += 3.2;
    pos = Math.max(0, Math.min(100, pos));
    document.getElementById('tow-orb').style.left = 'calc(' + pos + '% - 18px)';

    if (pos <= 3) {
      active = false;
      playTone(600, 'triangle', 0.3);
      document.getElementById('tow-status').textContent = 'PLAYER 1 WINS!';
    } else if (pos >= 97) {
      active = false;
      playTone(600, 'triangle', 0.3);
      document.getElementById('tow-status').textContent = 'PLAYER 2 WINS!';
    }
  };

  window.addEventListener('keydown', onKey);
  document.getElementById('tow-reset').onclick = () => {
    pos = 50;
    active = true;
    document.getElementById('tow-orb').style.left = 'calc(50% - 18px)';
    document.getElementById('tow-status').textContent = 'P1: Mash [A] | P2: Mash [L]';
  };

  activeCleanup = () => window.removeEventListener('keydown', onKey);
}

// ==========================================
// 9. MIND READER (2 PLAYER)
// ==========================================
function initMindReader(stage) {
  let p1Choice = null, p2Choice = null;
  let p1Score = 0, p2Score = 0;

  stage.innerHTML = `
    <div class="status-banner" id="mr-hud">P1 (Match): 0 | P2 (Mismatch): 0</div>
    <p id="mr-prompt" style="margin-bottom:1rem;color:#d1d5db;">P1: Press keys [1]–[5] | P2: Press keys [6]–[0] (6=1, 7=2, 8=3, 9=4, 0=5)</p>
    <div class="status-banner" id="mr-result" style="color:#ff1a1a;">Waiting for both players...</div>
    <div class="controls-row"><button class="grey-btn" id="mr-next">NEXT ROUND</button></div>
  `;

  const onKey = e => {
    const p1Map = { Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4, Digit5: 5 };
    const p2Map = { Digit6: 1, Digit7: 2, Digit8: 3, Digit9: 4, Digit0: 5 };
    if (p1Map[e.code] && p1Choice === null) {
      p1Choice = p1Map[e.code];
      playTone(320, 'sine', 0.08);
    }
    if (p2Map[e.code] && p2Choice === null) {
      p2Choice = p2Map[e.code];
      playTone(420, 'sine', 0.08);
    }

    if (p1Choice !== null && p2Choice !== null && p1Choice !== 'done') {
      const matched = p1Choice === p2Choice;
      if (matched) p1Score++;
      else p2Score++;
      document.getElementById('mr-hud').textContent = 'P1 (Match): ' + p1Score + ' | P2 (Mismatch): ' + p2Score;
      document.getElementById('mr-result').textContent =
        'P1 picked ' + p1Choice + ' | P2 picked ' + p2Choice + ' — ' + (matched ? 'MIND READ! P1 SCORES!' : 'DODGED! P2 SCORES!');
      p1Choice = 'done';
      p2Choice = 'done';
    } else if (p1Choice !== null && p1Choice !== 'done') {
      document.getElementById('mr-result').textContent = 'P1 Locked In! Waiting for P2...';
    } else if (p2Choice !== null && p2Choice !== 'done') {
      document.getElementById('mr-result').textContent = 'P2 Locked In! Waiting for P1...';
    }
  };

  window.addEventListener('keydown', onKey);
  document.getElementById('mr-next').onclick = () => {
    p1Choice = null;
    p2Choice = null;
    document.getElementById('mr-result').textContent = 'Waiting for both players...';
  };

  activeCleanup = () => window.removeEventListener('keydown', onKey);
}

// ==========================================
// 10. BLIND STOPWATCH (2 PLAYER)
// ==========================================
function initBlindStopwatch(stage) {
  let startTime = 0, p1Time = null, p2Time = null, animId = null, running = false;

  stage.innerHTML = `
    <div class="status-banner">Target: 10.00s — Timer vanishes at 3.00s!</div>
    <p style="color:#9ca3af;margin-bottom:1rem;">P1 press [A] to stop | P2 press [L] to stop</p>
    <div id="bsw-clock" style="font-size:3.5rem;font-weight:900;letter-spacing:2px;margin:1rem 0;color:#ff1a1a;">0.00s</div>
    <div class="status-banner" id="bsw-res"></div>
    <div class="controls-row"><button class="grey-btn" id="bsw-start">START CLOCK</button></div>
  `;

  function tick() {
    if (!running) return;
    const elapsed = (performance.now() - startTime) / 1000;
    const clockEl = document.getElementById('bsw-clock');
    clockEl.textContent = elapsed < 3.0 ? elapsed.toFixed(2) + 's' : '??.??s';

    if (p1Time !== null && p2Time !== null) {
      running = false;
      const d1 = Math.abs(10 - p1Time).toFixed(3);
      const d2 = Math.abs(10 - p2Time).toFixed(3);
      const winner = Number(d1) < Number(d2) ? 'PLAYER 1 WINS!' : Number(d2) < Number(d1) ? 'PLAYER 2 WINS!' : 'EXACT TIE!';
      clockEl.textContent = '10.00s';
      document.getElementById('bsw-res').textContent =
        'P1: ' + p1Time.toFixed(2) + 's (off by ' + d1 + 's) | P2: ' + p2Time.toFixed(2) + 's (off by ' + d2 + 's) → ' + winner;
      return;
    }
    animId = requestAnimationFrame(tick);
  }

  const onKey = e => {
    if (!running) return;
    const elapsed = (performance.now() - startTime) / 1000;
    if (e.code === 'KeyA' && p1Time === null) {
      p1Time = elapsed;
      playTone(440, 'sine', 0.1);
    }
    if (e.code === 'KeyL' && p2Time === null) {
      p2Time = elapsed;
      playTone(540, 'sine', 0.1);
    }
  };

  window.addEventListener('keydown', onKey);
  document.getElementById('bsw-start').onclick = () => {
    p1Time = null;
    p2Time = null;
    startTime = performance.now();
    running = true;
    document.getElementById('bsw-res').textContent = '';
    cancelAnimationFrame(animId);
    tick();
  };

  activeCleanup = () => {
    running = false;
    cancelAnimationFrame(animId);
    window.removeEventListener('keydown', onKey);
  };
}

// ==========================================
// 12. COPYCAT (VS AI)
// ==========================================
function initCopycat(stage) {
  const FREQS = [261.6, 329.6, 392.0, 523.2];
  let sequence = [], playerIdx = 0, locked = true, round = 0;

  stage.innerHTML = `
    <div class="status-banner" id="cc-status">Press START to watch the AI's pattern</div>
    <div class="cc-grid">
      <div class="cc-pad" data-id="0"></div>
      <div class="cc-pad" data-id="1"></div>
      <div class="cc-pad" data-id="2"></div>
      <div class="cc-pad" data-id="3"></div>
    </div>
    <div class="controls-row"><button class="grey-btn" id="cc-start">START</button></div>
  `;

  const pads = [...document.querySelectorAll('.cc-pad')];

  function flash(id) {
    pads[id].classList.add('lit');
    playTone(FREQS[id], 'triangle', 0.25);
    setTimeout(() => pads[id].classList.remove('lit'), 280);
  }

  function nextRound() {
    round++;
    playerIdx = 0;
    locked = true;
    sequence.push(Math.floor(Math.random() * 4));
    document.getElementById('cc-status').textContent = 'Round ' + round + ' — Watch closely...';

    sequence.forEach((padId, i) => {
      setTimeout(() => {
        flash(padId);
        if (i === sequence.length - 1) {
          setTimeout(() => {
            locked = false;
            document.getElementById('cc-status').textContent = 'Your Turn! (' + sequence.length + ' steps)';
          }, 350);
        }
      }, (i + 1) * 520);
    });
  }

  pads.forEach(pad => {
    pad.onclick = () => {
      if (locked) return;
      const id = Number(pad.dataset.id);
      flash(id);
      if (id !== sequence[playerIdx]) {
        locked = true;
        playTone(110, 'sawtooth', 0.4);
        document.getElementById('cc-status').textContent = 'GAME OVER! You reached Round ' + round + '.';
        return;
      }
      playerIdx++;
      if (playerIdx === sequence.length) {
        locked = true;
        setTimeout(nextRound, 700);
      }
    };
  });

  document.getElementById('cc-start').onclick = () => {
    sequence = [];
    round = 0;
    nextRound();
  };
}

// ==========================================
// 13. ROCK PAPER SCISSORS: MIND GAMES (VS AI)
// ==========================================
function initRpsMindGames(stage) {
  const MOVES = ['ROCK', 'PAPER', 'SCISSORS'];
  let aiActual = '', wins = 0, losses = 0;

  stage.innerHTML = `
    <div class="status-banner" id="rpsm-hud">Wins: 0 | Losses: 0</div>
    <div class="status-banner" id="rpsm-tell" style="color:#ff1a1a;"></div>
    <div class="controls-row">
      <button class="grey-btn rpsm-btn" data-m="ROCK">🪨 ROCK</button>
      <button class="grey-btn rpsm-btn" data-m="PAPER">📄 PAPER</button>
      <button class="grey-btn rpsm-btn" data-m="SCISSORS">✂️ SCISSORS</button>
    </div>
    <div class="status-banner" id="rpsm-res"></div>
  `;

  function prepRound() {
    aiActual = MOVES[Math.floor(Math.random() * 3)];
    const bluff = Math.random() < 0.5;
    const claimed = bluff ? MOVES.filter(m => m !== aiActual)[Math.floor(Math.random() * 2)] : aiActual;
    const lines = [
      'AI: "I\'m feeling predictable. I\'m throwing ' + claimed + '."',
      'AI: "Don\'t overthink it—I picked ' + claimed + '."',
      'AI: "You wouldn\'t dare counter my ' + claimed + '."'
    ];
    document.getElementById('rpsm-tell').textContent = lines[Math.floor(Math.random() * lines.length)];
  }

  document.querySelectorAll('.rpsm-btn').forEach(btn => {
    btn.onclick = () => {
      const p = btn.dataset.m;
      let outcome = '';
      if (p === aiActual) {
        outcome = 'TIE! AI actually played ' + aiActual + '.';
      } else if (
        (p === 'ROCK' && aiActual === 'SCISSORS') ||
        (p === 'PAPER' && aiActual === 'ROCK') ||
        (p === 'SCISSORS' && aiActual === 'PAPER')
      ) {
        wins++;
        playTone(580, 'triangle', 0.15);
        outcome = 'YOU WIN! AI actually played ' + aiActual + '.';
      } else {
        losses++;
        playTone(180, 'sawtooth', 0.2);
        outcome = 'YOU LOSE! AI actually played ' + aiActual + '.';
      }
      document.getElementById('rpsm-hud').textContent = 'Wins: ' + wins + ' | Losses: ' + losses;
      document.getElementById('rpsm-res').textContent = outcome;
      prepRound();
    };
  });

  prepRound();
}

// ==========================================
// 14. THE INTERROGATOR (20-Questions AI)
// ==========================================
function initInterrogator(stage) {
  const TREE = {
    q: 'Is it alive (an animal, plant, or person)?',
    yes: {
      q: 'Is it bigger than a microwave?',
      yes: {
        q: 'Does it have four legs?',
        yes: {
          q: 'Would you commonly keep it as a house pet?',
          yes: { guess: 'A DOG (or CAT)' },
          no: { guess: 'A LION, HORSE, or BEAR' }
        },
        no: {
          q: 'Is it a human being (real or fictional)?',
          yes: { guess: 'A FAMOUS CELEBRITY or SUPERHERO' },
          no: { guess: 'A SHARK, BIRD, or DINOSAUR' }
        }
      },
      no: {
        q: 'Can it fly?',
        yes: { guess: 'A BEE, BUTTERFLY, or MOSQUITO' },
        no: { guess: 'A SPIDER, ANT, or FROG' }
      }
    },
    no: {
      q: 'Does it use electricity or batteries?',
      yes: {
        q: 'Can it fit inside your pocket?',
        yes: { guess: 'A SMARTPHONE (or EARBUDS)' },
        no: { guess: 'A GAMING CONSOLE, TV, or LAPTOP' }
      },
      no: {
        q: 'Can you eat or drink it?',
        yes: { guess: 'PIZZA, BURGER, or ICE CREAM' },
        no: {
          q: 'Does it have wheels?',
          yes: { guess: 'A CAR, BICYCLE, or SKATEBOARD' },
          no: { guess: 'A SWORD, BOOK, or SOCCER BALL' }
        }
      }
    }
  };

  let node = TREE;

  stage.innerHTML = `
    <p style="color:#9ca3af;margin-bottom:1rem;">Think of any person, animal, or object...</p>
    <div class="status-banner" id="int-q"></div>
    <div class="controls-row" id="int-btns"></div>
  `;

  function renderNode() {
    const qEl = document.getElementById('int-q');
    const btns = document.getElementById('int-btns');
    btns.innerHTML = '';

    if (node.guess) {
      playTone(620, 'triangle', 0.25);
      qEl.textContent = 'I HAVE READ YOUR MIND: You are thinking of ' + node.guess + '!';
      const again = document.createElement('button');
      again.className = 'grey-btn';
      again.textContent = 'PLAY AGAIN';
      again.onclick = () => { node = TREE; renderNode(); };
      btns.appendChild(again);
      return;
    }

    qEl.textContent = node.q;
    ['YES', 'NO'].forEach(ans => {
      const b = document.createElement('button');
      b.className = 'grey-btn';
      b.textContent = ans;
      b.onclick = () => {
        playTone(ans === 'YES' ? 440 : 300, 'sine', 0.1);
        node = ans === 'YES' ? node.yes : node.no;
        renderNode();
      };
      btns.appendChild(b);
    });
  }

  renderNode();
}
