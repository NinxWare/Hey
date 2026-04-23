const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const toolbar = document.getElementById('toolbar');
const toggleBreak = document.getElementById('toggleBreak');

const TILE = 32;
const COLS = 24;
const ROWS = 16;

const BLOCKS = {
  grass: { color: '#57a33b', label: 'Grama' },
  dirt: { color: '#8a5b37', label: 'Terra' },
  wood: { color: '#8f6f48', label: 'Madeira' },
  stone: { color: '#7f7f8a', label: 'Pedra' },
};

const world = Array.from({ length: ROWS }, (_, y) => {
  return Array.from({ length: COLS }, () => {
    if (y < 9) return null;
    if (y === 9) return 'grass';
    if (y < 13) return 'dirt';
    return 'stone';
  });
});

for (let t = 0; t < 28; t++) {
  const tx = Math.floor(Math.random() * (COLS - 2)) + 1;
  const h = Math.floor(Math.random() * 3) + 2;
  for (let i = 0; i < h; i++) {
    const y = 8 - i;
    if (y >= 0) world[y][tx] = 'wood';
  }
}

let selected = 'grass';
let breakMode = false;

const player = {
  x: 4 * TILE,
  y: 4 * TILE,
  w: 22,
  h: 30,
  vx: 0,
  vy: 0,
  speed: 3,
  jump: -9,
  grounded: false,
};

const input = {
  left: false,
  right: false,
  jump: false,
};

function createToolbar() {
  Object.entries(BLOCKS).forEach(([key, b]) => {
    const btn = document.createElement('button');
    btn.className = 'tool-btn';
    btn.style.background = b.color;
    btn.textContent = b.label;
    btn.dataset.block = key;
    if (key === selected) btn.classList.add('active');
    btn.addEventListener('click', () => {
      selected = key;
      document.querySelectorAll('.tool-btn').forEach(el => el.classList.remove('active'));
      btn.classList.add('active');
    });
    toolbar.appendChild(btn);
  });
}

function tileAt(px, py) {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) return 'stone';
  return world[ty][tx];
}

function solidAt(px, py) {
  return tileAt(px, py) !== null;
}

function updatePlayer() {
  player.vx = (input.left ? -player.speed : 0) + (input.right ? player.speed : 0);

  if (input.jump && player.grounded) {
    player.vy = player.jump;
    player.grounded = false;
  }

  player.vy += 0.45;

  player.x += player.vx;
  if (player.vx > 0 && (solidAt(player.x + player.w, player.y + 2) || solidAt(player.x + player.w, player.y + player.h - 2))) {
    player.x = Math.floor((player.x + player.w) / TILE) * TILE - player.w - 1;
  }
  if (player.vx < 0 && (solidAt(player.x, player.y + 2) || solidAt(player.x, player.y + player.h - 2))) {
    player.x = Math.floor(player.x / TILE + 1) * TILE;
  }

  player.y += player.vy;
  if (player.vy > 0) {
    if (solidAt(player.x + 2, player.y + player.h) || solidAt(player.x + player.w - 2, player.y + player.h)) {
      player.y = Math.floor((player.y + player.h) / TILE) * TILE - player.h;
      player.vy = 0;
      player.grounded = true;
    }
  } else if (player.vy < 0) {
    if (solidAt(player.x + 2, player.y) || solidAt(player.x + player.w - 2, player.y)) {
      player.y = Math.floor(player.y / TILE + 1) * TILE;
      player.vy = 0;
    }
  }

  player.x = Math.max(0, Math.min(player.x, COLS * TILE - player.w));
  if (player.y > ROWS * TILE + 100) {
    player.x = 4 * TILE;
    player.y = 2 * TILE;
    player.vy = 0;
  }
}

function drawWorld() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#5fc4ff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#fff6';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect((i * 120 + 30) % canvas.width, 30 + (i % 2) * 20, 50, 16);
  }

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const block = world[y][x];
      if (!block) continue;
      const bx = x * TILE;
      const by = y * TILE;
      ctx.fillStyle = BLOCKS[block].color;
      ctx.fillRect(bx, by, TILE, TILE);
      ctx.fillStyle = '#00000025';
      ctx.fillRect(bx, by + TILE - 5, TILE, 5);
    }
  }

  ctx.fillStyle = '#f0d37f';
  ctx.fillRect(player.x, player.y, player.w, player.h);
  ctx.fillStyle = '#402b19';
  ctx.fillRect(player.x + 4, player.y + 7, 4, 4);
  ctx.fillRect(player.x + 14, player.y + 7, 4, 4);
}

function loop() {
  updatePlayer();
  drawWorld();
  requestAnimationFrame(loop);
}

function blockFromPointer(evt) {
  const rect = canvas.getBoundingClientRect();
  const touch = evt.touches?.[0] || evt;
  const x = ((touch.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((touch.clientY - rect.top) / rect.height) * canvas.height;
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  return { tx, ty };
}

function placeOrBreak(evt) {
  evt.preventDefault();
  const { tx, ty } = blockFromPointer(evt);
  if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) return;

  const playerTileX = Math.floor((player.x + player.w / 2) / TILE);
  const playerTileY = Math.floor((player.y + player.h / 2) / TILE);
  const near = Math.abs(tx - playerTileX) <= 3 && Math.abs(ty - playerTileY) <= 3;
  if (!near) return;

  if (breakMode) {
    world[ty][tx] = null;
    return;
  }

  if (world[ty][tx] !== null) return;
  const collidePlayer = (
    tx * TILE < player.x + player.w &&
    tx * TILE + TILE > player.x &&
    ty * TILE < player.y + player.h &&
    ty * TILE + TILE > player.y
  );
  if (!collidePlayer) world[ty][tx] = selected;
}

canvas.addEventListener('click', placeOrBreak);
canvas.addEventListener('touchstart', placeOrBreak, { passive: false });

for (const btn of document.querySelectorAll('[data-move]')) {
  const key = btn.dataset.move;
  const map = { left: 'left', right: 'right', jump: 'jump' };
  const field = map[key];
  const on = () => { input[field] = true; };
  const off = () => { input[field] = false; };
  btn.addEventListener('touchstart', (e) => { e.preventDefault(); on(); }, { passive: false });
  btn.addEventListener('touchend', off);
  btn.addEventListener('mousedown', on);
  btn.addEventListener('mouseup', off);
  btn.addEventListener('mouseleave', off);
}

toggleBreak.addEventListener('click', () => {
  breakMode = !breakMode;
  toggleBreak.textContent = `Modo: ${breakMode ? 'Quebrar' : 'Colocar'}`;
  toggleBreak.style.background = breakMode ? '#b44242' : '#39415a';
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'a' || e.key === 'ArrowLeft') input.left = true;
  if (e.key === 'd' || e.key === 'ArrowRight') input.right = true;
  if (e.key === 'w' || e.key === ' ' || e.key === 'ArrowUp') input.jump = true;
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'a' || e.key === 'ArrowLeft') input.left = false;
  if (e.key === 'd' || e.key === 'ArrowRight') input.right = false;
  if (e.key === 'w' || e.key === ' ' || e.key === 'ArrowUp') input.jump = false;
});

createToolbar();
loop();
