// STARWARD SURVEY — all Canvas drawing: the sector, the ship, the HUD,
// the discovery log, the minimap, and the title / end screens.
// The renderer only reads world state; it never changes it.

import { CONFIG as C } from './config.js';
import { PLANET_TYPES } from './names.js';

// Seeded background stars, generated once per page load.
const STARS = [];
{
  let s = 1234567;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 420; i++) {
    STARS.push({ x: rnd() * C.sectorWidth, y: rnd() * C.sectorHeight, r: rnd() * 1.6 + 0.4, tw: rnd() * Math.PI * 2, layer: rnd() });
  }
}

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function bar(ctx, x, y, w, h, frac, fill, label, valueText) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 14, 26, 0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, frac))), h - 4);
  ctx.strokeStyle = 'rgba(160, 200, 255, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#eaf3ff';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  // Dark outline keeps the value readable on the bright fill and the dark track.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.lineWidth = 3;
  ctx.strokeText(valueText, x + w - 8, y + h / 2 + 0.5);
  ctx.fillText(valueText, x + w - 8, y + h / 2 + 0.5);
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      y += lineHeight;
      line = word;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, y);
  return y + lineHeight;
}

export function cameraFor(state) {
  const ship = state.ship;
  const vw = C.viewWidth;
  const vh = C.viewHeight;
  let cx = ship.x - vw / 2;
  let cy = ship.y - vh / 2;
  cx = Math.max(0, Math.min(C.sectorWidth - vw, cx));
  cy = Math.max(0, Math.min(C.sectorHeight - vh, cy));
  // Sector is wider than the view but shorter than tall? No: sector is
  // 3400x2400, view 1280x800, so both axes clamp fine.
  return { x: cx, y: cy, w: vw, h: vh };
}

