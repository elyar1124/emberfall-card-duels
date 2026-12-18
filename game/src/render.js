// Emberfall renderer: one pure canvas draw of the whole 1280x720 table.
// The browser glue animates it; tools/make-shots.mjs renders single frames
// of exactly this code for the screenshots. Layout rectangles are computed
// once here and shared with the input handler, so what you click is what
// you see.

import { DUELS, SUITS, cardDef } from './cards.js';
import { BURST_AT, BURST_DAMAGE, foeIntent } from './engine.js';

export const VIEW = { width: 1280, height: 720 };

const SERIF = 'Georgia, "Noto Serif", "DejaVu Serif", serif';
const SANS = '"Segoe UI", "Noto Sans", "DejaVu Sans", sans-serif';

const INK = '#f7ead2';
const MUTED = '#c9b896';
const GOLD = '#ffd94d';
const EMBER = '#ff7a3c';
const BLOOD = '#ff5470';
const MINT = '#7ed957';

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill, stroke) {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
}

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, maxWidth) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

// --- Suit icons, drawn as paths so no font glyph is ever needed ----------
export function drawSuit(ctx, suit, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const s = size;
  if (suit === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.75, -s * 0.25, s * 0.6, s * 0.45, s * 0.34, s * 0.78);
    ctx.bezierCurveTo(s * 0.12, s * 1.02, -s * 0.12, s * 1.02, -s * 0.34, s * 0.78);
    ctx.bezierCurveTo(-s * 0.72, s * 0.38, -s * 0.5, -s * 0.3, 0, -s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.28);
    ctx.bezierCurveTo(s * 0.34, s * 0.12, s * 0.3, s * 0.52, 0, s * 0.72);
    ctx.bezierCurveTo(-s * 0.3, s * 0.52, -s * 0.34, s * 0.12, 0, -s * 0.28);
    ctx.fill();
  } else if (suit === 'wave') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.62, -s * 0.1, s * 0.78, s * 0.3, s * 0.78, s * 0.52);
    ctx.bezierCurveTo(s * 0.78, s * 0.95, -s * 0.78, s * 0.95, -s * 0.78, s * 0.52);
    ctx.bezierCurveTo(-s * 0.78, s * 0.3, -s * 0.62, -s * 0.1, 0, -s);
    ctx.fill();
    ctx.fillStyle = 'rgba(230,250,255,0.8)';
    ctx.beginPath();
    ctx.arc(-s * 0.26, s * 0.42, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (suit === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, s * 0.85);
    ctx.bezierCurveTo(-s * 0.75, -s * 0.35, s * 0.1, -s * 0.95, s * 0.82, -s * 0.9);
    ctx.bezierCurveTo(s * 0.85, s * 0.15, s * 0.25, s * 0.85, -s * 0.7, s * 0.85);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,20,0.55)';
    ctx.lineWidth = Math.max(1.5, s * 0.09);
    ctx.beginPath();
    ctx.moveTo(-s * 0.62, s * 0.78);
    ctx.quadraticCurveTo(0, 0, s * 0.72, -s * 0.8);
    ctx.stroke();
  } else if (suit === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? s : s * 0.45;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else { // ash: a spiral of cinders
    ctx.lineWidth = Math.max(2, s * 0.16);
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 4.4; a += 0.25) {
      const r = s * (0.12 + a / (Math.PI * 5.2));
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * 0.55, -s * 0.72, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// --- Background: the Lantern Court at night -------------------------------
function drawBackground(ctx, time, mood) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  if (mood === 'lose') { sky.addColorStop(0, '#17121c'); sky.addColorStop(0.6, '#241a20'); sky.addColorStop(1, '#120d10'); }
  else if (mood === 'win') { sky.addColorStop(0, '#2a1c3e'); sky.addColorStop(0.55, '#5c2e1e'); sky.addColorStop(1, '#2e1a12'); }
  else { sky.addColorStop(0, '#141b38'); sky.addColorStop(0.55, '#2c1e3e'); sky.addColorStop(1, '#1d1420'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Moon with halo.
  const moon = ctx.createRadialGradient(1130, 92, 8, 1130, 92, 130);
  moon.addColorStop(0, mood === 'lose' ? 'rgba(190,180,200,0.5)' : 'rgba(255,236,190,0.75)');
  moon.addColorStop(1, 'rgba(255,236,190,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(980, -60, 300, 300);
  ctx.fillStyle = mood === 'lose' ? '#b8aec4' : '#ffeec2';
  ctx.beginPath(); ctx.arc(1130, 92, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(180,160,120,0.35)';
  ctx.beginPath(); ctx.arc(1118, 82, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1144, 104, 5, 0, Math.PI * 2); ctx.fill();

  // Rooftop silhouettes with upturned eaves.
  ctx.fillStyle = 'rgba(10,10,24,0.85)';
  const roofs = [[-40, 300, 300, 46], [210, 332, 260, 40], [820, 326, 300, 42], [1060, 292, 280, 48]];
  for (const [x, y, w, h] of roofs) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - h, x + w, y);
    ctx.lineTo(x + w - 18, y + 16);
    ctx.quadraticCurveTo(x + w / 2, y - h + 26, x + 18, y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + 26, y + 12, w - 52, 90);
  }
  // Lit windows.
  ctx.fillStyle = 'rgba(255,190,90,0.75)';
  const windows = [[70, 348], [128, 348], [300, 372], [920, 366], [986, 366], [1160, 338], [1218, 338]];
  for (const [x, y] of windows) ctx.fillRect(x, y, 16, 22);

  // Strings of paper lanterns, gently flickering.
  for (let row = 0; row < 2; row += 1) {
    const yBase = 54 + row * 64;
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, yBase - 26);
    ctx.quadraticCurveTo(VIEW.width / 2, yBase + 44, VIEW.width + 10, yBase - 26);
    ctx.stroke();
    for (let i = 0; i < 9; i += 1) {
      const t = (i + 0.5) / 9;
      const x = t * VIEW.width;
      const y = yBase - 26 + Math.sin(t * Math.PI) * 52 + 16;
      const flicker = 0.82 + 0.18 * Math.sin(time * 2.4 + i * 1.7 + row * 3);
      const glow = ctx.createRadialGradient(x, y, 2, x, y, 46);
      const warm = mood === 'lose' ? '150,140,170' : '255,166,66';
      glow.addColorStop(0, `rgba(${warm},${0.5 * flicker})`);
      glow.addColorStop(1, `rgba(${warm},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(x - 46, y - 46, 92, 92);
      ctx.fillStyle = mood === 'lose' ? '#6b6076' : (i % 3 === 0 ? '#ff8a4d' : i % 3 === 1 ? '#ffc24d' : '#ff6b6b');
      ctx.beginPath();
      ctx.ellipse(x, y, 13, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(90,40,10,0.8)';
      ctx.fillRect(x - 6, y - 19, 12, 4);
      ctx.fillRect(x - 6, y + 15, 12, 4);
    }
  }

  // The duelling table: a broad felt ellipse with a gilt rim.
  const table = ctx.createRadialGradient(640, 430, 80, 640, 430, 620);
  table.addColorStop(0, mood === 'lose' ? '#2c2430' : '#3d2b4d');
  table.addColorStop(0.75, mood === 'lose' ? '#211a26' : '#2e2040');
  table.addColorStop(1, 'rgba(20,14,28,0)');
  ctx.fillStyle = table;
  ctx.beginPath();
  ctx.ellipse(640, 445, 640, 300, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,77,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(640, 445, 596, 272, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,201,77,0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(640, 445, 470, 205, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// --- Avatars ---------------------------------------------------------------
const FOE_LOOKS = [
  { robe: '#7a2c14', trim: '#ff9a4d', eyes: '#ffd94d' },
  { robe: '#1e4d2a', trim: '#7ed957', eyes: '#d8ffb0' },
  { robe: '#14425e', trim: '#39c2d7', eyes: '#bdf3ff' },
  { robe: '#5e4a10', trim: '#ffd94d', eyes: '#fff3b0' },
  { robe: '#2c2138', trim: '#c9a7eb', eyes: '#ff5470' },
];

function drawAvatar(ctx, cx, cy, r, look, isPlayer, hpFrac) {
  ctx.save();
  // Medallion.
  const ring = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  ring.addColorStop(0, '#ffe9a8');
  ring.addColorStop(0.5, '#b8862e');
  ring.addColorStop(1, '#ffe9a8');
  ctx.fillStyle = ring;
  ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2); ctx.fill();
  const inner = ctx.createRadialGradient(cx, cy - r * 0.4, 6, cx, cy, r);
  inner.addColorStop(0, '#3a2c52');
  inner.addColorStop(1, '#191024');
  ctx.fillStyle = inner;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.clip();

  // Hooded robe.
  ctx.fillStyle = look.robe;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.78, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.72, cy - r * 0.55, cx, cy - r * 0.82);
  ctx.quadraticCurveTo(cx + r * 0.72, cy - r * 0.55, cx + r * 0.78, cy + r);
  ctx.closePath();
  ctx.fill();
  // Hood shadow and face.
  ctx.fillStyle = '#120c1c';
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.28, r * 0.42, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = look.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.28, r * 0.46, r * 0.54, 0, Math.PI * 0.95, Math.PI * 2.05);
  ctx.stroke();
  // Glowing eyes (dim as HP falls).
  ctx.fillStyle = look.eyes;
  ctx.globalAlpha = 0.35 + 0.65 * Math.max(0, hpFrac);
  ctx.beginPath(); ctx.ellipse(cx - r * 0.17, cy - r * 0.3, r * 0.075, r * 0.045, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + r * 0.17, cy - r * 0.3, r * 0.075, r * 0.045, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  // Robe trim V and clasp.
  ctx.strokeStyle = look.trim;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.3, cy + r * 0.18);
  ctx.lineTo(cx, cy + r * 0.62);
  ctx.lineTo(cx + r * 0.3, cy + r * 0.18);
  ctx.stroke();
  ctx.fillStyle = look.trim;
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.62, r * 0.09, 0, Math.PI * 2); ctx.fill();
  if (isPlayer) {
    // The keeper's lantern staff.
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.62, cy + r);
    ctx.lineTo(cx + r * 0.62, cy - r * 0.72);
    ctx.stroke();
    const glow = ctx.createRadialGradient(cx + r * 0.62, cy - r * 0.86, 2, cx + r * 0.62, cy - r * 0.86, r * 0.55);
    glow.addColorStop(0, 'rgba(255,190,80,0.85)');
    glow.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx + r * 0.05, cy - r * 1.45, r * 1.15, r * 1.15);
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.62, cy - r * 0.86, r * 0.15, r * 0.19, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// --- Cards -----------------------------------------------------------------
const RARITY = {
  common: { stripe: '#a8b6c4', label: 'COMMON' },
  uncommon: { stripe: '#39c2d7', label: 'UNCOMMON' },
  rare: { stripe: '#ffd94d', label: 'RARE' },
};

function cardStatsLine(def) {
  const parts = [];
  if (def.dmg) parts.push(`DMG ${def.dmg}${def.hits ? `×${def.hits}` : ''}`);
  if (def.ward) parts.push(`WARD ${def.ward}`);
  if (def.heal) parts.push(`HEAL ${def.heal}`);
  if (def.smolder) parts.push(`SMOLDER ${def.smolder}`);
  if (def.fury) parts.push(`FURY +${def.fury}`);
  if (def.draw) parts.push(`DRAW ${def.draw}`);
  return parts.join(' · ');
}

export function drawCard(ctx, x, y, w, h, def, opts = {}) {
  const suit = SUITS[def.suit];
  const scale = w / 156;
  ctx.save();
  if (opts.lift) y -= opts.lift;
  // Shadow + body.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(ctx, x + 4, y + 7, w, h, 13 * scale);
  ctx.fill();
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, '#fff6e0');
  body.addColorStop(0.55, '#f3e3c2');
  body.addColorStop(1, '#e6cf9f');
  rr(ctx, x, y, w, h, 13 * scale);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = opts.selected ? GOLD : opts.playable ? suit.color : '#7a6242';
  ctx.lineWidth = opts.selected || opts.playable ? 3.5 : 2;
  ctx.stroke();
  if (opts.dim) { ctx.fillStyle = 'rgba(30,22,40,0.42)'; rr(ctx, x, y, w, h, 13 * scale); ctx.fill(); }

  // Rarity stripe + name.
  ctx.fillStyle = RARITY[def.rarity].stripe;
  rr(ctx, x + 6 * scale, y + 6 * scale, w - 12 * scale, 5 * scale, 2.5 * scale);
  ctx.fill();
  let nameSize = Math.max(12, 16.5 * scale);
  ctx.font = `700 ${nameSize}px ${SERIF}`;
  while (ctx.measureText(def.name).width > w - 52 * scale && nameSize > 10) {
    nameSize -= 0.5;
    ctx.font = `700 ${nameSize}px ${SERIF}`;
  }
  text(ctx, def.name, x + w / 2 + 13 * scale, y + 27 * scale, `700 ${nameSize}px ${SERIF}`, '#33241a', 'center');

  // Art window: suit-coloured sky, big suit emblem, kind banner.
  const ax = x + 10 * scale; const ay = y + 42 * scale;
  const aw = w - 20 * scale; const ah = h * 0.34;
  const art = ctx.createLinearGradient(ax, ay, ax, ay + ah);
  art.addColorStop(0, suit.deep);
  art.addColorStop(1, suit.color);
  rr(ctx, ax, ay, aw, ah, 9 * scale);
  ctx.fillStyle = art;
  ctx.fill();
  ctx.save();
  rr(ctx, ax, ay, aw, ah, 9 * scale);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.arc(ax + aw * 0.78, ay + ah * 0.24, ah * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + aw * 0.16, ay + ah * 0.92, ah * 0.42, 0, Math.PI * 2); ctx.fill();
  drawSuit(ctx, def.suit, ax + aw / 2, ay + ah / 2, ah * 0.36, 'rgba(255,248,230,0.96)');
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,60,25,0.6)';
  ctx.lineWidth = 1.5;
  rr(ctx, ax, ay, aw, ah, 9 * scale);
  ctx.stroke();

  // Cost gem.
  const gemR = 17 * scale;
  const gem = ctx.createRadialGradient(x + gemR - 4, y + gemR - 5, 2, x + gemR, y + gemR, gemR + 3);
  gem.addColorStop(0, '#ffe9a8');
  gem.addColorStop(0.55, '#ff9a3c');
  gem.addColorStop(1, '#c24e12');
  ctx.fillStyle = gem;
  ctx.beginPath(); ctx.arc(x + gemR + 2, y + gemR + 2, gemR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a3a10';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, String(def.cost), x + gemR + 2, y + gemR + 3, `800 ${21 * scale}px ${SANS}`, '#fff8e6', 'center');

  // Suit + kind line, rules text, stats footer.
  const midY = ay + ah + 15 * scale;
  text(ctx, `${suit.label.toUpperCase()} · ${def.kind.toUpperCase()}`, x + w / 2, midY,
    `700 ${Math.max(9.5, 11.5 * scale)}px ${SANS}`, suit.deep, 'center');
  ctx.font = `${Math.max(11, 14 * scale)}px ${SANS}`;
  const lines = wrapText(ctx, def.text, w - 22 * scale).slice(0, 3);
  lines.forEach((line, i) => {
    text(ctx, line, x + w / 2, midY + (17 + i * 16.5) * scale,
      `${Math.max(11, 14 * scale)}px ${SANS}`, '#4a3520', 'center');
  });
  const stats = cardStatsLine(def);
  if (stats) {
    text(ctx, stats, x + w / 2, y + h - 14 * scale,
      `800 ${Math.max(10, 12.5 * scale)}px ${SANS}`, '#8a2c12', 'center');
  }
  if (opts.chainBonus) {
    panel(ctx, x + w - 62 * scale, ay + ah - 12 * scale, 56 * scale, 22 * scale, '#8a2c12', GOLD);
    text(ctx, `CHAIN +${opts.chainBonus}`, x + w - 34 * scale, ay + ah - 0.5 * scale,
      `800 ${10.5 * scale}px ${SANS}`, '#ffe9a8', 'center');
  }
  if (opts.hotkey) {
    ctx.fillStyle = 'rgba(20,14,28,0.85)';
    ctx.beginPath(); ctx.arc(x + w - 14 * scale, y + 16 * scale, 11 * scale, 0, Math.PI * 2); ctx.fill();
    text(ctx, opts.hotkey, x + w - 14 * scale, y + 17 * scale, `700 ${12 * scale}px ${SANS}`, GOLD, 'center');
  }
  ctx.restore();
}

function drawCardBack(ctx, x, y, w, h, count, label) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  rr(ctx, x + 3, y + 5, w, h, 10); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#4a2c6b');
  g.addColorStop(1, '#241536');
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,77,0.5)';
  rr(ctx, x + 7, y + 7, w - 14, h - 14, 7); ctx.stroke();
  drawSuit(ctx, 'flame', x + w / 2, y + h / 2 - 8, Math.min(w, h) * 0.26, GOLD);
  text(ctx, String(count), x + w / 2, y + h - 20, `800 19px ${SANS}`, INK, 'center');
  text(ctx, label, x + w / 2, y + h + 14, `700 11px ${SANS}`, MUTED, 'center');
  ctx.restore();
}

// --- HUD pieces --------------------------------------------------------------
function hpBar(ctx, x, y, w, fighter, label) {
  const frac = Math.max(0, fighter.hp / fighter.maxHp);
  panel(ctx, x - 4, y - 4, w + 8, 34, 'rgba(14,10,22,0.78)', 'rgba(255,217,77,0.35)');
  rr(ctx, x, y, w, 26, 8);
  ctx.fillStyle = '#3a1420';
  ctx.fill();
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, frac > 0.35 ? '#ff5470' : '#ff2e4d');
  g.addColorStop(1, '#ff8a5c');
  rr(ctx, x, y, Math.max(10, w * frac), 26, 8);
  ctx.fillStyle = g;
  ctx.fill();
  text(ctx, `${label}  ${fighter.hp} / ${fighter.maxHp} HP`, x + w / 2, y + 14,
    `800 17px ${SANS}`, '#fff4e0', 'center');
}

function statusChips(ctx, x, y, fighter, alignRight = false) {
  const chips = [];
  if (fighter.ward > 0) chips.push([`WARD ${fighter.ward}`, '#39c2d7']);
  if (fighter.fury > 0) chips.push([`FURY +${fighter.fury}`, '#ff7a3c']);
  if (fighter.smolder > 0) chips.push([`SMOLDER ${fighter.smolder}`, '#7ed957']);
  if (fighter.weak > 0) chips.push([`WEAK ${fighter.weak}`, '#c9a7eb']);
  let cx = x;
  ctx.font = `800 13px ${SANS}`;
  const widths = chips.map(([label]) => ctx.measureText(label).width + 22);
  if (alignRight) cx = x - widths.reduce((a, b) => a + b + 8, -8);
  chips.forEach(([label, color], i) => {
    panel(ctx, cx, y, widths[i], 26, 'rgba(14,10,22,0.82)', color);
    text(ctx, label, cx + widths[i] / 2, y + 14, `800 13px ${SANS}`, color, 'center');
    cx += widths[i] + 8;
  });
  return chips.length;
}

// --- Layout shared with input ------------------------------------------------
export function computeLayout(game) {
  const hand = game.player.hand.map((card, index) => {
    const n = game.player.hand.length;
    const spacing = n > 5 ? 124 : 150;
    const startX = 640 - ((n - 1) * spacing) / 2 - 78;
    return { x: startX + index * spacing, y: 478, w: 156, h: 218, index };
  });
  return {
    hand,
    endTurn: { x: 1072, y: 548, w: 176, h: 66 },
    start: { x: 470, y: 566, w: 340, h: 68 },
    again: { x: 470, y: 574, w: 340, h: 64 },
    rewards: game.rewards.map((_, i) => ({ x: 268 + i * 262, y: 252, w: 220, h: 308, index: i })),
  };
}

// --- The table ---------------------------------------------------------------
function drawTable(ctx, game, ui) {
  const quiet = game.screen !== 'duel' && game.screen !== 'reward';
  const layout = computeLayout(game);
  const foe = game.foe;
  const player = game.player;

  // Top bar.
  panel(ctx, 0, 0, VIEW.width, 46, 'rgba(10,8,20,0.72)', null);
  text(ctx, 'EMBERFALL', 26, 24, `800 21px ${SERIF}`, GOLD);
  text(ctx, `${foe.title}  ·  Turn ${game.turn}`, 640, 24, `700 17px ${SANS}`, INK, 'center');
  text(ctx, `SCORE ${game.score.toLocaleString('en-US')}   RENOWN ${game.renown}/5`, 1254, 24,
    `800 16px ${SANS}`, GOLD, 'right');

  // Foe identity (left), face-up hand (centre), intent (right).
  drawAvatar(ctx, 128, 142, 56, FOE_LOOKS[game.duelIndex], false, foe.hp / foe.maxHp);
  if (!quiet) {
    let foeNameSize = 18;
    ctx.font = `800 ${foeNameSize}px ${SERIF}`;
    while (ctx.measureText(foe.name).width > 244 && foeNameSize > 12) {
      foeNameSize -= 0.5;
      ctx.font = `800 ${foeNameSize}px ${SERIF}`;
    }
    text(ctx, foe.name, 136, 222, `800 ${foeNameSize}px ${SERIF}`, INK, 'center');
  }
  hpBar(ctx, 28, 240, 216, foe, 'FOE');
  statusChips(ctx, 28, 286, foe);

  const foeN = foe.hand.length;
  foe.hand.forEach((card, i) => {
    const spacing = 116;
    const x = 640 - ((foeN - 1) * spacing) / 2 - 52 + i * spacing;
    drawCard(ctx, x, 58, 104, 146, cardDef(card.id), {});
  });
  text(ctx, "OPPONENT'S HAND — face up, plan around it", 640, 222, `700 13px ${SANS}`, MUTED, 'center');

  // Intent panel.
  if (!quiet) {
  const intent = foeIntent(game);
  panel(ctx, 1012, 58, 242, 146, 'rgba(46,16,26,0.88)', BLOOD);
  text(ctx, 'FOE INTENT', 1133, 80, `800 15px ${SANS}`, BLOOD, 'center');
  const intentLines = [
    intent.damage ? `Attack for ${intent.damage}` : 'No attack coming',
    intent.ward ? `Gain ${intent.ward} Ward` : null,
    intent.heal ? `Heal ${intent.heal} HP` : null,
    intent.smolder ? `Apply ${intent.smolder} Smolder` : null,
    `Plays ${intent.cards} of ${foe.hand.length} cards`,
  ].filter(Boolean);
  intentLines.forEach((line, i) => {
    text(ctx, line, 1133, 108 + i * 24, `700 16px ${SANS}`, INK, 'center');
  });
  }

  // Objectives / rules reminder (left middle).
  if (!quiet) {
  panel(ctx, 24, 330, 252, 128, 'rgba(14,10,22,0.72)', 'rgba(255,217,77,0.3)');
  text(ctx, 'THE KINDLING CHAIN', 40, 352, `800 14px ${SANS}`, GOLD);
  const rules = [
    'Cheap cards first: each card',
    'played raises the Chain, and',
    'attacks gain +Chain damage.',
    `Chain ${BURST_AT} ignites a Burst:`,
    `+${BURST_DAMAGE} damage, draw 1.`,
  ];
  rules.forEach((line, i) => text(ctx, line, 40, 376 + i * 17, `600 13.5px ${SANS}`, MUTED));
  }

  // Chain meter (centre).
  if (!quiet) {
  const chainX = 640;
  panel(ctx, chainX - 196, 252, 392, 74, 'rgba(30,16,34,0.85)', game.chain >= BURST_AT ? GOLD : 'rgba(255,122,60,0.55)');
  text(ctx, `KINDLING CHAIN  ×${game.chain}`, chainX, 274, `800 21px ${SERIF}`, game.chain > 0 ? GOLD : MUTED, 'center');
  for (let i = 0; i < 5; i += 1) {
    const px = chainX - 72 + i * 36;
    const lit = i < game.chain;
    ctx.fillStyle = lit ? EMBER : 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.arc(px, 304, 11, 0, Math.PI * 2); ctx.fill();
    if (lit) drawSuit(ctx, 'flame', px, 304, 7, '#ffe9a8');
  }
  text(ctx, game.burstUsed ? 'BURST SPENT' : `BURST AT ×${BURST_AT}`, chainX + 128, 305,
    `800 13px ${SANS}`, game.burstUsed ? MUTED : EMBER, 'center');
  if (game.message) {
    text(ctx, game.message, 640, 352, `italic 600 16px ${SERIF}`, MUTED, 'center');
  }
  const recent = game.log.slice(-2);
  recent.forEach((line, i) => {
    text(ctx, line, 640, 380 + i * 20, `600 14px ${SANS}`, 'rgba(247,234,210,0.75)', 'center');
  });
  }

  // Piles (right middle).
  drawCardBack(ctx, 1024, 330, 74, 104, player.deck.length, 'YOUR DECK');
  drawCardBack(ctx, 1132, 330, 74, 104, player.discard.length, 'DISCARD');
  text(ctx, `Foe deck ${foe.deck.length} · discard ${foe.discard.length}`, 1115, 472,
    `600 13px ${SANS}`, MUTED, 'center');

  // Player identity (left bottom).
  drawAvatar(ctx, 128, 548, 56, { robe: '#6b3410', trim: '#ffb84d', eyes: '#ffe9a8' }, true, player.hp / player.maxHp);
  if (!quiet) text(ctx, 'YOU · Lantern Keeper', 128, 626, `800 16px ${SERIF}`, INK, 'center');
  hpBar(ctx, 28, 642, 216, player, 'YOU');
  statusChips(ctx, 28, 464, player);

  // Embers.
  if (!quiet) {
  panel(ctx, 300, 408, 300, 46, 'rgba(14,10,22,0.78)', 'rgba(255,154,60,0.5)');
  text(ctx, `EMBERS ${game.embers}/${game.maxEmbers}`, 322, 432, `800 17px ${SANS}`, EMBER);
  for (let i = 0; i < game.maxEmbers; i += 1) {
    const px = 452 + i * 26;
    if (i < game.embers) drawSuit(ctx, 'flame', px, 431, 10, EMBER);
    else { ctx.strokeStyle = 'rgba(255,154,60,0.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, 431, 8, 0, Math.PI * 2); ctx.stroke(); }
  }
  text(ctx, `Deck ${game.collection.length} cards`, 940, 432, `700 15px ${SANS}`, MUTED, 'center');
  }

  // Player hand.
  layout.hand.forEach((rect) => {
    const card = player.hand[rect.index];
    const def = cardDef(card.id);
    const playable = game.screen === 'duel' && game.phase === 'player' && def.cost <= game.embers;
    drawCard(ctx, rect.x, rect.y, rect.w, rect.h, def, {
      playable,
      dim: game.screen === 'duel' && !playable,
      lift: ui.hover === rect.index || ui.selected === rect.index ? 26 : 0,
      selected: ui.selected === rect.index,
      hotkey: String(rect.index + 1),
      chainBonus: def.kind === 'attack' && game.chain > 0 ? Math.min(game.chain, 3) : 0,
    });
  });

  // End turn button.
  if (quiet) return;
  const b = layout.endTurn;
  const canEnd = game.screen === 'duel' && game.phase === 'player';
  const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  grad.addColorStop(0, canEnd ? '#ff9a3c' : '#5a4a52');
  grad.addColorStop(1, canEnd ? '#c24e12' : '#3c3038');
  rr(ctx, b.x, b.y, b.w, b.h, 16);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(ctx, 'END TURN', b.x + b.w / 2, b.y + 26, `800 22px ${SANS}`, '#fff4e0', 'center');
  text(ctx, 'Space / E', b.x + b.w / 2, b.y + 50, `700 13px ${SANS}`, 'rgba(255,244,224,0.85)', 'center');
  text(ctx, 'Click a card or press 1–5 · ←/→ + Enter', 640, 708, `600 13px ${SANS}`,
    'rgba(201,184,150,0.8)', 'center');
}

// --- Overlays ------------------------------------------------------------------
function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(8,6,16,${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function bigButton(ctx, rect, label, sub) {
  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  grad.addColorStop(0, '#ffb84d');
  grad.addColorStop(1, '#c24e12');
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 18);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sub ? 11 : 0), `800 27px ${SERIF}`, '#fff8e6', 'center');
  if (sub) text(ctx, sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 19, `700 14px ${SANS}`, 'rgba(255,248,230,0.9)', 'center');
}

function drawTitle(ctx, game, layout) {
  dim(ctx, 0.52);
  text(ctx, 'EMBERFALL', 640, 128, `800 92px ${SERIF}`, GOLD, 'center');
  text(ctx, 'DUELS OF THE LANTERN COURT', 640, 184, `700 25px ${SANS}`, INK, 'center');
  text(ctx, 'Five duels. One lantern. Build the Kindling Chain — cheap cards first, heavy strikes last.',
    640, 222, `italic 600 19px ${SERIF}`, MUTED, 'center');

  // How to play (left) and the ladder of foes (right).
  panel(ctx, 92, 262, 500, 268, 'rgba(16,12,28,0.92)', 'rgba(255,217,77,0.45)');
  text(ctx, 'HOW TO PLAY', 124, 292, `800 19px ${SANS}`, GOLD);
  const how = [
    'Your foe\'s hand is dealt face up — read the',
    'intent banner and plan your Ward around it.',
    '',
    'Every card you play raises the KINDLING',
    'CHAIN; attacks deal +Chain bonus damage.',
    `At Chain ${BURST_AT} a Kindling Burst ignites:`,
    `+${BURST_DAMAGE} damage and draw a card.`,
    '',
    'Win a duel, draft 1 of 3 new cards, heal,',
    'and climb. Lose, and the lantern goes out.',
  ];
  how.forEach((line, i) => text(ctx, line, 124, 326 + i * 21, `600 16.5px ${SANS}`, INK));

  panel(ctx, 688, 262, 500, 268, 'rgba(16,12,28,0.92)', 'rgba(255,84,112,0.45)');
  text(ctx, 'THE FIVE DUELS', 720, 292, `800 19px ${SANS}`, BLOOD);
  DUELS.forEach((duel, i) => {
    const y = 330 + i * 40;
    drawAvatar(ctx, 752, y, 17, FOE_LOOKS[i], false, 1);
    text(ctx, duel.name, 786, y - 8, `700 17px ${SERIF}`, INK);
    text(ctx, `${duel.title.split('·')[1].trim()} · ${duel.hp} HP · ${duel.embers} embers/turn`,
      786, y + 13, `600 13.5px ${SANS}`, MUTED);
  });

  bigButton(ctx, layout.start, 'LIGHT THE LANTERN', 'Enter Duel I · keyboard & mouse');
}

function statGrid(ctx, game, cx, y) {
  const s = game.stats;
  const stats = [
    ['DUELS WON', `${s.duelsWon} / 5`],
    ['DAMAGE DEALT', String(s.damageDealt)],
    ['CARDS PLAYED', String(s.cardsPlayed)],
    ['BEST CHAIN', `×${s.bestChain}`],
    ['KINDLING BURSTS', String(s.bursts)],
    ['TURNS', String(s.turns)],
  ];
  stats.forEach(([label, value], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = cx - 330 + col * 220;
    const yy = y + row * 92;
    panel(ctx, x, yy, 200, 78, 'rgba(14,10,22,0.85)', 'rgba(255,217,77,0.35)');
    text(ctx, value, x + 100, yy + 28, `800 30px ${SANS}`, GOLD, 'center');
    text(ctx, label, x + 100, yy + 58, `700 12.5px ${SANS}`, MUTED, 'center');
  });
}

function drawWin(ctx, game, layout) {
  dim(ctx, 0.45);
  // Golden rays behind the banner.
  ctx.save();
  ctx.translate(640, 210);
  for (let i = 0; i < 24; i += 1) {
    ctx.rotate(Math.PI / 12);
    ctx.fillStyle = i % 2 ? 'rgba(255,201,77,0.10)' : 'rgba(255,201,77,0.04)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(560, -26);
    ctx.lineTo(560, 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  drawSuit(ctx, 'flame', 640, 108, 40, GOLD);
  text(ctx, 'VICTORY', 640, 196, `800 88px ${SERIF}`, GOLD, 'center');
  text(ctx, 'The Ashen Warden kneels. The last lantern burns on — because of you.',
    640, 252, `italic 600 20px ${SERIF}`, INK, 'center');
  text(ctx, `FINAL SCORE  ${game.score.toLocaleString('en-US')}    ·    HP REMAINING  ${game.player.hp} / ${game.player.maxHp}`,
    640, 292, `800 21px ${SANS}`, EMBER, 'center');
  statGrid(ctx, game, 640, 330);
  bigButton(ctx, layout.again, 'PLAY AGAIN', 'A new run, a new deck');
}

function drawLose(ctx, game, layout) {
  dim(ctx, 0.62);
  // Falling ash.
  ctx.fillStyle = 'rgba(200,190,205,0.5)';
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 173) % VIEW.width;
    const y = (i * 97) % VIEW.height;
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  drawSuit(ctx, 'ash', 640, 104, 38, '#c9a7eb');
  text(ctx, 'DEFEAT', 640, 192, `800 88px ${SERIF}`, '#e8dff2', 'center');
  text(ctx, `${game.foe.name} snuffs your lantern on turn ${game.turn} of ${game.foe.title.split('·')[0].trim()}.`,
    640, 248, `italic 600 20px ${SERIF}`, INK, 'center');
  text(ctx, `SCORE  ${game.score.toLocaleString('en-US')}    ·    FOE LEFT AT  ${game.foe.hp} / ${game.foe.maxHp} HP`,
    640, 288, `800 21px ${SANS}`, BLOOD, 'center');
  statGrid(ctx, game, 640, 326);
  bigButton(ctx, layout.again, 'RELIGHT & RETRY', 'The court remembers your Chain');
}

function drawReward(ctx, game, layout, ui) {
  dim(ctx, 0.58);
  text(ctx, 'DUEL WON!', 640, 104, `800 58px ${SERIF}`, GOLD, 'center');
  text(ctx, `${game.foe.name} is defeated. Heal 10 HP and draft one card into your deck (${game.collection.length} cards).`,
    640, 152, `600 19px ${SANS}`, INK, 'center');
  text(ctx, `Next: ${DUELS[game.duelIndex + 1].name} · ${DUELS[game.duelIndex + 1].hp} HP`,
    640, 186, `700 17px ${SANS}`, BLOOD, 'center');
  layout.rewards.forEach((rect) => {
    drawCard(ctx, rect.x, rect.y, rect.w, rect.h, cardDef(game.rewards[rect.index]), {
      playable: true,
      lift: ui.hoverReward === rect.index ? 16 : 0,
      hotkey: String(rect.index + 1),
    });
  });
  text(ctx, 'Click a card, or press 1–3', 640, 606, `600 15px ${SANS}`, MUTED, 'center');
}

export function drawGame(ctx, game, ui = {}) {
  const mood = game.screen === 'win' ? 'win' : game.screen === 'lose' ? 'lose' : 'duel';
  drawBackground(ctx, ui.time || 0, mood);
  const layout = computeLayout(game);
  drawTable(ctx, game, ui);
  if (game.screen === 'title') drawTitle(ctx, game, layout);
  else if (game.screen === 'reward') drawReward(ctx, game, layout, ui);
  else if (game.screen === 'win') drawWin(ctx, game, layout);
  else if (game.screen === 'lose') drawLose(ctx, game, layout);

  // Floating combat text.
  for (const fx of ui.fx || []) {
    ctx.globalAlpha = Math.max(0, 1 - fx.age / 1.15);
    text(ctx, fx.label, fx.x, fx.y - fx.age * 56, `800 ${fx.size || 30}px ${SANS}`, fx.color, 'center');
  }
  ctx.globalAlpha = 1;
  return layout;
}
