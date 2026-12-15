// Twin Postcards — six hand-composed postcard scenes, painted entirely with
// canvas shapes (no images, no network). Each scene is a list of items in a
// 600x500 picture space; a level's differences describe how the right-hand
// postcard departs from the left: a colour swapped, an object missing, an
// object moved, grown, flipped, or one extra thing that should not be there.

export const PW = 600, PH = 500;

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); }
function ell(c, x, y, rx, ry, fill) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = fill; c.fill(); }
function tri(c, x1, y1, x2, y2, x3, y3, fill) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath();
  c.fillStyle = fill; c.fill();
}
function line(c, x1, y1, x2, y2, w, col) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.stroke();
}
// Deterministic scatter so both postcards share identical decoration.
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

const PAINTERS = {
  sun(c, it) {
    const r = it.s;
    c.save(); c.translate(it.x, it.y);
    c.strokeStyle = it.c; c.lineWidth = 5; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.4;
      c.beginPath();
      c.moveTo(Math.cos(a) * (r + 6), Math.sin(a) * (r + 6));
      c.lineTo(Math.cos(a) * (r + 18), Math.sin(a) * (r + 18));
      c.stroke();
    }
    circ(c, 0, 0, r, it.c);
    circ(c, -r * 0.35, -r * 0.1, 3.4, '#7a4a12'); circ(c, r * 0.35, -r * 0.1, 3.4, '#7a4a12');
    c.beginPath(); c.arc(0, r * 0.15, r * 0.42, 0.25, Math.PI - 0.25);
    c.lineWidth = 3.4; c.strokeStyle = '#7a4a12'; c.stroke();
    c.restore();
  },
  moon(c, it) {
    circ(c, it.x, it.y, it.s, it.c);
    circ(c, it.x + it.s * 0.45, it.y - it.s * 0.3, it.s * 0.82, it.sky || '#232a52');
    circ(c, it.x - it.s * 0.4, it.y + it.s * 0.35, 4, 'rgba(0,0,0,.12)');
    circ(c, it.x - it.s * 0.15, it.y - it.s * 0.45, 3, 'rgba(0,0,0,.12)');
  },
  cloud(c, it) {
    const s = it.s;
    ell(c, it.x, it.y, s, s * 0.42, it.c);
    ell(c, it.x - s * 0.55, it.y + s * 0.12, s * 0.62, s * 0.34, it.c);
    ell(c, it.x + s * 0.55, it.y + s * 0.1, s * 0.66, s * 0.36, it.c);
    ell(c, it.x + s * 0.05, it.y - s * 0.3, s * 0.55, s * 0.4, it.c);
  },
  bird(c, it) {
    const s = it.s, f = it.flip ? -1 : 1;
    c.save(); c.translate(it.x, it.y); c.scale(f, 1);
    ell(c, 0, 0, s, s * 0.62, it.c);
    circ(c, s * 0.85, -s * 0.45, s * 0.48, it.c);
    tri(c, s * 1.25, -s * 0.5, s * 1.7, -s * 0.32, s * 1.22, -s * 0.18, '#f2a03d');
    circ(c, s * 0.95, -s * 0.55, 2.6, '#22223a');
    ell(c, -s * 0.1, -s * 0.1, s * 0.62, s * 0.34, 'rgba(0,0,0,.18)');
    tri(c, -s * 0.9, 0, -s * 1.55, -s * 0.45, -s * 1.45, s * 0.3, it.c);
    c.restore();
  },
  balloon(c, it) {
    const s = it.s;
    ell(c, it.x, it.y, s * 0.78, s, it.c);
    ell(c, it.x - s * 0.3, it.y - s * 0.35, s * 0.2, s * 0.34, 'rgba(255,255,255,.45)');
    tri(c, it.x - 6, it.y + s * 0.95, it.x + 6, it.y + s * 0.95, it.x, it.y + s * 1.18, it.c);
    line(c, it.x, it.y + s * 1.15, it.x + (it.sway || 4), it.y + s * 1.9, 2, 'rgba(40,30,60,.55)');
  },
  kite(c, it) {
    const s = it.s;
    tri(c, it.x, it.y - s, it.x + s * 0.7, it.y, it.x, it.y + s * 0.2, it.c);
    tri(c, it.x, it.y - s, it.x - s * 0.7, it.y, it.x, it.y + s * 0.2, it.c2 || '#ffd166');
    tri(c, it.x, it.y + s * 0.2, it.x + s * 0.7, it.y, it.x, it.y + s * 1.15, it.c2 || '#ffd166');
    tri(c, it.x, it.y + s * 0.2, it.x - s * 0.7, it.y, it.x, it.y + s * 1.15, it.c);
    c.beginPath(); c.moveTo(it.x, it.y + s * 1.15);
    c.quadraticCurveTo(it.x - 22, it.y + s * 1.7, it.x + 8, it.y + s * 2.3);
    c.lineWidth = 2; c.strokeStyle = 'rgba(40,30,60,.5)'; c.stroke();
    for (const t of [0.35, 0.65, 0.95]) {
      const bx = it.x - 14 + t * 22, by = it.y + s * (1.15 + t * 1.1);
      tri(c, bx - 8, by, bx + 8, by, bx, by + 9, t < 0.6 ? it.c : (it.c2 || '#ffd166'));
    }
  },
  house(c, it) {
    const w = it.s * 2, h = it.s * 1.5, x = it.x - w / 2, y = it.y - h;
    c.fillStyle = it.c; rr(c, x, y, w, h, 4); c.fill();
    tri(c, x - 12, y + 4, x + w + 12, y + 4, it.x, y - it.s * 0.95, it.roof || '#b5524a');
    c.fillStyle = '#6b4632'; rr(c, it.x - 13, it.y - 52, 26, 52, 10); c.fill();
    circ(c, it.x + 7, it.y - 27, 3, '#ffd166');
    for (const dx of [-w * 0.32, w * 0.32]) {
      c.fillStyle = it.lit ? '#ffe9a3' : '#cfe8f5';
      rr(c, it.x + dx - 15, y + 22, 30, 30, 4); c.fill();
      line(c, it.x + dx, y + 22, it.x + dx, y + 52, 3, 'rgba(70,50,40,.6)');
      line(c, it.x + dx - 15, y + 37, it.x + dx + 15, y + 37, 3, 'rgba(70,50,40,.6)');
    }
    if (it.chimney) { c.fillStyle = '#8a5a4a'; c.fillRect(it.x + w * 0.26, y - it.s * 0.95, 18, 40); }
  },
  tree(c, it) {
    const s = it.s;
    c.fillStyle = '#7a4f30'; rr(c, it.x - 7, it.y - s * 0.9, 14, s * 0.9, 6); c.fill();
    circ(c, it.x, it.y - s * 1.45, s * 0.78, it.c);
    circ(c, it.x - s * 0.62, it.y - s * 1.05, s * 0.55, it.c);
    circ(c, it.x + s * 0.62, it.y - s * 1.05, s * 0.55, it.c);
    circ(c, it.x - s * 0.3, it.y - s * 1.6, s * 0.3, 'rgba(255,255,255,.16)');
    if (it.fruit) for (const [dx, dy] of [[-0.5, -1.2], [0.15, -1.75], [0.55, -1.0], [-0.05, -1.15], [0.35, -1.5]])
      circ(c, it.x + dx * s, it.y + dy * s, 6, it.fruit);
  },
  pine(c, it) {
    const s = it.s;
    c.fillStyle = '#6b4632'; c.fillRect(it.x - 6, it.y - 18, 12, 18);
    for (let i = 0; i < 3; i++) {
      const w = s * (1.05 - i * 0.26), yb = it.y - 12 - i * s * 0.52;
      tri(c, it.x - w / 2, yb, it.x + w / 2, yb, it.x, yb - s * 0.78, it.c);
    }
    if (it.snow) tri(c, it.x - 12, it.y - 12 - 2 * s * 0.52 - s * 0.42, it.x + 12, it.y - 12 - 2 * s * 0.52 - s * 0.42, it.x, it.y - 12 - 2 * s * 0.52 - s * 0.78, '#ffffff');
    if (it.ornaments) for (const [dx, dy, col] of [[-0.3, -0.5, '#ef476f'], [0.25, -0.85, '#ffd166'], [-0.12, -1.25, '#4cc9f0'], [0.35, -0.35, '#ffd166']])
      circ(c, it.x + dx * s, it.y + dy * s, 5.5, col);
  },
  boat(c, it) {
    const s = it.s, f = it.flip ? -1 : 1;
    c.save(); c.translate(it.x, it.y); c.scale(f, 1);
    line(c, 0, -s * 1.7, 0, 0, 5, '#6b4632');
    tri(c, 4, -s * 1.65, 4, -s * 0.25, s * 0.95, -s * 0.25, it.sail || '#ffffff');
    tri(c, -4, -s * 1.45, -4, -s * 0.25, -s * 0.7, -s * 0.25, it.sail2 || '#ffd9c0');
    if (it.flag) tri(c, 0, -s * 1.7, s * 0.42, -s * 1.58, 0, -s * 1.44, it.flag);
    c.beginPath();
    c.moveTo(-s * 1.05, 0); c.lineTo(s * 1.05, 0); c.lineTo(s * 0.72, s * 0.48); c.lineTo(-s * 0.72, s * 0.48);
    c.closePath(); c.fillStyle = it.c; c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-s * 1.05, 0, s * 2.1, 7);
    circ(c, -s * 0.4, s * 0.26, 6, '#fff3d6'); circ(c, 0, s * 0.26, 6, '#fff3d6'); circ(c, s * 0.4, s * 0.26, 6, '#fff3d6');
    c.restore();
  },
  lighthouse(c, it) {
    const s = it.s, x = it.x, y = it.y;
    for (let i = 0; i < 4; i++) {
      const wBot = s * (0.62 - i * 0.07), wTop = s * (0.62 - (i + 1) * 0.07), yy = y - i * s * 0.52;
      c.beginPath();
      c.moveTo(x - wBot / 2, yy); c.lineTo(x + wBot / 2, yy);
      c.lineTo(x + wTop / 2, yy - s * 0.52); c.lineTo(x - wTop / 2, yy - s * 0.52);
      c.closePath(); c.fillStyle = i % 2 ? '#ffffff' : it.c; c.fill();
    }
    const top = y - 4 * s * 0.52;
    c.fillStyle = '#33415e'; rr(c, x - s * 0.3, top - s * 0.42, s * 0.6, s * 0.42, 4); c.fill();
    circ(c, x, top - s * 0.21, s * 0.16, it.lamp || '#ffe9a3');
    tri(c, x - s * 0.42, top - s * 0.42, x + s * 0.42, top - s * 0.42, x, top - s * 0.85, '#33415e');
    c.fillStyle = '#5b3a2a'; rr(c, x - 10, y - 38, 20, 38, 9); c.fill();
  },
  lamp(c, it) {
    const s = it.s;
    line(c, it.x, it.y, it.x, it.y - s * 1.8, 6, '#3c4666');
    line(c, it.x, it.y - s * 1.8, it.x + (it.flip ? -s * 0.5 : s * 0.5), it.y - s * 1.95, 5, '#3c4666');
    const lx = it.x + (it.flip ? -s * 0.55 : s * 0.55);
    if (it.glow) { const g = c.createRadialGradient(lx, it.y - s * 1.95, 2, lx, it.y - s * 1.95, s * 0.95); g.addColorStop(0, 'rgba(255,233,163,.75)'); g.addColorStop(1, 'rgba(255,233,163,0)'); circ(c, lx, it.y - s * 1.95, s * 0.95, g); }
    circ(c, lx, it.y - s * 1.95, s * 0.24, it.c);
    ell(c, it.x, it.y + 3, s * 0.42, 6, 'rgba(0,0,0,.18)');
  },
  flower(c, it) {
    const s = it.s;
    line(c, it.x, it.y, it.x, it.y - s * 1.5, 4, '#3e8e4f');
    ell(c, it.x - s * 0.4, it.y - s * 0.7, s * 0.42, s * 0.2, '#57b06a');
    for (let i = 0; i < (it.petals || 6); i++) {
      const a = i * Math.PI * 2 / (it.petals || 6);
      circ(c, it.x + Math.cos(a) * s * 0.55, it.y - s * 1.5 + Math.sin(a) * s * 0.55, s * 0.42, it.c);
    }
    circ(c, it.x, it.y - s * 1.5, s * 0.4, it.center || '#ffd166');
  },
  mushroom(c, it) {
    const s = it.s;
    c.fillStyle = '#f3e5cf'; rr(c, it.x - s * 0.32, it.y - s * 0.85, s * 0.64, s * 0.85, 8); c.fill();
    c.beginPath(); c.arc(it.x, it.y - s * 0.8, s, Math.PI, 0); c.closePath();
    c.fillStyle = it.c; c.fill();
    for (const [dx, dy, r] of [[-0.45, -1.15, 0.16], [0.1, -1.45, 0.2], [0.55, -1.05, 0.13]])
      circ(c, it.x + dx * s, it.y + dy * s, r * s, 'rgba(255,255,255,.85)');
  },
  tent(c, it) {
    const s = it.s;
    tri(c, it.x - s, it.y, it.x + s, it.y, it.x, it.y - s * 1.25, it.c);
    tri(c, it.x, it.y, it.x + s, it.y, it.x, it.y - s * 1.25, 'rgba(0,0,0,.16)');
    tri(c, it.x - s * 0.34, it.y, it.x + s * 0.34, it.y, it.x, it.y - s * 0.78, it.door || '#3a2c4a');
    if (it.flag) { line(c, it.x, it.y - s * 1.25, it.x, it.y - s * 1.62, 3, '#6b4632'); tri(c, it.x, it.y - s * 1.62, it.x + s * 0.4, it.y - s * 1.5, it.x, it.y - s * 1.38, it.flag); }
  },
  campfire(c, it) {
    const s = it.s;
    ell(c, it.x, it.y + 4, s * 1.15, s * 0.3, 'rgba(0,0,0,.25)');
    line(c, it.x - s * 0.8, it.y, it.x + s * 0.8, it.y - s * 0.18, 9, '#6b4632');
    line(c, it.x + s * 0.8, it.y, it.x - s * 0.8, it.y - s * 0.18, 9, '#7d543a');
    const fl = (h, w, col, dx) => { c.beginPath(); c.moveTo(it.x + dx - w, it.y - s * 0.1); c.quadraticCurveTo(it.x + dx - w * 0.4, it.y - h * 0.6, it.x + dx, it.y - h); c.quadraticCurveTo(it.x + dx + w * 0.5, it.y - h * 0.55, it.x + dx + w, it.y - s * 0.1); c.closePath(); c.fillStyle = col; c.fill(); };
    fl(s * (it.tall || 1.5), s * 0.55, '#f2762e', 0);
    fl(s * (it.tall || 1.5) * 0.72, s * 0.38, '#ffb703', -s * 0.08);
    fl(s * (it.tall || 1.5) * 0.45, s * 0.22, '#fff3b0', s * 0.05);
    for (const dx of [-1.05, -0.55, 0.6, 1.1]) ell(c, it.x + dx * s, it.y + 2, 10, 7, '#8d99ae');
  },
  star(c, it) {
    const s = it.s;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? s * 0.45 : s, a = -Math.PI / 2 + i * Math.PI / 5;
      const px = it.x + Math.cos(a) * r, py = it.y + Math.sin(a) * r;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath(); c.fillStyle = it.c; c.fill();
  },
  snowman(c, it) {
    const s = it.s;
    circ(c, it.x, it.y - s * 0.55, s * 0.72, '#ffffff');
    circ(c, it.x, it.y - s * 1.55, s * 0.5, '#ffffff');
    circ(c, it.x - s * 0.16, it.y - s * 1.66, 3.2, '#22223a');
    circ(c, it.x + s * 0.16, it.y - s * 1.66, 3.2, '#22223a');
    tri(c, it.x, it.y - s * 1.56, it.x + s * 0.62, it.y - s * 1.46, it.x, it.y - s * 1.4, '#f2762e');
    c.fillStyle = it.c; rr(c, it.x - s * 0.42, it.y - s * 1.22, s * 0.84, s * 0.24, 8); c.fill();
    rr(c, it.x + s * 0.18, it.y - s * 1.05, s * 0.26, s * 0.55, 7); c.fill();
    line(c, it.x - s * 0.6, it.y - s * 0.85, it.x - s * 1.25, it.y - s * 1.3, 5, '#6b4632');
    line(c, it.x + s * 0.6, it.y - s * 0.85, it.x + s * 1.25, it.y - s * (it.wave ? 1.75 : 1.25), 5, '#6b4632');
    for (const dy of [-0.75, -0.45]) circ(c, it.x, it.y + dy * s, 4, '#22223a');
    if (it.hat) { c.fillStyle = '#33415e'; c.fillRect(it.x - s * 0.52, it.y - s * 2.06, s * 1.04, 7); rr(c, it.x - s * 0.34, it.y - s * 2.5, s * 0.68, s * 0.46, 4); c.fill(); }
  },
  fish(c, it) {
    const s = it.s, f = it.flip ? -1 : 1;
    c.save(); c.translate(it.x, it.y); c.scale(f, 1);
    ell(c, 0, 0, s, s * 0.55, it.c);
    tri(c, -s * 0.85, 0, -s * 1.5, -s * 0.55, -s * 1.5, s * 0.55, it.c);
    if (it.stripes) for (const dx of [-0.35, 0.05, 0.45]) { c.save(); c.beginPath(); c.ellipse(0, 0, s, s * 0.55, 0, 0, 7); c.clip(); c.fillStyle = it.stripes; c.fillRect(dx * s - 5, -s * 0.6, 10, s * 1.2); c.restore(); }
    circ(c, s * 0.55, -s * 0.14, 4, '#10243e'); circ(c, s * 0.58, -s * 0.2, 1.5, '#ffffff');
    ell(c, -s * 0.05, s * 0.28, s * 0.34, s * 0.18, 'rgba(0,0,0,.16)');
    c.restore();
  },
  coral(c, it) {
    const s = it.s;
    c.strokeStyle = it.c; c.lineCap = 'round';
    const branch = (x, y, a, len, w, d) => {
      if (d === 0 || len < 6) { circ(c, x, y, w * 0.75, it.c); return; }
      const nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len;
      line(c, x, y, nx, ny, w, it.c);
      branch(nx, ny, a - 0.45, len * 0.72, w * 0.75, d - 1);
      branch(nx, ny, a + 0.4, len * 0.78, w * 0.75, d - 1);
    };
    branch(it.x, it.y, -Math.PI / 2, s * 0.55, 11, 3);
  },
  turtle(c, it) {
    const s = it.s, f = it.flip ? -1 : 1;
    c.save(); c.translate(it.x, it.y); c.scale(f, 1);
    ell(c, -s * 0.75, s * 0.42, s * 0.34, s * 0.18, '#57b06a');
    ell(c, s * 0.7, s * 0.45, s * 0.38, s * 0.2, '#57b06a');
    c.beginPath(); c.arc(0, s * 0.25, s, Math.PI, 0); c.closePath(); c.fillStyle = it.c; c.fill();
    for (const [dx, dy] of [[-0.45, -0.35], [0.05, -0.55], [0.5, -0.3], [-0.1, -0.12]])
      circ(c, dx * s, s * 0.25 + dy * s, s * 0.2, 'rgba(255,255,255,.22)');
    circ(c, s * 1.12, -s * 0.05, s * 0.3, '#7cc47f');
    circ(c, s * 1.2, -s * 0.14, 3.4, '#10243e');
    c.restore();
  },
  umbrella(c, it) {
    const s = it.s;
    line(c, it.x, it.y, it.x, it.y - s * 1.35, 5, '#6b4632');
    c.beginPath(); c.arc(it.x, it.y - s * 1.3, s, Math.PI, 0); c.closePath(); c.fillStyle = it.c; c.fill();
    c.save(); c.beginPath(); c.arc(it.x, it.y - s * 1.3, s, Math.PI, 0); c.closePath(); c.clip();
    c.fillStyle = it.c2 || '#ffffff';
    for (const dx of [-0.66, 0, 0.66]) tri(c, it.x + dx * s - s * 0.2, it.y - s * 1.3, it.x + dx * s + s * 0.2, it.y - s * 1.3, it.x, it.y - s * 2.35, it.c2 || '#ffffff');
    c.restore();
    circ(c, it.x, it.y - s * 2.32, 5, '#6b4632');
  },
  stall(c, it) {
    const w = it.s * 2.1, x = it.x - w / 2, top = it.y - it.s * 1.9;
    c.fillStyle = '#8a5a3b'; c.fillRect(x + 8, top + 34, 8, it.y - top - 34);
    c.fillRect(x + w - 16, top + 34, 8, it.y - top - 34);
    c.fillStyle = '#a9714b'; rr(c, x, it.y - 52, w, 52, 5); c.fill();
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i % 2 ? '#ffffff' : it.c;
      c.beginPath();
      c.moveTo(x - 8 + i * (w + 16) / 5, top + 36);
      c.lineTo(x - 8 + (i + 1) * (w + 16) / 5, top + 36);
      c.lineTo(x + 6 + (i + 0.72) * (w - 12) / 5, top);
      c.lineTo(x + 6 + (i + 0.28) * (w - 12) / 5, top);
      c.closePath(); c.fill();
    }
    const goods = it.goods || ['#ef476f', '#ffd166', '#57b06a'];
    for (let i = 0; i < 6; i++) circ(c, x + 24 + i * (w - 48) / 5, it.y - 58, 11, goods[i % goods.length]);
    for (let i = 0; i < 5; i++) circ(c, x + 36 + i * (w - 48) / 5, it.y - 74, 10, goods[(i + 1) % goods.length]);
  },
  cat(c, it) {
    const s = it.s, f = it.flip ? -1 : 1;
    c.save(); c.translate(it.x, it.y); c.scale(f, 1);
    c.beginPath(); c.moveTo(-s * 0.8, -s * 0.2);
    c.quadraticCurveTo(-s * 1.5, -s * 0.9, -s * 1.25, -s * (it.tailUp ? 1.7 : 1.15));
    c.lineWidth = s * 0.24; c.strokeStyle = it.c; c.lineCap = 'round'; c.stroke();
    ell(c, 0, -s * 0.45, s * 0.85, s * 0.55, it.c);
    circ(c, s * 0.8, -s * 0.85, s * 0.5, it.c);
    tri(c, s * 0.42, -s * 1.18, s * 0.55, -s * 1.62, s * 0.85, -s * 1.24, it.c);
    tri(c, s * 0.85, -s * 1.24, s * 1.15, -s * 1.6, s * 1.22, -s * 1.1, it.c);
    circ(c, s * 0.95, -s * 0.9, 3.2, '#22223a');
    ell(c, s * 1.22, -s * 0.72, 4.5, 3.2, '#ef8fab');
    if (it.collar) { c.strokeStyle = it.collar; c.lineWidth = 6; c.beginPath(); c.arc(s * 0.62, -s * 0.72, s * 0.42, 0.5, 2.2); c.stroke(); }
    for (const dx of [-0.55, 0.5]) { c.fillStyle = it.c; rr(c, dx * s - 6, -s * 0.42, 12, s * 0.42, 6); c.fill(); }
    c.restore();
  },
  sign(c, it) {
    const s = it.s;
    line(c, it.x, it.y, it.x, it.y - s * 1.7, 7, '#6b4632');
    c.fillStyle = it.c; rr(c, it.x - s * 0.85, it.y - s * 2.15, s * 1.7, s * 0.62, 8); c.fill();
    c.fillStyle = 'rgba(255,255,255,.9)';
    c.font = `700 ${Math.round(s * 0.4)}px system-ui, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(it.text || '!', it.x, it.y - s * 1.83);
  },
  pumpkin(c, it) {
    const s = it.s;
    ell(c, it.x, it.y - s * 0.55, s, s * 0.72, it.c);
    ell(c, it.x - s * 0.45, it.y - s * 0.55, s * 0.5, s * 0.66, 'rgba(0,0,0,.1)');
    ell(c, it.x + s * 0.45, it.y - s * 0.55, s * 0.5, s * 0.66, 'rgba(0,0,0,.1)');
    c.fillStyle = '#3e8e4f'; rr(c, it.x - 5, it.y - s * 1.45, 10, s * 0.3, 4); c.fill();
    if (it.face) {
      tri(c, it.x - s * 0.45, it.y - s * 0.75, it.x - s * 0.18, it.y - s * 0.75, it.x - s * 0.32, it.y - s * 0.45, '#3a2410');
      tri(c, it.x + s * 0.18, it.y - s * 0.75, it.x + s * 0.45, it.y - s * 0.75, it.x + s * 0.32, it.y - s * 0.45, '#3a2410');
      c.beginPath(); c.arc(it.x, it.y - s * 0.42, s * 0.42, 0.3, Math.PI - 0.3);
      c.lineWidth = 6; c.strokeStyle = '#3a2410'; c.stroke();
    }
  },
  teapot(c, it) {
    const s = it.s;
    ell(c, it.x, it.y - s * 0.5, s, s * 0.72, it.c);
    tri(c, it.x - s * 0.85, it.y - s * 0.55, it.x - s * 1.5, it.y - s * 1.05, it.x - s * 0.7, it.y - s * 0.95, it.c);
    c.beginPath(); c.arc(it.x + s * 1.05, it.y - s * 0.55, s * 0.42, -1.2, 1.2);
    c.lineWidth = 8; c.strokeStyle = it.c; c.stroke();
    ell(c, it.x, it.y - s * 1.18, s * 0.42, s * 0.16, 'rgba(0,0,0,.15)');
    circ(c, it.x, it.y - s * 1.34, s * 0.16, it.knob || '#ffd166');
    for (const dx of [-0.4, 0, 0.4]) circ(c, it.x + dx * s, it.y - s * 0.5, 5, 'rgba(255,255,255,.75)');
  },
  present(c, it) {
    const s = it.s;
    c.fillStyle = it.c; rr(c, it.x - s * 0.75, it.y - s * 1.15, s * 1.5, s * 1.15, 5); c.fill();
    c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(it.x - s * 0.75, it.y - s * 1.15, s * 1.5, s * 0.24);
    c.fillStyle = it.ribbon || '#ffd166';
    c.fillRect(it.x - s * 0.13, it.y - s * 1.15, s * 0.26, s * 1.15);
    ell(c, it.x - s * 0.3, it.y - s * 1.32, s * 0.3, s * 0.17, it.ribbon || '#ffd166');
    ell(c, it.x + s * 0.3, it.y - s * 1.32, s * 0.3, s * 0.17, it.ribbon || '#ffd166');
  },
  shell(c, it) {
    const s = it.s;
    c.beginPath(); c.arc(it.x, it.y, s, Math.PI, 0); c.closePath(); c.fillStyle = it.c; c.fill();
    c.strokeStyle = 'rgba(120,60,80,.4)'; c.lineWidth = 3;
    for (const a of [Math.PI * 1.15, Math.PI * 1.35, Math.PI * 1.5, Math.PI * 1.65, Math.PI * 1.85]) {
      c.beginPath(); c.moveTo(it.x, it.y);
      c.lineTo(it.x + Math.cos(a) * s, it.y + Math.sin(a) * s); c.stroke();
    }
    ell(c, it.x, it.y, s * 0.3, s * 0.16, 'rgba(255,255,255,.6)');
  },
  anchor(c, it) {
    const s = it.s;
    c.strokeStyle = it.c; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.arc(it.x, it.y - s * 1.55, s * 0.24, 0, 7); c.stroke();
    line(c, it.x, it.y - s * 1.3, it.x, it.y, 8, it.c);
    line(c, it.x - s * 0.55, it.y - s * 1.05, it.x + s * 0.55, it.y - s * 1.05, 7, it.c);
    c.beginPath(); c.arc(it.x, it.y - s * 0.55, s * 0.72, 0.25, Math.PI - 0.25); c.stroke();
    tri(c, it.x - s * 0.78, it.y - s * 0.32, it.x - s * 0.42, it.y - s * 0.3, it.x - s * 0.66, it.y - s * 0.72, it.c);
    tri(c, it.x + s * 0.78, it.y - s * 0.32, it.x + s * 0.42, it.y - s * 0.3, it.x + s * 0.66, it.y - s * 0.72, it.c);
  },
};

function deco(c, level) {
  const rnd = rng(level.seed);
  const gy = level.groundY;
  if (level.deco === 'stars') {
    for (let i = 0; i < 90; i++) {
      const x = rnd() * PW, y = rnd() * (gy - 30), r = 0.8 + rnd() * 1.9;
      circ(c, x, y, r, `rgba(255,244,214,${0.35 + rnd() * 0.6})`);
    }
  } else if (level.deco === 'snow') {
    for (let i = 0; i < 80; i++) circ(c, rnd() * PW, rnd() * PH, 1 + rnd() * 2.6, 'rgba(255,255,255,.75)');
  } else if (level.deco === 'bubbles') {
    for (let i = 0; i < 46; i++) {
      const x = rnd() * PW, y = rnd() * (gy - 10), r = 2 + rnd() * 6;
      c.beginPath(); c.arc(x, y, r, 0, 7);
      c.strokeStyle = 'rgba(210,245,255,.55)'; c.lineWidth = 1.6; c.stroke();
      circ(c, x - r * 0.35, y - r * 0.35, r * 0.22, 'rgba(255,255,255,.8)');
    }
    c.fillStyle = 'rgba(160,225,255,.10)';
    for (const bx of [70, 230, 410, 540]) { tri(c, bx, 0, bx + 46, 0, bx + 130, gy, 'rgba(170,230,255,.10)'); }
  } else if (level.deco === 'grass') {
    c.strokeStyle = 'rgba(38,110,52,.55)'; c.lineWidth = 2.4; c.lineCap = 'round';
    for (let i = 0; i < 130; i++) {
      const x = rnd() * PW, y = gy + 8 + rnd() * (PH - gy - 14), h = 7 + rnd() * 9;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 2, y - h * 0.6, x + (rnd() * 8 - 4), y - h); c.stroke();
    }
  } else if (level.deco === 'waves') {
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 34; i++) {
      const x = 16 + rnd() * (PW - 60), y = gy + 14 + rnd() * (PH - gy - 26), w = 22 + rnd() * 34;
      c.beginPath(); c.moveTo(x, y);
      c.quadraticCurveTo(x + w * 0.25, y - 6, x + w * 0.5, y);
      c.quadraticCurveTo(x + w * 0.75, y + 6, x + w, y); c.stroke();
    }
  } else if (level.deco === 'plaza') {
    c.strokeStyle = 'rgba(90,60,40,.22)'; c.lineWidth = 3;
    for (let i = 0; i < 6; i++) line(c, 0, gy + 18 + i * 26, PW, gy + 18 + i * 26, 3, 'rgba(90,60,40,.20)');
    for (let i = 0; i < 9; i++) line(c, i * 76 + 20, gy, i * 76 - 30, PH, 3, 'rgba(90,60,40,.16)');
  }
}

export function paintScene(c, level, variant) {
  const g = c.createLinearGradient(0, 0, 0, PH);
  g.addColorStop(0, level.sky[0]); g.addColorStop(1, level.sky[1]);
  c.fillStyle = g; c.fillRect(0, 0, PW, PH);
  if (level.hills) {
    c.fillStyle = level.hills;
    c.beginPath(); c.moveTo(0, level.groundY);
    c.quadraticCurveTo(140, level.groundY - 96, 300, level.groundY - 34);
    c.quadraticCurveTo(450, level.groundY - 104, PW, level.groundY - 44);
    c.lineTo(PW, level.groundY); c.closePath(); c.fill();
  }
  c.fillStyle = level.ground;
  c.fillRect(0, level.groundY, PW, PH - level.groundY);
  if (level.path) {
    c.fillStyle = level.path;
    c.beginPath();
    c.moveTo(258, PH); c.lineTo(316, level.groundY); c.lineTo(356, level.groundY); c.lineTo(452, PH);
    c.closePath(); c.fill();
  }
  deco(c, level);
  const items = variant === 'right' ? rightItems(level) : level.items;
  for (const it of items) PAINTERS[it.kind](c, it);
  // Postcard vignette, identical on both sides.
  const v = c.createRadialGradient(PW / 2, PH / 2, PH * 0.42, PW / 2, PH / 2, PH * 0.85);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(30,16,50,.16)');
  c.fillStyle = v; c.fillRect(0, 0, PW, PH);
}

export function rightItems(level) {
  const out = [];
  for (const it of level.items) {
    const d = level.diffs.find((x) => x.item === it.id);
    if (!d) { out.push(it); continue; }
    if (d.alt === null) continue;               // missing on the right
    out.push({ ...it, ...d.alt });
  }
  for (const d of level.diffs) if (d.extra) out.push(d.extra);
  return out;
}

// Where each difference sits, in picture coordinates (same spot both sides).
export function diffSpots(level) {
  return level.diffs.map((d) => {
    const base = d.extra || level.items.find((i) => i.id === d.item);
    const moved = d.alt && (d.alt.x !== undefined || d.alt.y !== undefined);
    return {
      x: d.cx ?? (moved ? ((base.x + (d.alt.x ?? base.x)) / 2) : base.x),
      y: d.cy ?? (moved ? ((base.y + (d.alt.y ?? base.y)) / 2) : base.y) + (d.dy || 0),
      r: d.r || 46,
      label: d.label,
    };
  });
}

export const LEVELS = [
  {
    name: 'Harbor Dawn', sub: 'Two postcards from the same pier. One of them is lying.',
    seed: 1103, sky: ['#ffd9a0', '#fff3d6'], hills: '#e8a87c', ground: '#2e8fb8', groundY: 348, deco: 'waves', time: 150,
    items: [
      { id: 'sun', kind: 'sun', x: 96, y: 84, s: 34, c: '#ffb703' },
      { id: 'cloud1', kind: 'cloud', x: 300, y: 66, s: 46, c: '#ffffff' },
      { id: 'cloud2', kind: 'cloud', x: 492, y: 108, s: 36, c: '#fff6ea' },
      { id: 'bird1', kind: 'bird', x: 408, y: 150, s: 17, c: '#4a6fa5' },
      { id: 'bird2', kind: 'bird', x: 196, y: 168, s: 13, c: '#7fb3d5' },
      { id: 'light', kind: 'lighthouse', x: 528, y: 352, s: 62, c: '#e4572e', lamp: '#ffe9a3' },
      { id: 'house', kind: 'house', x: 128, y: 352, s: 52, c: '#fff1dd', roof: '#b5524a', chimney: true },
      { id: 'boat', kind: 'boat', x: 318, y: 412, s: 58, c: '#c0392b', sail: '#ffffff', sail2: '#ffd9c0', flag: '#ef476f' },
      { id: 'boat2', kind: 'boat', x: 116, y: 452, s: 34, c: '#2a6f97', sail: '#fff6ea', sail2: '#cfe8f5' },
      { id: 'farboat', kind: 'boat', x: 430, y: 372, s: 22, c: '#7a5c8e', sail: '#fff6ea', sail2: '#ffe9ec' },
      { id: 'anchor', kind: 'anchor', x: 472, y: 468, s: 34, c: '#33415e' },
      { id: 'shell', kind: 'shell', x: 222, y: 478, s: 20, c: '#ffb3c1' },
    ],
    diffs: [
      { item: 'sun', label: 'the sun changed colour', alt: { c: '#f2762e' }, r: 52 },
      { item: 'boat', label: 'the sail flag vanished', alt: { flag: null }, cx: 318, cy: 312, r: 40 },
      { item: 'bird1', label: 'a gull flew the other way', alt: { flip: true }, r: 40 },
      { item: 'house', label: 'the roof was repainted', alt: { roof: '#2a6f97' }, cx: 128, cy: 268, r: 52 },
      { item: 'shell', label: 'the shell is gone', alt: null, cx: 222, cy: 460, r: 38 },
    ],
  },
  {
    name: 'Garden Tea', sub: 'Tea is poured, the cat is innocent, the garden is not.',
    seed: 2207, sky: ['#aee3ff', '#eafbf3'], hills: '#9fd8a8', ground: '#6fbf73', groundY: 356, deco: 'grass', path: '#f2ddae', time: 150,
    items: [
      { id: 'sun', kind: 'sun', x: 516, y: 78, s: 32, c: '#ffd166' },
      { id: 'cloud', kind: 'cloud', x: 150, y: 70, s: 44, c: '#ffffff' },
      { id: 'kite', kind: 'kite', x: 330, y: 96, s: 34, c: '#ef476f', c2: '#ffd166' },
      { id: 'tree', kind: 'tree', x: 92, y: 372, s: 66, c: '#3e8e4f', fruit: '#e4572e' },
      { id: 'tree2', kind: 'tree', x: 512, y: 380, s: 52, c: '#57b06a' },
      { id: 'house', kind: 'house', x: 300, y: 362, s: 48, c: '#fff6ea', roof: '#8a5a8e' },
      { id: 'cat', kind: 'cat', x: 442, y: 448, s: 30, c: '#f2a65a', collar: '#ef476f' },
      { id: 'teapot', kind: 'teapot', x: 168, y: 462, s: 34, c: '#4cc9f0', knob: '#ffd166' },
      { id: 'fl1', kind: 'flower', x: 60, y: 470, s: 17, c: '#ef476f' },
      { id: 'fl2', kind: 'flower', x: 248, y: 486, s: 15, c: '#ffd166', center: '#e4572e' },
      { id: 'fl3', kind: 'flower', x: 552, y: 478, s: 16, c: '#b388eb' },
      { id: 'mush', kind: 'mushroom', x: 368, y: 472, s: 24, c: '#e4572e' },
      { id: 'bird', kind: 'bird', x: 452, y: 176, s: 14, c: '#ef476f' },
    ],
    diffs: [
      { item: 'tree', label: 'the apples turned purple', alt: { fruit: '#7b2d8e' }, cx: 92, cy: 272, r: 58 },
      { item: 'kite', label: 'the kite swapped its colours', alt: { c: '#2a9d8f', c2: '#ef476f' }, r: 50 },
      { item: 'cat', label: 'the cat lost its collar', alt: { collar: null }, cx: 442, cy: 424, r: 42 },
      { item: 'fl2', label: 'a flower grew extra petals', alt: { petals: 9, c: '#ff8fab' }, cx: 248, cy: 462, r: 38 },
      { item: 'mush', label: 'the mushroom shrank', alt: { s: 14 }, cx: 368, cy: 448, r: 40 },
      { extra: { id: 'x1', kind: 'balloon', x: 206, y: 190, s: 26, c: '#06d6a0' }, label: 'a balloon appeared', r: 44 },
    ],
  },
  {
    name: 'Night Camp', sub: 'Someone rearranged the campsite while you slept.',
    seed: 3311, sky: ['#141b3d', '#2c3566'], hills: '#1e2a4a', ground: '#24382e', groundY: 368, deco: 'stars', time: 140,
    items: [
      { id: 'moon', kind: 'moon', x: 474, y: 82, s: 36, c: '#f7ead1', sky: '#1a2148' },
      { id: 'firefly1', kind: 'star', x: 96, y: 300, s: 7, c: '#d9f99d' },
      { id: 'firefly2', kind: 'star', x: 492, y: 286, s: 6, c: '#fef08a' },
      { id: 'firefly3', kind: 'star', x: 386, y: 210, s: 6, c: '#d9f99d' },
      { id: 'star1', kind: 'star', x: 120, y: 70, s: 17, c: '#ffe9a3' },
      { id: 'star2', kind: 'star', x: 300, y: 120, s: 12, c: '#fff3d6' },
      { id: 'pine1', kind: 'pine', x: 64, y: 386, s: 78, c: '#1f5c40' },
      { id: 'pine2', kind: 'pine', x: 548, y: 392, s: 66, c: '#27694a' },
      { id: 'pine3', kind: 'pine', x: 168, y: 378, s: 48, c: '#2e7d55' },
      { id: 'tent', kind: 'tent', x: 300, y: 436, s: 84, c: '#f2762e', door: '#3a2c4a', flag: '#ffd166' },
      { id: 'fire', kind: 'campfire', x: 452, y: 462, s: 34, tall: 1.5 },
      { id: 'lamp', kind: 'lamp', x: 128, y: 466, s: 34, c: '#ffe9a3', glow: true },
      { id: 'mush', kind: 'mushroom', x: 540, y: 472, s: 20, c: '#b388eb' },
      { id: 'owl', kind: 'bird', x: 210, y: 196, s: 15, c: '#c98f4e' },
      { id: 'present', kind: 'present', x: 196, y: 470, s: 26, c: '#2a9d8f', ribbon: '#ffd166' },
    ],
    diffs: [
      { item: 'moon', label: 'the moon turned blue', alt: { c: '#a9d6ff' }, r: 50 },
      { item: 'tent', label: 'the tent flag changed colour', alt: { flag: '#4cc9f0' }, cx: 300, cy: 312, r: 42 },
      { item: 'fire', label: 'the fire burned taller', alt: { tall: 2.15 }, cx: 452, cy: 420, r: 48 },
      { item: 'lamp', label: 'the lamp went out', alt: { c: '#5a6480', glow: false }, cx: 147, cy: 400, r: 44 },
      { item: 'star1', label: 'a star fell out of the sky', alt: null, r: 36 },
      { item: 'present', label: 'the parcel was rewrapped', alt: { c: '#ef476f', ribbon: '#ffffff' }, cx: 196, cy: 440, r: 42 },
      { extra: { id: 'x1', kind: 'star', x: 396, y: 66, s: 15, c: '#ffd166' }, label: 'a new star appeared', r: 36 },
    ],
  },
  {
    name: 'Market Morning', sub: 'The stalls opened early. The prices are not the only trick.',
    seed: 4417, sky: ['#ffe3b3', '#fff8ea'], hills: '#f2c094', ground: '#e8c39a', groundY: 364, deco: 'plaza', time: 140,
    items: [
      { id: 'sun', kind: 'sun', x: 84, y: 76, s: 30, c: '#ffb703' },
      { id: 'cloud', kind: 'cloud', x: 420, y: 62, s: 42, c: '#ffffff' },
      { id: 'balloon1', kind: 'balloon', x: 240, y: 110, s: 28, c: '#ef476f' },
      { id: 'balloon2', kind: 'balloon', x: 540, y: 150, s: 23, c: '#4cc9f0' },
      { id: 'stall1', kind: 'stall', x: 150, y: 420, s: 62, c: '#e4572e', goods: ['#ef476f', '#ffd166', '#57b06a'] },
      { id: 'stall2', kind: 'stall', x: 452, y: 420, s: 62, c: '#2a9d8f', goods: ['#f2762e', '#b388eb', '#ffd166'] },
      { id: 'sign', kind: 'sign', x: 302, y: 448, s: 34, c: '#8a5a3b', text: 'SALE' },
      { id: 'cat', kind: 'cat', x: 84, y: 478, s: 24, c: '#5a6480', flip: true },
      { id: 'pumpkin', kind: 'pumpkin', x: 520, y: 482, s: 28, c: '#f2762e' },
      { id: 'umbrella', kind: 'umbrella', x: 356, y: 486, s: 40, c: '#ffd166', c2: '#ffffff' },
      { id: 'bird', kind: 'bird', x: 330, y: 168, s: 13, c: '#8a5a8e' },
      { id: 'bunting1', kind: 'star', x: 120, y: 196, s: 10, c: '#ffd166' },
      { id: 'bunting2', kind: 'star', x: 470, y: 120, s: 9, c: '#ffb3c1' },
    ],
    diffs: [
      { item: 'stall1', label: 'the awning changed colour', alt: { c: '#4361ee' }, cx: 150, cy: 330, r: 62 },
      { item: 'sign', label: 'the sign says something else', alt: { text: 'OPEN' }, cx: 302, cy: 386, r: 50 },
      { item: 'balloon1', label: 'a balloon drifted away', alt: { x: 292, y: 84 }, r: 52 },
      { item: 'pumpkin', label: 'the pumpkin grew a face', alt: { face: true }, cx: 520, cy: 464, r: 42 },
      { item: 'umbrella', label: 'the parasol swapped colours', alt: { c: '#ef476f', c2: '#ffd166' }, cx: 356, cy: 420, r: 52 },
      { item: 'cat', label: 'the cat turned around', alt: { flip: false }, cx: 84, cy: 456, r: 40 },
      { item: 'stall2', label: 'the fruit changed', alt: { goods: ['#06d6a0', '#ef476f', '#4cc9f0'] }, cx: 452, cy: 356, r: 54 },
    ],
  },
  {
    name: 'Snow Village', sub: 'Fresh snow, warm windows, and eight quiet lies.',
    seed: 5521, sky: ['#7f9fd4', '#dbeafe'], hills: '#c9dcf5', ground: '#f4f9ff', groundY: 372, deco: 'snow', time: 130,
    items: [
      { id: 'moon', kind: 'moon', x: 92, y: 76, s: 30, c: '#f7ead1', sky: '#8fb0dc' },
      { id: 'cloud', kind: 'cloud', x: 330, y: 64, s: 44, c: '#ffffff' },
      { id: 'house1', kind: 'house', x: 150, y: 388, s: 54, c: '#f6e3ce', roof: '#7a4a5e', lit: true, chimney: true },
      { id: 'house2', kind: 'house', x: 462, y: 388, s: 48, c: '#e3ecfa', roof: '#4361ee', lit: true },
      { id: 'pine', kind: 'pine', x: 306, y: 396, s: 72, c: '#1f5c40', snow: true, ornaments: true },
      { id: 'snowman', kind: 'snowman', x: 92, y: 478, s: 40, c: '#e4572e', hat: true },
      { id: 'lamp', kind: 'lamp', x: 536, y: 472, s: 34, c: '#ffe9a3', glow: true, flip: true },
      { id: 'present1', kind: 'present', x: 240, y: 478, s: 27, c: '#e4572e', ribbon: '#ffd166' },
      { id: 'present2', kind: 'present', x: 368, y: 484, s: 22, c: '#2a9d8f', ribbon: '#ffffff' },
      { id: 'bird', kind: 'bird', x: 520, y: 150, s: 14, c: '#e4572e' },
      { id: 'star', kind: 'star', x: 306, y: 236, s: 15, c: '#ffd166' },
    ],
    diffs: [
      { item: 'snowman', label: 'the scarf changed and he waves', alt: { c: '#2a9d8f', wave: true }, cx: 92, cy: 420, r: 56 },
      { item: 'house2', label: 'the roof was repainted', alt: { roof: '#e4572e' }, cx: 462, cy: 300, r: 52 },
      { item: 'house1', label: 'the windows went dark', alt: { lit: false }, cx: 150, cy: 336, r: 56 },
      { item: 'star', label: 'the tree-topper vanished', alt: null, r: 36 },
      { item: 'present1', label: 'the ribbon changed colour', alt: { ribbon: '#4cc9f0' }, cx: 240, cy: 450, r: 42 },
      { item: 'bird', label: 'the robin moved house', alt: { x: 452, y: 196 }, r: 54 },
      { item: 'lamp', label: 'the lamp swung the other way', alt: { flip: false }, cx: 536, cy: 410, r: 50 },
      { extra: { id: 'x1', kind: 'mushroom', x: 452, y: 482, s: 18, c: '#4cc9f0' }, label: 'a mushroom in the snow?', cx: 452, cy: 456, r: 38 },
    ],
  },
  {
    name: 'Rainbow Reef', sub: 'Under the pier, everything shimmers — count carefully.',
    seed: 6637, sky: ['#0b5e7a', '#1288a8'], ground: '#e8d8a8', groundY: 428, deco: 'bubbles', time: 130,
    items: [
      { id: 'turtle', kind: 'turtle', x: 150, y: 150, s: 46, c: '#2e8b6e' },
      { id: 'fish1', kind: 'fish', x: 392, y: 110, s: 34, c: '#ffb703', stripes: '#e4572e' },
      { id: 'fish2', kind: 'fish', x: 508, y: 210, s: 26, c: '#ef476f', flip: true },
      { id: 'fish3', kind: 'fish', x: 262, y: 252, s: 22, c: '#4cc9f0' },
      { id: 'fish4', kind: 'fish', x: 96, y: 300, s: 19, c: '#b388eb' },
      { id: 'coral1', kind: 'coral', x: 84, y: 472, s: 64, c: '#ff7b9c' },
      { id: 'coral2', kind: 'coral', x: 520, y: 478, s: 54, c: '#f2762e' },
      { id: 'shell', kind: 'shell', x: 300, y: 478, s: 26, c: '#ffb3c1' },
      { id: 'star', kind: 'star', x: 410, y: 462, s: 24, c: '#f2a03d' },
      { id: 'anchor', kind: 'anchor', x: 196, y: 486, s: 32, c: '#5a6480' },
      { id: 'present', kind: 'present', x: 470, y: 352, s: 24, c: '#8a5a3b', ribbon: '#ffd166' },
      { id: 'weed', kind: 'coral', x: 356, y: 486, s: 38, c: '#2e8b6e' },
      { id: 'fish5', kind: 'fish', x: 150, y: 392, s: 15, c: '#ffd166', flip: true },
    ],
    diffs: [
      { item: 'turtle', label: 'the turtle turned around', alt: { flip: true }, cx: 150, cy: 140, r: 58 },
      { item: 'fish1', label: 'the stripes changed colour', alt: { stripes: '#4361ee' }, cx: 392, cy: 110, r: 48 },
      { item: 'fish2', label: 'a fish changed colour', alt: { c: '#06d6a0' }, cx: 508, cy: 210, r: 44 },
      { item: 'coral1', label: 'the coral turned violet', alt: { c: '#9b5de5' }, cx: 84, cy: 420, r: 52 },
      { item: 'star', label: 'the starfish grew', alt: { s: 36 }, cx: 410, cy: 462, r: 46 },
      { item: 'shell', label: 'the shell is gone', alt: null, r: 40 },
      { item: 'fish4', label: 'a little fish swam off', alt: { x: 158, y: 258 }, r: 52 },
      { extra: { id: 'x1', kind: 'fish', x: 330, y: 356, s: 18, c: '#ffd166', flip: true }, label: 'an extra fish joined', r: 40 },
    ],
  },
];
