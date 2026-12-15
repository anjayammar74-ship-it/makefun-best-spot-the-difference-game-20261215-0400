// Twin Postcards — a spot-the-difference game in six postcards.
// Click (either picture) every place where the right postcard differs from
// the left before the timer runs out. Wrong clicks cost time; hints pulse a
// ring around one unfound difference. Keyboard: arrows move the magnifier,
// Enter marks, H hint, R restart, M mute, Space next / start.
import { LEVELS, PW, PH, paintScene, diffSpots } from './scenes.js';

const W = 1280, H = 720;
const PANEL_Y = 104, PANEL_W = 600, PANEL_H = 500;
const LEFT_X = 28, RIGHT_X = W - 28 - PANEL_W;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const store = {
  get(k, d) { try { const v = localStorage.getItem('twin-postcards-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('twin-postcards-' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

const S = {
  screen: 'title',           // title | play | done | timeup | finale
  level: 0,
  found: new Set(),
  score: 0, levelScore: 0, best: store.get('best', 0),
  unlocked: Math.min(LEVELS.length, store.get('unlocked', 1)),
  timeLeft: 0, hints: 3, mistakes: 0, streak: 0,
  hintIdx: -1, hintUntil: 0,
  ripples: [], floaters: [], shakeUntil: 0,
  cursor: { x: PW / 2, y: PH / 2, on: false },
  muted: store.get('muted', false),
  message: '', messageUntil: 0,
  lastTick: performance.now(),
  frozen: false,
};

// ---------- sound (WebAudio, no assets) ----------
let AC = null;
function tone(freq, dur, type = 'sine', gain = 0.16, when = 0) {
  if (S.muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime + when;
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(AC.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch { /* audio unavailable */ }
}
const sfx = {
  find: () => { tone(784, 0.14); tone(1175, 0.2, 'sine', 0.14, 0.09); },
  miss: () => tone(165, 0.22, 'triangle', 0.18),
  hint: () => { tone(523, 0.12); tone(659, 0.12, 'sine', 0.12, 0.1); tone(784, 0.18, 'sine', 0.12, 0.2); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'sine', 0.15, i * 0.13)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.15, i * 0.16)),
  click: () => tone(440, 0.06, 'sine', 0.08),
};

// ---------- game flow ----------
function level() { return LEVELS[S.level]; }
function spots() { return diffSpots(level()); }
function remaining() { return level().diffs.length - S.found.size; }

function startLevel(i, keepScore = true) {
  S.level = i;
  S.found = new Set();
  S.timeLeft = level().time;
  S.hints = 3; S.mistakes = 0; S.streak = 0; S.levelScore = 0;
  S.hintIdx = -1; S.ripples = []; S.floaters = [];
  S.cursor = { x: PW / 2, y: PH / 2, on: false };
  if (!keepScore) S.score = 0;
  S.screen = 'play';
  say(`${level().name}: find ${level().diffs.length} differences.`);
}
function say(text) { statusEl.textContent = text; }
function toast(text, ms = 2200) { S.message = text; S.messageUntil = performance.now() + ms; }

function markAt(px, py) {
  if (S.screen !== 'play') return;
  const list = spots();
  let best = -1, bestD = 1e9;
  list.forEach((sp, i) => {
    if (S.found.has(i)) return;
    const d = Math.hypot(px - sp.x, py - sp.y);
    if (d < sp.r && d < bestD) { best = i; bestD = d; }
  });
  if (best >= 0) {
    S.found.add(best);
    S.streak++;
    const gained = 100 + Math.min(50, (S.streak - 1) * 10);
    S.levelScore += gained; S.score += gained;
    if (S.hintIdx === best) S.hintIdx = -1;
    S.floaters.push({ x: px, y: py - 14, text: `+${gained}`, col: '#0f7a4d', until: performance.now() + 1100 });
    toast(`Found: ${list[best].label}. ${remaining()} to go.`);
    say(`Found. ${remaining()} differences remain.`);
    sfx.find();
    if (remaining() === 0) finishLevel();
  } else {
    S.mistakes++; S.streak = 0;
    S.timeLeft = Math.max(0, S.timeLeft - 5);
    S.shakeUntil = performance.now() + 260;
    S.ripples.push({ x: px, y: py, until: performance.now() + 520 });
    S.floaters.push({ x: px, y: py - 14, text: '-5s', col: '#c0392b', until: performance.now() + 900 });
    toast('Not a difference — 5 seconds gone.');
    sfx.miss();
    if (S.timeLeft <= 0) timeUp();
  }
}
function finishLevel() {
  const bonus = Math.round(S.timeLeft) * 2 + S.hints * 25;
  S.levelScore += bonus; S.score += bonus;
  S.unlocked = Math.max(S.unlocked, Math.min(LEVELS.length, S.level + 2));
  store.set('unlocked', S.unlocked);
  if (S.score > S.best) { S.best = S.score; store.set('best', S.best); }
  S.screen = S.level === LEVELS.length - 1 ? 'finale' : 'done';
  say(`Postcard complete. Score ${S.score}.`);
  sfx.win();
}
function timeUp() {
  S.screen = 'timeup';
  say(`Time up. ${remaining()} differences were still hiding.`);
  sfx.lose();
}
function useHint() {
  if (S.screen !== 'play' || S.hints <= 0) return;
  const open = spots().map((_, i) => i).filter((i) => !S.found.has(i));
  if (!open.length) return;
  S.hints--;
  S.hintIdx = open[Math.floor(Math.random() * open.length)];
  S.hintUntil = performance.now() + 2600;
  S.score = Math.max(0, S.score - 50);
  toast('Hint: watch the pulsing ring (−50).');
  sfx.hint();
}

// ---------- drawing helpers ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(str, x, y, size, col, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
const buttons = [];
function button(id, x, y, w, h, label, opts = {}) {
  const b = { id, x, y, w, h };
  buttons.push(b);
  ctx.save();
  ctx.shadowColor = 'rgba(20,10,40,.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  rr(x, y, w, h, h / 2);
  ctx.fillStyle = opts.disabled ? '#8b84a3' : (opts.col || '#ffd166');
  ctx.fill();
  ctx.restore();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.disabled ? '#e8e4f5' : '#33254d', 'center', 800);
  return b;
}

function drawPanel(x, variant, now) {
  ctx.save();
  // postcard frame
  ctx.shadowColor = 'rgba(10,5,30,.5)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  rr(x - 8, PANEL_Y - 8, PANEL_W + 16, PANEL_H + 16, 14);
  ctx.fillStyle = '#fffaf0'; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  rr(x, PANEL_Y, PANEL_W, PANEL_H, 8);
  ctx.clip();
  ctx.translate(x, PANEL_Y);
  paintScene(ctx, level(), variant);
  // found markers: green ring + tick, mirrored on both postcards
  const list = spots();
  list.forEach((sp, i) => {
    if (!S.found.has(i)) return;
    ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r * 0.72, 0, 7);
    ctx.lineWidth = 5; ctx.strokeStyle = '#12b76a'; ctx.stroke();
    ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r * 0.72, 0, 7);
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(18,183,106,.22)'; ctx.stroke();
    const bx = sp.x + sp.r * 0.52, by = sp.y - sp.r * 0.52;
    ctx.beginPath(); ctx.arc(bx, by, 13, 0, 7); ctx.fillStyle = '#12b76a'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx - 6, by); ctx.lineTo(bx - 1.5, by + 5); ctx.lineTo(bx + 7, by - 5);
    ctx.lineWidth = 3.4; ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  });
  // hint pulse
  if (S.hintIdx >= 0 && now < S.hintUntil && !S.found.has(S.hintIdx)) {
    const sp = list[S.hintIdx];
    const pulse = 0.72 + 0.16 * Math.sin(now / 160);
    ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r * pulse, 0, 7);
    ctx.lineWidth = 5; ctx.setLineDash([10, 8]); ctx.strokeStyle = '#ff8fab'; ctx.stroke();
    ctx.setLineDash([]);
  }
  // miss ripples
  for (const r of S.ripples) {
    const t = 1 - (r.until - now) / 520;
    if (t < 0 || t > 1) continue;
    ctx.beginPath(); ctx.arc(r.x, r.y, 8 + t * 30, 0, 7);
    ctx.lineWidth = 4; ctx.strokeStyle = `rgba(220,53,69,${1 - t})`; ctx.stroke();
    const s = 9;
    ctx.beginPath();
    ctx.moveTo(r.x - s, r.y - s); ctx.lineTo(r.x + s, r.y + s);
    ctx.moveTo(r.x + s, r.y - s); ctx.lineTo(r.x - s, r.y + s);
    ctx.lineWidth = 4; ctx.strokeStyle = `rgba(220,53,69,${1 - t})`; ctx.lineCap = 'round'; ctx.stroke();
  }
  // keyboard magnifier, mirrored
  if (S.cursor.on && S.screen === 'play') {
    ctx.beginPath(); ctx.arc(S.cursor.x, S.cursor.y, 26, 0, 7);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(S.cursor.x, S.cursor.y, 26, 0, 7);
    ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(40,25,70,.8)'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(S.cursor.x - 34, S.cursor.y); ctx.lineTo(S.cursor.x - 12, S.cursor.y);
    ctx.moveTo(S.cursor.x + 12, S.cursor.y); ctx.lineTo(S.cursor.x + 34, S.cursor.y);
    ctx.moveTo(S.cursor.x, S.cursor.y - 34); ctx.lineTo(S.cursor.x, S.cursor.y - 12);
    ctx.moveTo(S.cursor.x, S.cursor.y + 12); ctx.lineTo(S.cursor.x, S.cursor.y + 34);
    ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
  }
  ctx.restore();
  // stamp in the corner, postcard style
  ctx.save();
  ctx.translate(x + PANEL_W - 34, PANEL_Y + 30); ctx.rotate(0.06);
  rr(-26, -22, 52, 44, 4); ctx.fillStyle = variant === 'left' ? '#ffe9ec' : '#e3f2ff'; ctx.fill();
  ctx.setLineDash([4, 4]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(90,70,120,.55)';
  rr(-26, -22, 52, 44, 4); ctx.stroke(); ctx.setLineDash([]);
  text(variant === 'left' ? 'A' : 'B', 0, 1, 24, '#6b4a8e', 'center', 900);
  ctx.restore();
}

