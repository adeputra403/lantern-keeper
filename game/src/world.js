// The Lantern Keeper — the world: one room, a puzzle told by the story, and an
// NPC who remembers what you did. Clicking a hotspot sends Mara walking to it;
// the action fires only when she arrives. Nothing here touches the DOM: the
// renderer paints this state, and main.js mirrors it into the HTML overlay.
import { FLOOR_Y, HOTSPOTS, LINES, SHIP_TIME, STEP, USE_SPOT, WALK_SPEED } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';
export const SCREEN_LOST = 'lost';

export function createWorld(random) {
  const state = {
    screen: SCREEN_TITLE,
    random,
    // Mara, the keeper: she walks the floor line and faces where she walks.
    mara: { x: 480, targetX: 480, facing: 1, walking: false, bob: 0 },
    // The puzzle, in story order: oil, then Pip's trust, then flint, then lamp.
    hasOil: false,
    hasFlint: false,
    petted: false,
    oilIn: false,
    lampLit: false,
    dialogue: LINES.intro,
    clicks: 0,
    timeLeft: SHIP_TIME,
    elapsed: 0,
    // What Mara is walking toward, and what to do when she gets there.
    pending: null,
    hover: null,
    // Ambience, all seeded: rain outside, dust inside, the sea, the beam.
    rain: [],
    motes: [],
    lightning: 0,
    nextBolt: 4 + random() * 6,
    beamAngle: -0.5,
    beamSweep: 0,
    flame: 0,
    shipX: 0,
  };
  for (let i = 0; i < 90; i += 1) {
    state.rain.push({ x: random() * 960, y: random() * 600, speed: 420 + random() * 160, len: 10 + random() * 12 });
  }
  for (let i = 0; i < 26; i += 1) {
    state.motes.push({ x: random() * 960, y: 120 + random() * 320, drift: 4 + random() * 8, phase: random() * 6.28 });
  }

  function say(line) {
    state.dialogue = line;
  }

  /** The action a hotspot performs once Mara has walked up to it. */
  function act(id) {
    if (id === 'oil') {
      if (state.hasOil) { say(LINES.oilAgain); return; }
      state.hasOil = true;
      say(LINES.oil);
    } else if (id === 'pip') {
      if (!state.petted) {
        state.petted = true;
        say(LINES.pet);
        // Pip remembers the fish — and pays it back at once: the next click
        // on him shows the basket, and the flint is his to give.
        state.nudged = true;
      } else {
        say(LINES.nudge);
      }
    } else if (id === 'flint') {
      if (state.hasFlint) { say(LINES.flint); return; }
      if (!state.petted) { say(LINES.flintSleeping); return; }
      state.hasFlint = true;
      say(LINES.flint);
    } else if (id === 'lantern') {
      if (state.lampLit) { say(LINES.end); return; }
      if (!state.hasOil) { say(LINES.lanternDry); return; }
      if (!state.hasFlint) { say(LINES.lanternNoSpark); return; }
      state.oilIn = true;
      state.lampLit = true;
      state.flame = 1;
      say(LINES.lighting);
    }
  }

  function clickAt(x, y) {
    if (state.screen !== SCREEN_PLAY) return null;
    state.clicks += 1;
    for (const key of Object.keys(HOTSPOTS)) {
      const h = HOTSPOTS[key];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
        state.mara.targetX = USE_SPOT[key];
        state.pending = key;
        return key;
      }
    }
    // Clicking the scenery still answers, in words: the room is alive.
    if (y < 330 && x > 330 && x < 630) { say(LINES.window); return 'window'; }
    if (x < 130 && y > 240 && y < 472) { say(LINES.door); return 'door'; }
    if (x > 80 && x < 240 && y > 90 && y < 180) { say(LINES.shelf); return 'shelf'; }
    state.mara.targetX = Math.max(60, Math.min(900, x));
    state.pending = null;
    return 'walk';
  }

  function hoverAt(x, y) {
    if (state.screen !== SCREEN_PLAY) { state.hover = null; return null; }
    for (const key of Object.keys(HOTSPOTS)) {
      const h = HOTSPOTS[key];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
        state.hover = key;
        return key;
      }
    }
    state.hover = null;
    return null;
  }

  function step(dt) {
    state.elapsed += dt;
    // Rain falls, motes drift, the sea rolls — always, on every screen.
    for (const drop of state.rain) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.22 * dt;
      if (drop.y > 600) { drop.y = -20; drop.x = 340 + state.random() * 600; }
    }
    for (const mote of state.motes) {
      mote.phase += dt * 0.5;
      mote.x += Math.sin(mote.phase) * mote.drift * dt;
    }
    state.nextBolt -= dt;
    if (state.nextBolt <= 0) {
      state.lightning = 0.22;
      state.nextBolt = 5 + state.random() * 9;
    }
    if (state.lightning > 0) state.lightning = Math.max(0, state.lightning - dt);
    // The ship creeps toward the rocks while the lamp is dark.
    if (state.screen === SCREEN_PLAY && !state.lampLit) {
      state.timeLeft -= dt;
      state.shipX = Math.min(1, state.shipX + dt / SHIP_TIME);
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.screen = SCREEN_LOST;
        say(LINES.lost);
      }
    }
    if (state.lampLit) {
      state.flame = Math.min(1, state.flame + dt * 0.8);
      state.beamSweep += dt * 0.35;
      state.beamAngle = -0.9 + Math.sin(state.beamSweep) * 0.55;
    }
    // Mara walks; the pending action fires the moment she arrives.
    const mara = state.mara;
    const dx = mara.targetX - mara.x;
    if (Math.abs(dx) > 2) {
      mara.walking = true;
      mara.facing = dx > 0 ? 1 : -1;
      mara.x += Math.sign(dx) * Math.min(Math.abs(dx), WALK_SPEED * dt);
      mara.bob += dt * 9;
    } else {
      mara.x = mara.targetX;
      mara.walking = false;
      if (state.pending) {
        const id = state.pending;
        state.pending = null;
        act(id);
        // The lamp lit is the ending: hold the lit room a breath, then the
        // end screen takes over with the beam across the sea.
        if (state.lampLit) {
          state.endAt = state.elapsed + 2.2;
        }
      }
    }
    if (state.endAt && state.elapsed >= state.endAt && state.screen === SCREEN_PLAY) {
      state.screen = SCREEN_END;
      say(LINES.end);
    }
  }

  function reset() {
    const fresh = createWorld(state.random);
    for (const key of Object.keys(fresh)) state[key] = fresh[key];
  }

  return { state, clickAt, hoverAt, step, reset, say };
}
