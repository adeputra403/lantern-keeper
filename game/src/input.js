// The Lantern Keeper — input: pointer and keyboard, both answering at once.
// Pointer position is converted from the canvas's box into the logical
// 960x600 space the world uses. Hovering a hotspot shows a hand cursor and
// the action's name; clicking walks Mara there and acts.
import { HOTSPOTS, VIEW } from './config.js';

export function createInput(canvas, world, onHover) {
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
    const ox = (rect.width - VIEW.width * scale) / 2;
    const oy = (rect.height - VIEW.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  function updateHover(event) {
    const p = toLogical(event);
    const hit = world.hoverAt(p.x, p.y);
    if (hit) {
      canvas.style.cursor = 'pointer';
      onHover(HOTSPOTS[hit], p);
    } else {
      canvas.style.cursor = 'default';
      onHover(null, p);
    }
  }

  canvas.addEventListener('pointermove', updateHover);
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    world.clickAt(p.x, p.y);
  });
  // Keyboard: Tab cycles the hotspots, Enter uses the focused one, so the
  // game is playable without a mouse at all.
  const order = ['oil', 'pip', 'flint', 'lantern'];
  let focusIndex = -1;
  document.addEventListener('keydown', (event) => {
    if (event.code === 'Tab') {
      event.preventDefault();
      focusIndex = (focusIndex + 1) % order.length;
      const key = order[focusIndex];
      world.hoverAt(HOTSPOTS[key].x + HOTSPOTS[key].w / 2, HOTSPOTS[key].y + HOTSPOTS[key].h / 2);
      onHover(HOTSPOTS[key], { x: HOTSPOTS[key].x + HOTSPOTS[key].w / 2, y: HOTSPOTS[key].y + HOTSPOTS[key].h / 2 });
    } else if (event.code === 'Enter' || event.code === 'Space') {
      if (focusIndex >= 0) {
        const key = order[focusIndex];
        world.clickAt(HOTSPOTS[key].x + HOTSPOTS[key].w / 2, HOTSPOTS[key].y + HOTSPOTS[key].h / 2);
      }
    }
  });
}