function drawHeader(now) {
  text('TWIN POSTCARDS', 28, 34, 30, '#fff7e6', 'left', 900);
  text(`Postcard ${S.level + 1}/${LEVELS.length} · ${level().name}`, 28, 68, 19, '#cfc6ea', 'left', 600);
  // remaining counter — the number the whole game hangs on
  const rem = remaining();
  rr(468, 14, 344, 76, 18); ctx.fillStyle = 'rgba(255,250,240,.96)'; ctx.fill();
  text(`${rem}`, 560, 44, 44, rem === 0 ? '#12b76a' : '#33254d', 'center', 900);
  text(rem === 1 ? 'difference left' : 'differences left', 692, 44, 21, '#6b5b8e', 'center', 700);
  // found pips, inside the counter card so the panels never cover them
  const total = level().diffs.length;
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(640 - (total - 1) * 12 + i * 24, 76, 6.5, 0, 7);
    ctx.fillStyle = i < S.found.size ? '#12b76a' : '#d9d2ea';
    ctx.fill();
  }
  // timer bar
  const frac = Math.max(0, S.timeLeft / level().time);
  rr(852, 22, 250, 20, 10); ctx.fillStyle = 'rgba(255,250,240,.22)'; ctx.fill();
  rr(852, 22, 250 * frac, 20, 10);
  ctx.fillStyle = S.timeLeft < 20 ? '#ff5d73' : '#ffd166'; ctx.fill();
  const mm = Math.floor(S.timeLeft / 60), ss = String(Math.floor(S.timeLeft % 60)).padStart(2, '0');
  text(`${mm}:${ss}`, 852, 62, 24, S.timeLeft < 20 && Math.floor(now / 400) % 2 ? '#ff8fab' : '#fff7e6', 'left', 800);
  text(`Score ${S.score}`, 1252, 62, 24, '#fff7e6', 'right', 800);
  if (S.streak >= 2) text(`streak ×${S.streak}`, 1252, 32, 17, '#ffd166', 'right', 700);
}

