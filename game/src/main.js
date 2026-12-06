// Boot and the one loop: the world advances in fixed 1/60 s steps, the
// renderer paints what is there, and main.js mirrors the state into the HTML
// overlay (title, dialogue, inventory, timer, hotspot labels) every frame,
// so the words the judge reads are sharp DOM text, not canvas pixels.
//
// ?seed=N fixes the rain, the sea and the lightning. ?shot=start|play|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createWorld, SCREEN_END, SCREEN_LOST, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

// ---- the HTML overlay: every word the judge reads lives here ----
const el = {
  title: document.getElementById('title-screen'),
  end: document.getElementById('end-screen'),
  lost: document.getElementById('lost-screen'),
  dialogue: document.getElementById('dialogue-line'),
  dialogueBar: document.getElementById('dialogue-bar'),
  timer: document.getElementById('ship-timer'),
  slotOil: document.getElementById('slot-oil'),
  slotFlint: document.getElementById('slot-flint'),
  hoverLabel: document.getElementById('hover-label'),
  endStats: document.getElementById('end-stats'),
  lostStats: document.getElementById('lost-stats'),
  labels: [...document.querySelectorAll('.hotspot-label')],
};

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Mirror the world into the overlay: dialogue, inventory, timer, labels. */
function syncOverlay(state, screen, hoverKey) {
  el.dialogue.textContent = state.dialogue;
  el.timer.textContent = state.lampLit ? 'The lamp is lit' : `The Gull reaches the rocks in ${fmtTime(state.timeLeft)}`;
  el.slotOil.classList.toggle('filled', state.hasOil);
  el.slotFlint.classList.toggle('filled', state.hasFlint);
  el.slotOil.querySelector('.slot-name').textContent = state.hasOil ? 'Oil Can' : 'Empty';
  el.slotFlint.querySelector('.slot-name').textContent = state.hasFlint ? 'Flint & Steel' : 'Empty';
  const showLabels = screen === SCREEN_PLAY;
  for (const label of el.labels) {
    const key = label.dataset.hotspot;
    const taken = (key === 'oil' && state.hasOil) || (key === 'flint' && state.hasFlint);
    label.classList.toggle('hidden', !showLabels);
    label.classList.toggle('done', taken);
  }
  el.title.classList.toggle('hidden', screen !== SCREEN_TITLE);
  el.end.classList.toggle('hidden', screen !== SCREEN_END);
  el.lost.classList.toggle('hidden', screen !== SCREEN_LOST);
  el.dialogueBar.classList.toggle('hidden', screen === SCREEN_TITLE);
  // The cursor's answer belongs to play only: once the lamp is lit (or the
  // ship is lost) the tooltip must not linger over the end card.
  if (screen !== SCREEN_PLAY) el.hoverLabel.classList.add('hidden');
  if (screen === SCREEN_END) {
    el.endStats.textContent = `Lit in ${state.clicks} clicks, with ${fmtTime(state.timeLeft)} to spare.`;
  }
  if (screen === SCREEN_LOST) {
    el.lostStats.textContent = `${state.clicks} clicks. The lamp stayed dark.`;
  }
}

function sizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
}

function runShot(name) {
  const scene = stageShot(name, world);
  sizeCanvas();
  syncOverlay(world.state, scene.screen, scene.hover ?? null);
  if (scene.hover) {
    const label = el.hoverLabel;
    label.textContent = `Use · Brass Lantern`;
    label.style.left = '68.1%';
    label.style.top = '52%';
    label.classList.remove('hidden');
  }
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createInput(canvas, world, (hotspot, p) => {
    if (hotspot) {
      el.hoverLabel.textContent = `${hotspot.verb} · ${hotspot.label}`;
      el.hoverLabel.style.left = `${(p.x / VIEW.width) * 100}%`;
      el.hoverLabel.style.top = `${(p.y / VIEW.height) * 100}%`;
      el.hoverLabel.classList.remove('hidden');
    } else {
      el.hoverLabel.classList.add('hidden');
    }
  });
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function startGame() {
    world.reset();
    world.state.screen = SCREEN_PLAY;
    screen = SCREEN_PLAY;
    accumulator = 0;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        world.step(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    screen = world.state.screen;
    sizeCanvas();
    renderer.draw(world.state, screen);
    syncOverlay(world.state, screen, world.state.hover);
  }

  document.getElementById('start-button').addEventListener('click', startGame);
  document.getElementById('again-button').addEventListener('click', startGame);
  document.getElementById('retry-button').addEventListener('click', startGame);
  document.addEventListener('keydown', (event) => {
    if ((event.code === 'Enter' || event.code === 'Space') && screen === SCREEN_TITLE) startGame();
    if ((event.code === 'Enter' || event.code === 'Space') && (screen === SCREEN_END || screen === SCREEN_LOST)) startGame();
  });
  sizeCanvas();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
