// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world, steered by scripted clicks through the
// same clickAt the player uses, so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { HOTSPOTS, STEP } from './config.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const START_SECONDS = 5;
const MAX_SETTLE_STEPS = 60 * 40;

/** Click a hotspot, then step the world until Mara has walked up and the
 *  action has fired (or the step budget runs out). */
function clickAndSettle(world, key) {
  const h = HOTSPOTS[key];
  world.clickAt(h.x + h.w / 2, h.y + h.h / 2);
  for (let i = 0; i < MAX_SETTLE_STEPS; i += 1) {
    world.step(STEP);
    if (!world.state.pending && !world.state.mara.walking) return;
    if (world.state.screen !== SCREEN_PLAY) return;
  }
}

/** Step the world for `seconds` of game time. */
function idle(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) world.step(STEP);
}

function centre(key) {
  const h = HOTSPOTS[key];
  return { x: h.x + h.w / 2, y: h.y + h.h / 2 };
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * - start: the title over the living room, rain on the glass, Pip asleep.
 * - play: mid-puzzle — Pip petted, flint and oil in the bag, Mara at the
 *   table with her hand on the lantern, the dialogue mid-story. The cover
 *   shot shows, at once, the painted scene, the character, three hotspots,
 *   a dialogue line and an inventory strip holding two objects.
 * - end: the puzzle solved — the lamp lit, the beam sweeping, the end card.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    idle(world, START_SECONDS);
    return { screen: SCREEN_TITLE };
  }
  world.state.screen = SCREEN_PLAY;
  clickAndSettle(world, 'pip');
  idle(world, 0.6);
  clickAndSettle(world, 'oil');
  idle(world, 0.4);
  clickAndSettle(world, 'flint');
  idle(world, 0.4);
  if (name === 'play') {
    // Walk Mara to the table and hover the lantern without clicking: the
    // ring brightens, the cursor label reads "Use Brass Lantern", and the
    // dialogue keeps the story.
    const p = centre('lantern');
    world.hoverAt(p.x, p.y);
    world.state.mara.targetX = 654;
    for (let i = 0; i < MAX_SETTLE_STEPS; i += 1) {
      world.step(STEP);
      if (!world.state.mara.walking) break;
    }
    world.state.mara.facing = 1;
    idle(world, 0.8);
    return { screen: SCREEN_PLAY, hover: 'lantern' };
  }
  clickAndSettle(world, 'lantern');
  idle(world, 3.0);
  return { screen: world.state.screen === SCREEN_END ? SCREEN_END : SCREEN_PLAY };
}