export function render(ctx, state, view, ui) {
  const { camera, time } = view;
  const ship = state.ship;
  ctx.clearRect(0, 0, C.viewWidth, C.viewHeight);
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 10 * state.shake, (Math.random() - 0.5) * 10 * state.shake);
  }

  // --- Deep space background. ---
  const bg = ctx.createLinearGradient(0, 0, 0, C.viewHeight);
  bg.addColorStop(0, '#04060f');
  bg.addColorStop(0.6, '#070b1a');
  bg.addColorStop(1, '#0a0d24');
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, C.viewWidth + 40, C.viewHeight + 40);

  // Parallax stars: two layers drift at different rates against the camera.
  for (const star of STARS) {
    const px = star.x - camera.x * (0.25 + star.layer * 0.55);
    const py = star.y - camera.y * (0.25 + star.layer * 0.55);
    const sx = ((px % C.sectorWidth) + C.sectorWidth) % C.sectorWidth - camera.x * 0;
    const sy = ((py % C.sectorHeight) + C.sectorHeight) % C.sectorHeight;
    if (sx < -4 || sx > C.viewWidth + 4 || sy < -4 || sy > C.viewHeight + 4) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(time * 1.7 + star.tw);
    ctx.globalAlpha = twinkle * (0.4 + star.layer * 0.6);
    ctx.fillStyle = star.layer > 0.8 ? '#cfe4ff' : '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // --- World space (translated by the camera). ---
  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  // Radiation nebula: soft hazard glow.
  const neb = state.nebula;
  const nebGrad = ctx.createRadialGradient(neb.x, neb.y, neb.radius * 0.15, neb.x, neb.y, neb.radius);
  nebGrad.addColorStop(0, 'rgba(214, 48, 92, 0.34)');
  nebGrad.addColorStop(0.7, 'rgba(140, 40, 110, 0.16)');
  nebGrad.addColorStop(1, 'rgba(140, 40, 110, 0)');
  ctx.fillStyle = nebGrad;
  ctx.beginPath();
  ctx.arc(neb.x, neb.y, neb.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 120, 160, 0.85)';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚠ RADIATION NEBULA — fuel burns ×3', neb.x, neb.y - neb.radius - 12);

  // Sector border.
  ctx.strokeStyle = 'rgba(120, 170, 255, 0.35)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 12]);
  ctx.strokeRect(30, 30, C.sectorWidth - 60, C.sectorHeight - 60);
  ctx.setLineDash([]);

  // Planets.
  for (const p of state.planets) {
    const t = PLANET_TYPES[p.type];
    // Atmosphere glow.
    const glow = ctx.createRadialGradient(p.x, p.y, p.radius * 0.7, p.x, p.y, p.radius * 1.45);
    glow.addColorStop(0, t.base + '55');
    glow.addColorStop(1, t.base + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 1.45, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    const body = ctx.createRadialGradient(p.x - p.radius * 0.35, p.y - p.radius * 0.4, p.radius * 0.1, p.x, p.y, p.radius);
    body.addColorStop(0, t.light);
    body.addColorStop(0.55, t.base);
    body.addColorStop(1, t.dark);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    // Surface detail: darker patches.
    ctx.fillStyle = t.dark + 'aa';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + p.id;
      const px = p.x + Math.cos(a) * p.radius * 0.45;
      const py = p.y + Math.sin(a) * p.radius * 0.4;
      ctx.beginPath();
      ctx.ellipse(px, py, p.radius * 0.28, p.radius * 0.16, a, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gas giant ring.
    if (p.type === 'gas') {
      ctx.strokeStyle = 'rgba(240, 220, 170, 0.75)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 1.7, p.radius * 0.42, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Crystal spires.
    if (p.type === 'crystal') {
      ctx.fillStyle = '#f4e6ff';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        const px = p.x + Math.cos(a) * p.radius * 0.62;
        const py = p.y + Math.sin(a) * p.radius * 0.62;
        ctx.beginPath();
        ctx.moveTo(px, py - 12);
        ctx.lineTo(px + 5, py + 6);
        ctx.lineTo(px - 5, py + 6);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Scanned checkmark + name label (skipped when the planet sits behind
    // the right-hand discovery-log panel, where text would be cut off).
    const screenX = p.x - camera.x;
    if (screenX < C.viewWidth - 330) {
      ctx.fillStyle = '#eaf3ff';
      ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.scanned ? `✓ ${p.name}` : p.name, p.x, p.y - p.radius - 26);
      ctx.fillStyle = p.scanned ? '#7fe6a2' : '#ffd479';
      ctx.font = '13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(p.scanned ? `${p.label} — charted` : `${p.label} · +${p.data} DATA`, p.x, p.y - p.radius - 8);
    }
    if (p.scanFlash > 0) {
      ctx.globalAlpha = Math.min(1, p.scanFlash);
      ctx.strokeStyle = '#7fe6a2';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Scan ring on the current target.
    if (state.scanTarget === p) {
      ctx.strokeStyle = 'rgba(127, 230, 162, 0.35)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + C.scanRadius * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#7fe6a2';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.scanProgress);
      ctx.stroke();
      ctx.fillStyle = '#7fe6a2';
      ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`SCANNING… ${Math.floor(state.scanProgress * 100)}%`, p.x, p.y + p.radius + 30);
    }
  }

  // Spaceport.
  const port = state.port;
  ctx.strokeStyle = '#8ec6ef';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(port.x, port.y, C.portRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(40, 90, 140, 0.85)';
  ctx.beginPath();
  ctx.arc(port.x, port.y, C.portRadius - 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#cfe4ff';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + time * 0.15;
    ctx.beginPath();
    ctx.moveTo(port.x + Math.cos(a) * (C.portRadius - 6), port.y + Math.sin(a) * (C.portRadius - 6));
    ctx.lineTo(port.x + Math.cos(a) * (C.portRadius + 12), port.y + Math.sin(a) * (C.portRadius + 12));
    ctx.stroke();
  }
  // Port label (skipped when the port sits under the bottom-left minimap).
  const portScreenX = port.x - camera.x;
  const portScreenY = port.y - camera.y;
  if (!(portScreenX < 260 && portScreenY > C.viewHeight - 200)) {
    ctx.fillStyle = '#eaf3ff';
    ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('◈ MERIDIAN PORT — dock to refuel', port.x, port.y - C.portRadius - 12);
  }

  // Asteroids.
  ctx.fillStyle = '#8a7f72';
  ctx.strokeStyle = '#5d554c';
  ctx.lineWidth = 2;
  for (const a of state.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const r = a.radius * a.verts[i];
      if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Pickups: fuel crystals (green diamonds) and data cores (cyan squares).
  for (const c of state.crystals) {
    if (c.taken) continue;
    const bob = Math.sin(time * 2 + c.bob) * 3;
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#57e389';
    ctx.fillRect(-8, -8, 16, 16);
    ctx.strokeStyle = '#c9ffe0';
    ctx.lineWidth = 2;
    ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
  }
  for (const c of state.cores) {
    if (c.taken) continue;
    const bob = Math.sin(time * 2 + c.bob) * 3;
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.fillStyle = '#4fd8e8';
    ctx.fillRect(-8, -8, 16, 16);
    ctx.strokeStyle = '#d2f7ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(-8, -8, 16, 16);
    ctx.fillStyle = '#062a33';
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('D', 0, 4);
    ctx.restore();
  }

  // Waypoint marker.
  if (ui.waypoint) {
    ctx.strokeStyle = 'rgba(255, 212, 121, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ui.waypoint.x, ui.waypoint.y, 10 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ui.waypoint.x - 16, ui.waypoint.y);
    ctx.lineTo(ui.waypoint.x + 16, ui.waypoint.y);
    ctx.moveTo(ui.waypoint.x, ui.waypoint.y - 16);
    ctx.lineTo(ui.waypoint.x, ui.waypoint.y + 16);
    ctx.stroke();
  }

  // The ship: a survey dart with a thrust flame.
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ui.thrusting) {
    const flick = 14 + Math.random() * 12;
    ctx.fillStyle = 'rgba(255, 170, 60, 0.9)';
    ctx.beginPath();
    ctx.moveTo(-12, 6);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#eaf3ff';
  ctx.strokeStyle = '#57b6ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#57b6ff';
  ctx.beginPath();
  ctx.arc(2, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#eaf3ff';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SV MERIDIAN', ship.x, ship.y - 26);

  ctx.restore(); // end world space
  ctx.restore(); // end shake

  // ======================= HUD (screen space) =======================
  // Top bar.
  ctx.fillStyle = 'rgba(5, 10, 22, 0.78)';
  ctx.fillRect(0, 0, C.viewWidth, 54);
  ctx.fillStyle = '#eaf3ff';
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ STARWARD SURVEY', 16, 28);
  bar(ctx, 250, 15, 190, 24, ship.fuel / C.fuelMax, ship.fuel < 25 ? '#ff5d5d' : '#ffb02e', 'FUEL', `${Math.ceil(ship.fuel)}`);
  bar(ctx, 455, 15, 190, 24, ship.hull / C.hullMax, ship.hull < 30 ? '#ff5d5d' : '#57b6ff', 'HULL', `${Math.ceil(ship.hull)}`);
  bar(ctx, 660, 15, 190, 24, Math.min(1, state.data / 800), '#7fe6a2', 'DATA', `${state.data}`);
  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`SURVEYED ${state.surveyed} / ${C.planetCount}`, 880, 28);
  ctx.fillStyle = '#cfe4ff';
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`⏱ ${fmtTime(state.elapsed)}`, C.viewWidth - 16, 28);
  ctx.textAlign = 'left';

  // Warnings row under the top bar.
  let warnY = 66;
  ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
  if (state.inNebula) {
    ctx.fillStyle = '#ff7d9c';
    ctx.fillText('⚠ RADIATION NEBULA — fuel burning ×3 — get out or dock at the port', 16, warnY);
    warnY += 20;
  }
  if (ship.fuel < 25 && state.status === 'playing') {
    ctx.fillStyle = '#ff5d5d';
    ctx.fillText(`⚠ LOW FUEL (${Math.ceil(ship.fuel)}) — dock at Meridian Port or grab a green fuel crystal`, 16, warnY);
    warnY += 20;
  }
  if (state.docked) {
    ctx.fillStyle = '#7fe6a2';
    ctx.fillText('◈ DOCKED at Meridian Port — refuelling & repairing…', 16, warnY);
  }

  // --- Discovery log panel (right). ---
  const logX = C.viewWidth - 316;
  const logY = 66;
  const logW = 300;
  ctx.fillStyle = 'rgba(5, 10, 22, 0.78)';
  ctx.fillRect(logX, logY, logW, C.viewHeight - logY - 16);
  ctx.strokeStyle = 'rgba(160, 200, 255, 0.35)';
  ctx.strokeRect(logX + 0.5, logY + 0.5, logW, C.viewHeight - logY - 16);
  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('▤ DISCOVERY LOG', logX + 12, logY + 20);
  ctx.fillStyle = '#cfe4ff';
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${state.surveyed} of ${C.planetCount} worlds charted`, logX + 12, logY + 40);
  let ly = logY + 62;
  ctx.textBaseline = 'top';
  if (state.log.length === 0) {
    ctx.fillStyle = '#8fa8c8';
    ctx.font = 'italic 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('No discoveries yet.', logX + 12, ly);
    ly += 20;
    ctx.fillText('Fly close to a planet,', logX + 12, ly);
    ly += 20;
    ctx.fillText('hold E, and scan it.', logX + 12, ly);
  } else {
    const shown = state.log.slice(-C.logLinesMax);
    for (const entry of shown) {
      ctx.fillStyle = '#7fe6a2';
      ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`${entry.icon} ${entry.name}  +${entry.data}`, logX + 12, ly);
      ly += 19;
      ctx.fillStyle = '#ffd479';
      ctx.font = '13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(entry.type, logX + 12, ly);
      ly += 18;
      ctx.fillStyle = '#b9cbe4';
      ctx.font = '12px "Segoe UI", system-ui, sans-serif';
      ly = wrapText(ctx, entry.fact, logX + 12, ly, logW - 24, 15) + 6;
      ctx.strokeStyle = 'rgba(160, 200, 255, 0.18)';
      ctx.beginPath();
      ctx.moveTo(logX + 12, ly - 3);
      ctx.lineTo(logX + logW - 12, ly - 3);
      ctx.stroke();
    }
  }
  ctx.textBaseline = 'alphabetic';

  // --- Minimap (bottom-left). ---
  const mmW = 220;
  const mmH = 156;
  const mmX = 16;
  const mmY = C.viewHeight - mmH - 16;
  ctx.fillStyle = 'rgba(5, 10, 22, 0.78)';
  ctx.fillRect(mmX, mmY, mmW, mmH);
  ctx.strokeStyle = 'rgba(160, 200, 255, 0.35)';
  ctx.strokeRect(mmX + 0.5, mmY + 0.5, mmW, mmH);
  ctx.fillStyle = '#cfe4ff';
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('STAR CHART', mmX + 8, mmY + 16);
  const sx = (x) => mmX + 10 + (x / C.sectorWidth) * (mmW - 20);
  const sy = (y) => mmY + 24 + (y / C.sectorHeight) * (mmH - 34);
  ctx.fillStyle = 'rgba(214, 48, 92, 0.25)';
  ctx.beginPath();
  ctx.arc(sx(neb.x), sy(neb.y), (neb.radius / C.sectorWidth) * (mmW - 20), 0, Math.PI * 2);
  ctx.fill();
  for (const p of state.planets) {
    ctx.fillStyle = p.scanned ? '#7fe6a2' : '#ffd479';
    ctx.beginPath();
    ctx.arc(sx(p.x), sy(p.y), p.scanned ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#8ec6ef';
  ctx.fillRect(sx(port.x) - 4, sy(port.y) - 4, 8, 8);
  // Ship marker + view frame.
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(sx(ship.x), sy(ship.y));
  ctx.rotate(ship.angle);
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-4, 4);
  ctx.lineTo(-4, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx(camera.x), sy(camera.y), (C.viewWidth / C.sectorWidth) * (mmW - 20), (C.viewHeight / C.sectorHeight) * (mmH - 34));

  // --- Controls hint (bottom-center). ---
  ctx.fillStyle = 'rgba(5, 10, 22, 0.6)';
  ctx.fillRect(300, C.viewHeight - 34, 680, 24);
  ctx.fillStyle = '#b9cbe4';
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / arrows — fly   ·   E (hold) — scan   ·   Shift — boost   ·   Click chart — set course   ·   R — restart   ·   P — pause', 640, C.viewHeight - 17);
  ctx.textAlign = 'left';

  // --- Banner + toast (centre). Banners belong to live play only; the
  // end screens carry their own headings, so a banner must not ghost
  // through them.
  if (state.banner && state.status === 'playing') {
    const a = Math.min(1, state.banner.t);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(5, 10, 22, 0.82)';
    const bw = 620;
    ctx.fillRect((C.viewWidth - bw) / 2, 150, bw, 84);
    ctx.strokeStyle = '#7fe6a2';
    ctx.lineWidth = 2;
    ctx.strokeRect((C.viewWidth - bw) / 2 + 0.5, 150.5, bw, 84);
    ctx.fillStyle = '#7fe6a2';
    ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.banner.text, C.viewWidth / 2, 186);
    ctx.fillStyle = '#eaf3ff';
    ctx.font = '16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(state.banner.sub, C.viewWidth / 2, 216);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }
  if (state.toast) {
    ctx.globalAlpha = Math.min(1, state.toast.t);
    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.toast.text, C.viewWidth / 2, 260);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  // --- Overlays: title / complete / failed / paused. ---
  if (state.status === 'title') drawTitle(ctx, state);
  if (state.status === 'complete') drawEnd(ctx, state, true);
  if (state.status === 'failed') drawEnd(ctx, state, false);
  if (ui.paused && state.status === 'playing') {
    ctx.fillStyle = 'rgba(4, 6, 15, 0.66)';
    ctx.fillRect(0, 0, C.viewWidth, C.viewHeight);
    ctx.fillStyle = '#eaf3ff';
    ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('❚❚ PAUSED', C.viewWidth / 2, C.viewHeight / 2);
    ctx.font = '18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press P to resume', C.viewWidth / 2, C.viewHeight / 2 + 40);
    ctx.textAlign = 'left';
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.72)';
  ctx.fillRect(0, 0, C.viewWidth, C.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('A MAKE.FUN BOUNTY ENTRY  ·  AN ORIGINAL SPACE EXPLORATION GAME', C.viewWidth / 2, 108);
  ctx.fillStyle = '#eaf3ff';
  ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('STARWARD SURVEY', C.viewWidth / 2, 180);
  ctx.fillStyle = '#8ec6ef';
  ctx.font = '21px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Pilot the survey ship SV Meridian. Chart all 8 worlds before your fuel runs out.', C.viewWidth / 2, 222);

  // How-to-play card.
  const bx = 300;
  const by = 262;
  const bw = 680;
  const bh = 300;
  ctx.fillStyle = 'rgba(10, 18, 36, 0.92)';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = 'rgba(160, 200, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx + 0.5, by + 0.5, bw, bh);
  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('HOW TO PLAY', C.viewWidth / 2, by + 34);
  ctx.fillStyle = '#eaf3ff';
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  const lines = [
    'GOAL — Fly to each of the 8 planets and scan it. Chart them all to finish the sector.',
    'FLY — WASD or arrow keys (inertia physics). Click the star chart to set a course.',
    'SCAN — Fly inside a planet’s dashed ring, then HOLD E until the ring fills.',
    'FUEL — Thrust, boost and scanning burn fuel. Dock at Meridian Port to refuel,',
    '          or pick up green fuel crystals. The red nebula burns fuel ×3 — avoid it.',
    'DANGER — Asteroids damage your hull. Dock at the port to repair.',
    'SCORE — Planets pay 60–100 DATA, the rare Crystal World pays 180, data cores +25.',
  ];
  let y = by + 66;
  for (const line of lines) {
    ctx.fillText(line, C.viewWidth / 2, y);
    y += 27;
  }
  ctx.fillStyle = '#7fe6a2';
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('▶  Click or press ENTER to launch', C.viewWidth / 2, by + bh + 44);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state, won) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.78)';
  ctx.fillRect(0, 0, C.viewWidth, C.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7fe6a2' : '#ff7d7d';
  ctx.font = 'bold 52px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(won ? '★ SECTOR SURVEYED ★' : '✕ SURVEY FAILED', C.viewWidth / 2, 120);
  ctx.fillStyle = '#eaf3ff';
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  if (won) {
    ctx.fillText(`Rank earned: ${state.rating}`, C.viewWidth / 2, 162);
  } else {
    ctx.fillText(state.failReason, C.viewWidth / 2, 162);
  }
  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`TOTAL DATA  ${state.data}      ·      SURVEYED ${state.surveyed} / ${C.planetCount}      ·      TIME ${fmtTime(state.elapsed)}`, C.viewWidth / 2, 206);

  // Planet checklist.
  const bx = 330;
  const by = 240;
  const bw = 620;
  const bh = 320;
  ctx.fillStyle = 'rgba(10, 18, 36, 0.92)';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = 'rgba(160, 200, 255, 0.45)';
  ctx.strokeRect(bx + 0.5, by + 0.5, bw, bh);
  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SURVEY MANIFEST', C.viewWidth / 2, by + 30);
  let y = by + 62;
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  for (const p of state.planets) {
    ctx.fillStyle = p.scanned ? '#7fe6a2' : '#8fa8c8';
    ctx.fillText(`${p.scanned ? '✓' : '○'}  ${p.icon} ${p.name} — ${p.label}`, C.viewWidth / 2 - 260, y);
    ctx.fillStyle = p.scanned ? '#eaf3ff' : '#5d7290';
    ctx.fillText(p.scanned ? `+${p.data} DATA` : 'not charted', C.viewWidth / 2 + 260, y);
    y += 28;
  }
  ctx.fillStyle = '#7fe6a2';
  ctx.font = 'bold 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press R to survey the sector again', C.viewWidth / 2, by + bh + 42);
  ctx.textAlign = 'left';
}