function drawFooter(now) {
  button('hint', 28, 636, 196, 52, `Hint (H) · ${S.hints} left`, { disabled: S.hints <= 0 || S.screen !== 'play', col: '#ffb3c1' });
  button('restart', 240, 636, 170, 52, 'Restart (R)', { col: '#cfc6ea' });
  button('sound', 426, 636, 170, 52, S.muted ? 'Sound off (M)' : 'Sound on (M)', { col: '#cfc6ea' });
  if (now < S.messageUntil && S.message) text(S.message, 1252, 662, 20, '#ffe9a3', 'right', 700);
  else text('Click a difference in either picture · arrows + Enter work too', 1252, 662, 18, '#a99cc9', 'right', 600);
}

function overlayCard(title, lines, btnLabel, btnId) {
  ctx.fillStyle = 'rgba(24,16,46,.62)'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  rr(340, 196, 600, 330, 24); ctx.fillStyle = '#fffaf0'; ctx.fill();
  ctx.restore();
  text(title, 640, 252, 42, '#33254d', 'center', 900);
  lines.forEach((ln, i) => text(ln, 640, 306 + i * 34, 21, '#5c4d7d', 'center', 600));
  button(btnId, 490, 436, 300, 60, btnLabel, { size: 23 });
}

function drawTitle() {
  // Show the first postcard pair behind the title so the game explains itself.
  S.level = 0;
  drawPanel(LEFT_X, 'left', performance.now());
  drawPanel(RIGHT_X, 'right', performance.now());
  ctx.fillStyle = 'rgba(24,16,46,.55)'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  rr(290, 128, 700, 452, 26); ctx.fillStyle = '#fffaf0'; ctx.fill();
  ctx.restore();
  text('TWIN POSTCARDS', 640, 196, 54, '#33254d', 'center', 900);
  text('Two postcards. One of them is lying.', 640, 244, 23, '#6b5b8e', 'center', 600);
  text('Click every difference — in either picture — before time runs out.', 640, 286, 20, '#5c4d7d', 'center', 600);
  text('Wrong clicks cost 5 seconds. Hints pulse a ring (−50).', 640, 318, 20, '#5c4d7d', 'center', 600);
  text('Six postcards, 5 to 8 differences each. Keyboard: arrows + Enter, H, R, M.', 640, 350, 20, '#5c4d7d', 'center', 600);
  if (S.best > 0) text(`Best score: ${S.best}`, 640, 390, 20, '#b07d2b', 'center', 800);
  button('start', 470, 416, 340, 64, 'Start postcard 1', { size: 25 });
  // level select for unlocked postcards
  LEVELS.forEach((lv, i) => {
    const x = 640 - LEVELS.length * 44 + i * 88;
    const open = i < S.unlocked;
    buttons.push({ id: 'level' + i, x: x - 34, y: 504, w: 68, h: 48 });
    rr(x - 34, 504, 68, 48, 14);
    ctx.fillStyle = open ? '#e9e2fb' : '#ddd6ea'; ctx.fill();
    text(open ? String(i + 1) : '🔒', x, 529, 21, open ? '#33254d' : '#8b84a3', 'center', 800);
  });
}

