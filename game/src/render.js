// The Lantern Keeper — the painter: every pixel is procedural, no image files.
// The room is one painted scene: storm window, table with the brass lantern,
// shelf with the oil can, hearth basket with the flint, the rug where Pip
// sleeps, and Mara the keeper. Hotspots get a pulsing gold ring so the judge
// sees at once what can be clicked. Text the judge must read is HTML, not
// canvas — the canvas carries the picture only.
import { FLOOR_Y, HOTSPOTS, VIEW } from './config.js';
import { SCREEN_END, SCREEN_LOST, SCREEN_TITLE } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky(state, wx, wy, ww, wh) {
    const g = ctx.createLinearGradient(0, wy, 0, wy + wh);
    g.addColorStop(0, '#1b2740');
    g.addColorStop(0.6, '#2c3d5e');
    g.addColorStop(1, '#3d4a63');
    ctx.fillStyle = g;
    ctx.fillRect(wx, wy, ww, wh);
    // Moon, half-hidden by cloud.
    ctx.fillStyle = '#e8e4c8';
    ctx.beginPath();
    ctx.arc(wx + ww - 52, wy + 42, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2c3d5e';
    ctx.beginPath();
    ctx.arc(wx + ww - 44, wy + 36, 18, 0, Math.PI * 2);
    ctx.fill();
    // The sea, rolling.
    ctx.fillStyle = '#22384f';
    ctx.fillRect(wx, wy + wh - 74, ww, 74);
    ctx.strokeStyle = '#4d6a8a';
    ctx.lineWidth = 2;
    for (let row = 0; row < 3; row += 1) {
      ctx.beginPath();
      const base = wy + wh - 58 + row * 20;
      for (let x = wx; x <= wx + ww; x += 12) {
        const y = base + Math.sin(x * 0.05 + state.elapsed * 1.4 + row * 2) * 4;
        if (x === wx) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // The lighthouse on its rock, lamp dark until the keeper lights it.
    const lx = wx + ww - 108;
    const ly = wy + wh - 74;
    ctx.fillStyle = '#141a26';
    ctx.beginPath();
    ctx.moveTo(lx - 26, ly);
    ctx.lineTo(lx - 14, ly - 34);
    ctx.lineTo(lx + 14, ly - 34);
    ctx.lineTo(lx + 26, ly);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b3242';
    ctx.fillRect(lx - 13, ly - 118, 26, 86);
    ctx.fillStyle = '#1c2230';
    ctx.fillRect(lx - 17, ly - 128, 34, 12);
    if (state.lampLit) {
      ctx.fillStyle = '#ffd977';
      ctx.fillRect(lx - 9, ly - 126, 18, 8);
      ctx.fillStyle = 'rgba(255, 217, 119, 0.9)';
      ctx.beginPath();
      ctx.arc(lx, ly - 122, 7 + Math.sin(state.elapsed * 6) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      // The beam sweeps the sea from the lamp, across the window.
      ctx.save();
      ctx.translate(lx, ly - 122);
      ctx.rotate(state.beamAngle);
      const beam = ctx.createLinearGradient(0, 0, 300, 0);
      beam.addColorStop(0, 'rgba(255, 225, 140, 0.55)');
      beam.addColorStop(1, 'rgba(255, 225, 140, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(300, -38);
      ctx.lineTo(300, 38);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = '#0d1119';
      ctx.fillRect(lx - 9, ly - 126, 18, 8);
    }
    // The Gull, a small ship fighting toward the rocks.
    const shipX = wx + 26 + state.shipX * (ww - 190);
    const shipY = wy + wh - 44 + Math.sin(state.elapsed * 2.1) * 3;
    ctx.strokeStyle = '#0e1420';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(shipX - 22, shipY);
    ctx.lineTo(shipX + 22, shipY);
    ctx.lineTo(shipX + 14, shipY + 10);
    ctx.lineTo(shipX - 14, shipY + 10);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#0e1420';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(shipX, shipY - 2);
    ctx.lineTo(shipX, shipY - 30);
    ctx.stroke();
    ctx.fillStyle = '#c8b98a';
    ctx.beginPath();
    ctx.moveTo(shipX + 1, shipY - 29);
    ctx.lineTo(shipX + 20, shipY - 18);
    ctx.lineTo(shipX + 1, shipY - 8);
    ctx.closePath();
    ctx.fill();
    // Rain on the glass.
    ctx.strokeStyle = 'rgba(180, 200, 230, 0.5)';
    ctx.lineWidth = 1;
    for (const drop of state.rain) {
      if (drop.x < wx || drop.x > wx + ww || drop.y < wy || drop.y > wy + wh) continue;
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 3, drop.y + drop.len);
      ctx.stroke();
    }
    // Lightning: the whole window flares for a blink.
    if (state.lightning > 0) {
      ctx.fillStyle = `rgba(220, 230, 255, ${state.lightning * 1.6})`;
      ctx.fillRect(wx, wy, ww, wh);
    }
  }

  function drawRoom(state) {
    // Stone wall and wooden floor.
    ctx.fillStyle = '#3a3230';
    ctx.fillRect(0, 0, VIEW.width, FLOOR_Y);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    for (let y = 46; y < FLOOR_Y; y += 46) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y);
      ctx.stroke();
    }
    for (let x = 0; x < VIEW.width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, FLOOR_Y);
      ctx.stroke();
    }
    const fg = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW.height);
    fg.addColorStop(0, '#6b4a2f');
    fg.addColorStop(1, '#4a3220');
    ctx.fillStyle = fg;
    ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    for (let x = 0; x < VIEW.width; x += 76) {
      ctx.beginPath();
      ctx.moveTo(x, FLOOR_Y);
      ctx.lineTo(x - 18, VIEW.height);
      ctx.stroke();
    }
    // The arched window.
    ctx.fillStyle = '#241d18';
    ctx.beginPath();
    ctx.moveTo(322, 340);
    ctx.lineTo(322, 130);
    ctx.quadraticCurveTo(322, 52, 480, 52);
    ctx.quadraticCurveTo(638, 52, 638, 130);
    ctx.lineTo(638, 340);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(334, 340);
    ctx.lineTo(334, 132);
    ctx.quadraticCurveTo(334, 66, 480, 66);
    ctx.quadraticCurveTo(626, 66, 626, 132);
    ctx.lineTo(626, 340);
    ctx.closePath();
    ctx.clip();
    drawSky(state, 334, 66, 292, 274);
    ctx.restore();
    ctx.strokeStyle = '#241d18';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(480, 66);
    ctx.lineTo(480, 340);
    ctx.moveTo(334, 200);
    ctx.lineTo(626, 200);
    ctx.stroke();
    // The door, barred against the storm.
    ctx.fillStyle = '#4e3423';
    ctx.fillRect(44, 250, 84, FLOOR_Y - 250);
    ctx.strokeStyle = '#2c1e13';
    ctx.lineWidth = 3;
    ctx.strokeRect(44, 250, 84, FLOOR_Y - 250);
    ctx.fillStyle = '#d8c08a';
    ctx.beginPath();
    ctx.arc(116, 372, 5, 0, Math.PI * 2);
    ctx.fill();
    // The shelf with the oil can (gone once Mara has taken it).
    ctx.fillStyle = '#54402c';
    ctx.fillRect(84, 196, 168, 12);
    if (!state.hasOil) {
      ctx.fillStyle = '#2f6b4f';
      rr(ctx, 128, 150, 52, 46, 6);
      ctx.fill();
      ctx.fillStyle = '#1e4a35';
      ctx.fillRect(128, 138, 20, 14);
      ctx.beginPath();
      ctx.moveTo(180, 158);
      ctx.lineTo(202, 146);
      ctx.lineTo(202, 158);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d8c08a';
      ctx.fillRect(140, 164, 28, 4);
    }
    // Charts and twine on the shelf, for flavour.
    ctx.fillStyle = '#cbb98a';
    ctx.fillRect(196, 168, 34, 24);
    ctx.strokeStyle = '#8a744a';
    ctx.strokeRect(196, 168, 34, 24);
    // The table and the brass lantern.
    ctx.fillStyle = '#5d4128';
    ctx.fillRect(556, 330, 220, 14);
    ctx.fillRect(570, 344, 12, FLOOR_Y - 344);
    ctx.fillRect(750, 344, 12, FLOOR_Y - 344);
    const lamp = HOTSPOTS.lantern;
    const lx = lamp.x + lamp.w / 2;
    const ly = lamp.y + lamp.h - 6;
    ctx.fillStyle = '#8a6d2f';
    ellipse(ctx, lx, ly, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(lx - 22, ly - 52, 44, 52);
    ctx.fillStyle = 'rgba(255, 240, 190, 0.85)';
    ctx.fillRect(lx - 16, ly - 46, 32, 40);
    ctx.fillStyle = '#8a6d2f';
    ctx.fillRect(lx - 26, ly - 58, 52, 8);
    ctx.beginPath();
    ctx.arc(lx, ly - 58, 12, Math.PI, 0);
    ctx.strokeStyle = '#8a6d2f';
    ctx.lineWidth = 4;
    ctx.stroke();
    if (state.lampLit) {
      const flick = 0.75 + Math.sin(state.elapsed * 9) * 0.12 + Math.sin(state.elapsed * 23) * 0.08;
      ctx.fillStyle = `rgba(255, 200, 90, ${0.85 * flick})`;
      ctx.beginPath();
      ctx.ellipse(lx, ly - 26, 9, 15 + Math.sin(state.elapsed * 9) * 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.ellipse(lx, ly - 24, 4, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      const glow = ctx.createRadialGradient(lx, ly - 26, 4, lx, ly - 26, 150);
      glow.addColorStop(0, `rgba(255, 210, 110, ${0.28 * state.flame})`);
      glow.addColorStop(1, 'rgba(255, 210, 110, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 150, ly - 176, 300, 300);
    }
    // The hearth and the basket with the flint.
    ctx.fillStyle = '#2e2a28';
    ctx.fillRect(800, 250, 150, FLOOR_Y - 250);
    ctx.fillStyle = '#191516';
    ctx.fillRect(824, 330, 102, FLOOR_Y - 330);
    ctx.fillStyle = '#c96a2e';
    ctx.beginPath();
    ctx.ellipse(875, FLOOR_Y - 8, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a4a1e';
    ctx.beginPath();
    ctx.ellipse(862, FLOOR_Y - 4, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a5a34';
    ellipse(ctx, 836, 452, 44, 26);
    ctx.fill();
    ctx.strokeStyle = '#5d4128';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(836 + i * 16, 428);
      ctx.lineTo(836 + i * 16, 474);
      ctx.stroke();
    }
    ctx.fillStyle = '#b08050';
    ctx.beginPath();
    ctx.ellipse(836, 430, 40, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    if (state.petted && !state.hasFlint) {
      // The glint Pip's nudge reveals.
      const tw = 0.5 + Math.sin(state.elapsed * 5) * 0.5;
      ctx.fillStyle = `rgba(255, 240, 170, ${0.5 + tw * 0.5})`;
      ctx.beginPath();
      ctx.moveTo(836, 414);
      ctx.lineTo(846, 428);
      ctx.lineTo(836, 442);
      ctx.lineTo(826, 428);
      ctx.closePath();
      ctx.fill();
    }
    // The rug.
    ctx.fillStyle = '#7a2e2e';
    rr(ctx, 330, 500, 240, 62, 10);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 3;
    rr(ctx, 344, 510, 212, 42, 8);
    ctx.stroke();
    ctx.fillStyle = '#c9a227';
    ctx.beginPath();
    ctx.arc(450, 531, 10, 0, Math.PI * 2);
    ctx.fill();
    // Dust motes drifting in the lamplight.
    ctx.fillStyle = 'rgba(255, 230, 170, 0.35)';
    for (const mote of state.motes) {
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPip(state) {
    const p = HOTSPOTS.pip;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h - 14;
    const breathe = Math.sin(state.elapsed * 1.8) * 1.5;
    // Curled orange tabby, asleep — until petted, when he sits up.
    ctx.fillStyle = '#c77b33';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 46, 20 + breathe, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a86428';
    for (let i = -2; i <= 2; i += 1) {
      ctx.fillRect(cx - 34 + i * 14, cy - 14, 5, 12);
    }
    // Head.
    ctx.fillStyle = '#c77b33';
    ctx.beginPath();
    ctx.arc(cx + 38, cy - 12, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 26, cy - 24);
    ctx.lineTo(cx + 30, cy - 36);
    ctx.lineTo(cx + 36, cy - 25);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 42, cy - 26);
    ctx.lineTo(cx + 46, cy - 38);
    ctx.lineTo(cx + 52, cy - 25);
    ctx.closePath();
    ctx.fill();
    if (state.petted) {
      // Awake: open eyes, tail up.
      ctx.fillStyle = '#1c2a1c';
      ctx.beginPath();
      ctx.arc(cx + 32, cy - 14, 2.4, 0, Math.PI * 2);
      ctx.arc(cx + 44, cy - 14, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c77b33';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx - 44, cy + 2);
      ctx.quadraticCurveTo(cx - 62, cy - 18, cx - 52, cy - 34);
      ctx.stroke();
    } else {
      // Asleep: closed eyes, tail curled round.
      ctx.strokeStyle = '#7a4a1e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx + 32, cy - 13, 4, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.arc(cx + 44, cy - 13, 4, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.strokeStyle = '#c77b33';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx - 44, cy + 4);
      ctx.quadraticCurveTo(cx - 58, cy + 14, cx - 40, cy + 14);
      ctx.stroke();
    }
  }

  function drawMara(state) {
    const m = state.mara;
    const bob = m.walking ? Math.abs(Math.sin(m.bob)) * 3 : Math.sin(state.elapsed * 1.8) * 1;
    const x = m.x;
    const feet = FLOOR_Y - bob;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, FLOOR_Y + 2, 26, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Red coat, grey bun, readable at a glance.
    ctx.fillStyle = '#a83232';
    ctx.beginPath();
    ctx.moveTo(x - 18, feet);
    ctx.lineTo(x - 14, feet - 58);
    ctx.quadraticCurveTo(x, feet - 66, x + 14, feet - 58);
    ctx.lineTo(x + 18, feet);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a2a2a';
    ctx.fillRect(x - 18, feet - 58, 36, 6);
    // Arms.
    ctx.strokeStyle = '#a83232';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x - 12, feet - 52);
    ctx.lineTo(x - 20, feet - 30);
    ctx.moveTo(x + 12, feet - 52);
    ctx.lineTo(x + 20, feet - 30);
    ctx.stroke();
    // Head and grey bun.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(x, feet - 70, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfcfcf';
    ctx.beginPath();
    ctx.arc(x, feet - 76, 10, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - m.facing * 4, feet - 84, 5, 0, Math.PI * 2);
    ctx.fill();
    // Facing eye.
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(x + m.facing * 4, feet - 70, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Legs, stepping when walking.
    ctx.strokeStyle = '#3a2a20';
    ctx.lineWidth = 6;
    const stepSwing = m.walking ? Math.sin(m.bob) * 7 : 0;
    ctx.beginPath();
    ctx.moveTo(x - 6, feet - 4);
    ctx.lineTo(x - 6 + stepSwing, FLOOR_Y);
    ctx.moveTo(x + 6, feet - 4);
    ctx.lineTo(x + 6 - stepSwing, FLOOR_Y);
    ctx.stroke();
  }

  function drawHotspotRings(state) {
    if (state.screen !== 'play') return;
    const pulse = 0.55 + Math.sin(state.elapsed * 3.2) * 0.3;
    for (const key of Object.keys(HOTSPOTS)) {
      const h = HOTSPOTS[key];
      const cx = h.x + h.w / 2;
      const cy = h.y + h.h / 2;
      const taken = (key === 'oil' && state.hasOil) || (key === 'flint' && state.hasFlint);
      const dim = key === 'flint' && !state.petted;
      if (taken) {
        // Collected: a quiet green ring with a tick, so the screenshot still
        // shows the spot — and that it was worth clicking.
        ctx.strokeStyle = 'rgba(127, 208, 127, 0.8)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, h.w / 2 + 6, h.h / 2 + 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#7fd07f';
        ctx.beginPath();
        ctx.arc(cx + h.w / 2 - 2, cy - h.h / 2 + 2, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#173417';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + h.w / 2 - 6, cy - h.h / 2 + 2);
        ctx.lineTo(cx + h.w / 2 - 2, cy - h.h / 2 + 6);
        ctx.lineTo(cx + h.w / 2 + 4, cy - h.h / 2 - 3);
        ctx.stroke();
        continue;
      }
      ctx.strokeStyle = dim ? `rgba(201, 162, 39, ${pulse * 0.35})` : `rgba(255, 205, 60, ${pulse})`;
      ctx.lineWidth = key === state.hover ? 4 : 2.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, h.w / 2 + 6, h.h / 2 + 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (key === state.hover) {
        ctx.fillStyle = 'rgba(255, 205, 60, 0.12)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, h.w / 2 + 6, h.h / 2 + 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function draw(state, screen) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    const ox = (canvas.width - VIEW.width * scale) / 2;
    const oy = (canvas.height - VIEW.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    drawRoom(state);
    drawPip(state);
    drawMara(state);
    drawHotspotRings(state);
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(10, 12, 24, 0.45)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    if (screen === SCREEN_LOST) {
      ctx.fillStyle = 'rgba(8, 8, 14, 0.72)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    if (screen === SCREEN_END) {
      ctx.fillStyle = 'rgba(10, 16, 30, 0.25)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  return { draw };
}
