// Render the four screenshots by executing the game's own canvas code
// (game/src/render.js) over positions staged through the real rules
// (engine.stageShot). No browser is available on the build machine, so this
// uses @napi-rs/canvas as the canvas implementation:
//
//   npm install @napi-rs/canvas
//   node tools/make-shots.mjs
//
// In a desktop browser the same frames are at game/index.html?shot=title
// (and play / win / lose), seed 7.

import { mkdirSync, writeFileSync } from 'node:fs';
import { createCanvas } from '@napi-rs/canvas';
import { stageShot } from '../game/src/engine.js';
import { VIEW, drawGame } from '../game/src/render.js';

const SCENES = [
  ['1-title.jpg', 'title'],
  ['2-duel.jpg', 'play'],
  ['3-victory.jpg', 'win'],
  ['4-defeat.jpg', 'lose'],
];

mkdirSync(new URL('../screenshots/', import.meta.url), { recursive: true });
for (const [file, scene] of SCENES) {
  const game = stageShot(scene, 7);
  const canvas = createCanvas(VIEW.width, VIEW.height);
  const ctx = canvas.getContext('2d');
  drawGame(ctx, game, { time: 1.3, hover: -1, hoverReward: -1, selected: -1, fx: [] });
  const jpeg = await canvas.encode('jpeg', 88);
  writeFileSync(new URL(`../screenshots/${file}`, import.meta.url), jpeg);
  console.log(file, scene, game.screen, `${jpeg.length} bytes`);
}