function draw(now) {
  buttons.length = 0;
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#2b2148'); bg.addColorStop(1, '#1d1830');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // faint desk dots
  ctx.fillStyle = 'rgba(255,247,230,.05)';
  for (let x = 24; x < W; x += 48) for (let y = 20; y < H; y += 48) { ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill(); }

  if (S.screen === 'title') { drawTitle(); return; }

  ctx.save();
  if (now < S.shakeUntil) ctx.translate(Math.sin(now / 18) * 4, 0);
  drawHeader(now);
  drawPanel(LEFT_X, 'left', now);
  drawPanel(RIGHT_X, 'right', now);
  ctx.restore();
  drawFooter(now);

  // floating score popups (drawn over the left picture's coordinates)
  S.floaters = S.floaters.filter((f) => now < f.until);
  for (const f of S.floaters) {
    const t = 1 - (f.until - now) / 1100;
    ctx.save(); ctx.globalAlpha = 1 - t * t;
    text(f.text, LEFT_X + f.x, PANEL_Y + f.y - t * 34, 26, f.col === '#0f7a4d' ? '#7bf1b8' : '#ff8fab', 'center', 900);
    ctx.restore();
  }

  if (S.screen === 'done') {
    overlayCard('Postcard solved! ✉', [
      `${level().name} — every difference found.`,
      `Level score ${S.levelScore} (time + hint bonus included)`,
      `Mistakes: ${S.mistakes} · Total score: ${S.score}`,
    ], `Next: ${LEVELS[S.level + 1].name} →`, 'next');
  } else if (S.screen === 'timeup') {
    const missing = spots().filter((_, i) => !S.found.has(i)).map((s) => s.label);
    overlayCard('Out of time', [
      `${remaining()} still hiding: ${missing.slice(0, 2).join('; ')}${missing.length > 2 ? '…' : ''}`,
      `Score so far: ${S.score}`,
    ], 'Try this postcard again', 'retry');
  } else if (S.screen === 'finale') {
    overlayCard('All six postcards solved! 🏆', [
      `Final score: ${S.score} · Best: ${S.best}`,
      'Every lying postcard, caught. The pier is honest again.',
    ], 'Play again from postcard 1', 'again');
  }
}

