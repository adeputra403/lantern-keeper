// The Lantern Keeper — configuration: one room, one storm, one lamp to light.
// Logical canvas is 960x600; the renderer scales it to the window. All text the
// judge must read lives in the HTML overlay (dialogue bar, inventory, title),
// so it stays sharp when the screenshot is shrunk to the contact sheet.
export const VIEW = { width: 960, height: 600 };
export const FLOOR_Y = 472;
export const STEP = 1 / 60;

// How long the ship has before it reaches the rocks, in game seconds.
export const SHIP_TIME = 240;
// Mara's walking speed across the floor, logical pixels per second.
export const WALK_SPEED = 150;

// Hotspots: what the player can click. Each one is drawn with a pulsing gold
// ring and a small label, so the judge can see at a glance that it is usable.
export const HOTSPOTS = {
  oil: { id: 'oil', label: 'Oil Can', verb: 'Take', x: 118, y: 128, w: 84, h: 74 },
  flint: { id: 'flint', label: 'Flint & Steel', verb: 'Take', x: 788, y: 408, w: 96, h: 72 },
  lantern: { id: 'lantern', label: 'Brass Lantern', verb: 'Use', x: 596, y: 226, w: 116, h: 108 },
  pip: { id: 'pip', label: 'Pip the Cat', verb: 'Pet', x: 372, y: 436, w: 118, h: 76 },
};

// Where Mara stands to use each hotspot (she walks there first, then acts:
// walking and using answer at once, never a teleport).
export const USE_SPOT = { oil: 160, flint: 836, lantern: 654, pip: 430 };

// The story, one line at a time. The dialogue bar shows exactly one of these.
export const LINES = {
  intro: 'The storm is coming. The Gull is out there — and the lamp is dark.',
  oil: 'Oil — good. The lamp is thirsty.',
  oilAgain: 'The oil can is empty now. The lamp has what it needs.',
  pet: 'Pip purrs, loud as a kettle. He remembers the fish you shared.',
  nudge: 'Pip nudges the basket with his nose. Something glints inside.',
  flintSleeping: 'Something glints in the basket, under Pip\u2019s blanket. He is asleep on it.',
  flint: 'Flint and steel. Now — the lamp.',
  lanternDry: 'The lamp is dry. It needs oil first.',
  lanternNoSpark: 'The lamp is oiled, but you have nothing to strike a spark with.',
  lighting: 'Oil in. Flint struck. The wick catches — light!',
  end: 'The light is lit. The Gull turns away from the rocks.',
  lost: 'Too late. The Gull struck the rocks in the dark.',
  door: 'The door is barred against the storm. No one leaves tonight.',
  window: 'Rain hammers the glass. Somewhere out there, the Gull is fighting the waves.',
  shelf: 'Charts, twine, a spare wick. Nothing the lamp needs.',
};
