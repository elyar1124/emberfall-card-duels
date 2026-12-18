// Emberfall browser glue: input, animation, synthesized sound, and the
// ?shot= staging used for screenshots. All rules live in engine.js and all
// drawing in render.js; this file only connects them to the page.

import { chooseReward, endTurn, newGame, playCard, stageShot, startCampaign } from './engine.js';
import { VIEW, computeLayout, drawGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shot = params.get('shot');

let game = shot ? stageShot(shot, seed) : newGame(seed);
const ui = { hover: -1, hoverReward: -1, selected: 0, fx: [], time: 0 };
let shake = 0;

// --- Sound: tiny synthesized blips, no audio files -------------------------
let audio = null;
function tone(freq, dur, type = 'sine', gain = 0.05, slide = 0) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audio.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), audio.currentTime + dur);
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}
const sfx = {
  play: () => tone(520, 0.12, 'triangle', 0.05, 240),
  hit: () => tone(160, 0.16, 'sawtooth', 0.045, -70),
  hurt: () => tone(120, 0.2, 'sawtooth', 0.05, -50),
  burst: () => { tone(880, 0.25, 'triangle', 0.06, 440); tone(1320, 0.3, 'sine', 0.04, 220); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.06), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.36, 'sine', 0.055), i * 160)),
  denied: () => tone(180, 0.1, 'square', 0.03),
};

// --- Events -> floating text / shake / sound --------------------------------
function present(events) {
  if (!events) return;
  for (const ev of events) {
    if (ev.type === 'damage') {
      const foeSide = ev.who === 'foe';
      ui.fx.push({
        x: foeSide ? 640 + (Math.random() * 160 - 80) : 128,
        y: foeSide ? 150 : 520,
        label: ev.blocked && ev.through === 0 ? `WARD −${ev.blocked}` : `−${ev.through}${ev.blocked ? ` (${ev.blocked} warded)` : ''}`,
        color: foeSide ? '#ffd94d' : '#ff5470',
        size: ev.through >= 12 ? 38 : 29,
        age: 0,
      });
      if (foeSide) sfx.hit(); else { sfx.hurt(); shake = Math.min(10, 3 + ev.through * 0.4); }
    } else if (ev.type === 'heal') {
      ui.fx.push({ x: ev.who === 'foe' ? 640 : 128, y: ev.who === 'foe' ? 120 : 500, label: `+${ev.amount} HP`, color: '#7ed957', size: 27, age: 0 });
    } else if (ev.type === 'status') {
      ui.fx.push({ x: ev.who === 'foe' ? 128 : 128, y: ev.who === 'foe' ? 300 : 486, label: ev.label, color: '#bdf3ff', size: 21, age: 0 });
    } else if (ev.type === 'play') {
      sfx.play();
    } else if (ev.type === 'burst') {
      ui.fx.push({ x: 640, y: 238, label: 'KINDLING BURST!', color: '#ff9a3c', size: 40, age: 0 });
      sfx.burst();
      shake = Math.max(shake, 6);
    } else if (ev.type === 'win') sfx.win();
    else if (ev.type === 'lose') sfx.lose();
  }
  announce();
}

function announce() {
  status.textContent = `${game.foe.title}. You ${game.player.hp} HP, foe ${game.foe.hp} HP. `
    + `Embers ${game.embers} of ${game.maxEmbers}. Chain ${game.chain}. ${game.message || ''}`;
}

// --- Actions ------------------------------------------------------------------
function actPlay(index) {
  const events = playCard(game, index);
  if (events === null) { sfx.denied(); return; }
  ui.selected = Math.min(ui.selected, Math.max(0, game.player.hand.length - 1));
  present(events);
}
function actEndTurn() {
  const events = endTurn(game);
  if (events === null) { sfx.denied(); return; }
  ui.selected = 0;
  present(events);
}
function actStart() {
  game = startCampaign(game);
  ui.fx = [];
  ui.selected = 0;
  sfx.play();
  announce();
}

// --- Input ----------------------------------------------------------------------
function toView(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
  const ox = (rect.width - VIEW.width * scale) / 2;
  const oy = (rect.height - VIEW.height * scale) / 2;
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}
const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

canvas.addEventListener('pointermove', (event) => {
  const p = toView(event);
  const layout = computeLayout(game);
  ui.hover = layout.hand.findIndex((r) => inside(p, r));
  ui.hoverReward = layout.rewards.findIndex((r) => inside(p, r));
  canvas.style.cursor = (ui.hover >= 0 || ui.hoverReward >= 0
    || inside(p, layout.endTurn) || inside(p, layout.start) || inside(p, layout.again)) ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  const p = toView(event);
  const layout = computeLayout(game);
  if (game.screen === 'title' && inside(p, layout.start)) return actStart();
  if ((game.screen === 'win' || game.screen === 'lose') && inside(p, layout.again)) return actStart();
  if (game.screen === 'reward') {
    const hit = layout.rewards.find((r) => inside(p, r));
    if (hit) { chooseReward(game, hit.index); sfx.play(); announce(); }
    return;
  }
  if (game.screen === 'duel') {
    if (inside(p, layout.endTurn)) return actEndTurn();
    const hit = [...layout.hand].reverse().find((r) => inside(p, r));
    if (hit) { ui.selected = hit.index; actPlay(hit.index); }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (game.screen === 'title' && (key === 'enter' || key === ' ')) { event.preventDefault(); return actStart(); }
  if ((game.screen === 'win' || game.screen === 'lose') && (key === 'enter' || key === ' ')) { event.preventDefault(); return actStart(); }
  if (game.screen === 'reward') {
    const n = Number(key);
    if (n >= 1 && n <= game.rewards.length) { chooseReward(game, n - 1); sfx.play(); announce(); }
    return;
  }
  if (game.screen !== 'duel') return;
  if (key === ' ' || key === 'e') { event.preventDefault(); return actEndTurn(); }
  if (key === 'arrowleft') ui.selected = Math.max(0, ui.selected - 1);
  else if (key === 'arrowright') ui.selected = Math.min(game.player.hand.length - 1, ui.selected + 1);
  else if (key === 'enter') actPlay(ui.selected);
  else {
    const n = Number(key);
    if (n >= 1 && n <= game.player.hand.length) { ui.selected = n - 1; actPlay(n - 1); }
  }
});

// --- Frame loop -------------------------------------------------------------------
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.time += dt;
  for (const fx of ui.fx) fx.age += dt;
  ui.fx = ui.fx.filter((fx) => fx.age < 1.15);
  shake = Math.max(0, shake - dt * 26);

  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d0a18';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate((canvas.width - VIEW.width * scale) / 2, (canvas.height - VIEW.height * scale) / 2);
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  ctx.scale(scale, scale);
  drawGame(ctx, game, ui);
  requestAnimationFrame(frame);
}
announce();
requestAnimationFrame(frame);