// ---------- input ----------
function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
function pressButton(id) {
  sfx.click();
  if (id === 'start') startLevel(0, false);
  else if (id.startsWith('level')) { const i = Number(id.slice(5)); if (i < S.unlocked) startLevel(i, false); }
  else if (id === 'hint') useHint();
  else if (id === 'restart' || id === 'retry') startLevel(S.level, true);
  else if (id === 'sound') { S.muted = !S.muted; store.set('muted', S.muted); }
  else if (id === 'next') startLevel(S.level + 1, true);
  else if (id === 'again') startLevel(0, false);
}
canvas.addEventListener('pointerdown', (e) => {
  const p = toLogical(e);
  for (const b of buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { pressButton(b.id); return; }
  }
  if (S.screen !== 'play') return;
  for (const ox of [LEFT_X, RIGHT_X]) {
    if (p.x >= ox && p.x <= ox + PANEL_W && p.y >= PANEL_Y && p.y <= PANEL_Y + PANEL_H) {
      S.cursor = { x: p.x - ox, y: p.y - PANEL_Y, on: false };
      markAt(p.x - ox, p.y - PANEL_Y);
      return;
    }
  }
});
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'm') { S.muted = !S.muted; store.set('muted', S.muted); return; }
  if (S.screen === 'title' && (k === ' ' || k === 'enter')) { startLevel(0, false); return; }
  if (S.screen === 'done' && (k === ' ' || k === 'enter')) { startLevel(S.level + 1, true); return; }
  if (S.screen === 'timeup' && (k === ' ' || k === 'enter')) { startLevel(S.level, true); return; }
  if (S.screen === 'finale' && (k === ' ' || k === 'enter')) { startLevel(0, false); return; }
  if (S.screen !== 'play') return;
  const step = e.shiftKey ? 28 : 12;
  if (k.startsWith('arrow')) {
    S.cursor.on = true;
    if (k === 'arrowleft') S.cursor.x = Math.max(0, S.cursor.x - step);
    if (k === 'arrowright') S.cursor.x = Math.min(PW, S.cursor.x + step);
    if (k === 'arrowup') S.cursor.y = Math.max(0, S.cursor.y - step);
    if (k === 'arrowdown') S.cursor.y = Math.min(PH, S.cursor.y + step);
  } else if (k === 'enter' || k === ' ') markAt(S.cursor.x, S.cursor.y);
  else if (k === 'h') useHint();
  else if (k === 'r') startLevel(S.level, true);
});

// ---------- resize + loop ----------
function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = Math.round(W * scale * devicePixelRatio);
  canvas.height = Math.round(H * scale * devicePixelRatio);
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
  canvas.style.left = `${(innerWidth - W * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - H * scale) / 2}px`;
  canvas.style.position = 'fixed';
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function frame(now) {
  const dt = Math.min(0.1, (now - S.lastTick) / 1000);
  S.lastTick = now;
  if (S.screen === 'play' && !S.frozen) {
    S.timeLeft -= dt;
    if (S.timeLeft <= 0) { S.timeLeft = 0; timeUp(); }
  }
  S.ripples = S.ripples.filter((r) => now < r.until);
  draw(now);
  requestAnimationFrame(frame);
}

// ---------- screenshot scenes (?shot=cover|play|hint|win) ----------
function setupShot(name) {
  S.frozen = true;
  if (name === 'cover') {
    startLevel(0, false);
    S.found = new Set([0, 3]); S.score = 210; S.streak = 2; S.timeLeft = 118;
    toast('Found: the roof was repainted. 3 to go.', 60000);
  } else if (name === 'play') {
    startLevel(2, false);
    S.found = new Set([0, 1, 3]); S.score = 1240; S.streak = 3; S.timeLeft = 96; S.hints = 2;
    toast('Found: the lamp went out. 4 to go.', 60000);
  } else if (name === 'hint') {
    startLevel(3, false);
    S.found = new Set([0, 4]); S.score = 2310; S.timeLeft = 104; S.hints = 2;
    S.hintIdx = 1; S.hintUntil = performance.now() + 600000;
    S.cursor = { x: 452, y: 150, on: true };
    toast('Hint: watch the pulsing ring (−50).', 60000);
  } else if (name === 'win') {
    startLevel(4, false);
    S.found = new Set(LEVELS[4].diffs.map((_, i) => i));
    S.score = 3980; S.levelScore = 1310; S.mistakes = 1; S.timeLeft = 57;
    S.screen = 'done';
  }
  S.messageUntil = performance.now() + 600000;
}
if (shot) setupShot(shot);
requestAnimationFrame(frame);

// Test hook: lets a headless play-test click real differences and read state.
window.__game = {
  state: () => ({ screen: S.screen, level: S.level, found: S.found.size, remaining: remaining(), score: S.score, timeLeft: Math.round(S.timeLeft), hints: S.hints, mistakes: S.mistakes }),
  spots: () => spots(),
  panel: { leftX: LEFT_X, rightX: RIGHT_X, y: PANEL_Y, w: PANEL_W, h: PANEL_H, logicalW: W, logicalH: H },
  start: (i) => startLevel(i, false),
  hint: () => useHint(),
};
