// Painting Larkwater: sky, hills, water, dock, Sella and her rod, the line,
// the bobber, fish shadows and the fish themselves. Everything is drawn
// with canvas paths from the species' own shape data — no image assets,
// so the game plays offline from its own files.

export const SCENE = { width: 1280, height: 720, horizonY: 302, dockY: 486 };

function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function distanceToX(distanceM) {
  return Math.min(1218, 348 + distanceM * 8.4);
}

export function waterYAt(distanceM, timeSec) {
  // Farther casts sit higher on the water plane; gentle bob.
  return 618 - Math.min(240, distanceM * 2.55) + Math.sin(timeSec * 1.7 + distanceM) * 2.4;
}

function drawSky(ctx, view) {
  const { palette, phase, weather, timeSec } = view;
  const grad = ctx.createLinearGradient(0, 0, 0, SCENE.horizonY + 40);
  grad.addColorStop(0, palette.skyTop);
  grad.addColorStop(0.55, palette.skyMid);
  grad.addColorStop(1, palette.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCENE.width, SCENE.horizonY + 2);

  // Stars at night, fading in as the sky darkens.
  if (phase.id === "night" || phase.id === "dusk") {
    ctx.fillStyle = phase.id === "night" ? "rgba(255,255,240,0.9)" : "rgba(255,255,240,0.35)";
    for (let i = 0; i < 90; i++) {
      const x = hash01(i * 3 + 1) * SCENE.width;
      const y = hash01(i * 3 + 2) * 210;
      const r = 0.7 + hash01(i * 3 + 3) * 1.5;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * 0.7 + i));
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sun or moon with a soft halo.
  const sunX = phase.id === "dawn" ? 950 : phase.id === "dusk" ? 880 : phase.id === "night" ? 1010 : 1020;
  const sunY = 40 + palette.sunY * 330;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, palette.sun + "cc");
  halo.addColorStop(0.25, palette.sun + "55");
  halo.addColorStop(1, palette.sun + "00");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = palette.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, phase.id === "night" ? 30 : 38, 0, Math.PI * 2); ctx.fill();
  if (phase.id === "night") {
    ctx.fillStyle = palette.skyMid;
    ctx.beginPath(); ctx.arc(sunX + 20, sunY - 10, 24, 0, Math.PI * 2); ctx.fill();
  }
  view.sunX = sunX;

  // Clouds drift; rain clouds sit lower and darker.
  const cloudCount = weather.id === "rain" ? 9 : weather.id === "mist" ? 5 : 6;
  for (let i = 0; i < cloudCount; i++) {
    const speed = weather.id === "breeze" ? 9 : 4;
    const cx = ((hash01(i * 7 + 5) * 1500 + timeSec * speed) % 1560) - 140;
    const cy = 34 + hash01(i * 7 + 6) * (weather.id === "rain" ? 90 : 130);
    const s = 0.7 + hash01(i * 7 + 7) * 1.1;
    ctx.fillStyle = weather.id === "rain" ? "rgba(52,64,84,0.42)" : "rgba(255,255,255,0.20)";
    for (const [dx, dy, r] of [[0, 0, 40], [52, 6, 30], [-54, 8, 27]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.7, r * s * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHills(ctx, view) {
  const { palette, spot } = view;
  const ridge = (baseY, amp, seed, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, SCENE.horizonY + 2);
    for (let x = 0; x <= SCENE.width; x += 32) {
      const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - hash01(seed + x) * 14;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(SCENE.width, SCENE.horizonY + 2);
    ctx.closePath();
    ctx.fill();
  };
  ridge(296, 92 + spot.hillShade * 160, 2.1, palette.hillsFar);
  ridge(304, 46 + spot.hillShade * 90, 5.7, palette.hillsNear);

  // Pine silhouettes along the near shore.
  ctx.fillStyle = palette.hillsNear;
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 50 + hash01(i * 11) * 26;
    if (x < 330) continue; // keep the dock clearing open
    const hgt = 30 + hash01(i * 11 + 1) * 42;
    const base = SCENE.horizonY + 4;
    ctx.beginPath();
    ctx.moveTo(x, base - hgt);
    ctx.lineTo(x - hgt * 0.24, base);
    ctx.lineTo(x + hgt * 0.24, base);
    ctx.closePath();
    ctx.fill();
  }
  // The drowned chapel spire in the Deep Hollow.
  if (spot.id === "hollow") {
    ctx.fillStyle = palette.hillsNear;
    ctx.fillRect(1086, 196, 26, 108);
    ctx.beginPath();
    ctx.moveTo(1078, 198); ctx.lineTo(1099, 148); ctx.lineTo(1120, 198);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,196,96,0.95)";
    ctx.fillRect(1094, 226, 9, 15);
  }
}

function drawWater(ctx, view) {
  const { palette, phase, weather, timeSec } = view;
  const grad = ctx.createLinearGradient(0, SCENE.horizonY, 0, SCENE.height);
  grad.addColorStop(0, palette.waterTop);
  grad.addColorStop(1, palette.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SCENE.horizonY, SCENE.width, SCENE.height - SCENE.horizonY);

  // Sun/moon glitter column.
  const sunX = view.sunX || 950;
  ctx.fillStyle = palette.sparkle;
  for (let i = 0; i < 130; i++) {
    const row = hash01(i * 13 + 1);
    const y = SCENE.horizonY + 8 + row * row * 390;
    const spread = 26 + row * 190;
    const x = sunX + (hash01(i * 13 + 2) - 0.5) * 2 * spread
      + Math.sin(timeSec * 1.4 + i * 1.7) * 7;
    const w = 6 + row * 44 * hash01(i * 13 + 3);
    ctx.globalAlpha = 0.1 + 0.5 * Math.abs(Math.sin(timeSec * 1.1 + i * 2.3)) * (weather.id === "rain" ? 0.35 : 1);
    ctx.fillRect(x - w / 2, y, w, 2.2);
  }
  ctx.globalAlpha = 1;

  // Drifting wave strokes.
  ctx.strokeStyle = "rgba(255,255,255,0.20)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const y = SCENE.horizonY + 16 + hash01(i * 17 + 1) * 380;
    const x = ((hash01(i * 17 + 2) * 1400 + timeSec * (weather.id === "breeze" ? 26 : 11)) % 1420) - 70;
    const w = 26 + hash01(i * 17 + 3) * 70;
    ctx.globalAlpha = 0.1 + hash01(i * 17 + 4) * 0.22;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 3.5, x + w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  if (weather.id === "rain") drawRain(ctx, view);
  if (weather.id === "mist") drawMist(ctx, view);
  if (phase.id === "night" || phase.id === "dusk") {
    // Lantern light pooling on the water by the dock.
    const pool = ctx.createRadialGradient(300, 540, 10, 300, 540, 330);
    pool.addColorStop(0, "rgba(255,190,90,0.30)");
    pool.addColorStop(1, "rgba(255,190,90,0)");
    ctx.fillStyle = pool;
    ctx.fillRect(0, 300, 700, 420);
  }
}

function drawRain(ctx, view) {
  ctx.strokeStyle = "rgba(210,230,250,0.5)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 150; i++) {
    const x = (hash01(i * 19 + 1) * 1400 + view.timeSec * 260) % 1400 - 60;
    const y = (hash01(i * 19 + 2) * 760 + view.timeSec * 780) % 760;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 17);
  }
  ctx.stroke();
  // Rain rings on the surface.
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 26; i++) {
    const x = hash01(i * 23 + 1) * SCENE.width;
    const y = SCENE.horizonY + 30 + hash01(i * 23 + 2) * 370;
    const r = 3 + ((view.timeSec * 14 + i * 7) % 13);
    ctx.globalAlpha = Math.max(0, 0.5 - r * 0.035);
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawMist(ctx, view) {
  for (let band = 0; band < 4; band++) {
    const y = 268 + band * 92;
    const drift = Math.sin(view.timeSec * 0.16 + band * 1.9) * 60;
    const grad = ctx.createLinearGradient(0, y - 34, 0, y + 34);
    grad.addColorStop(0, "rgba(232,240,248,0)");
    grad.addColorStop(0.5, "rgba(232,240,248,0.30)");
    grad.addColorStop(1, "rgba(232,240,248,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(-80 + drift, y - 34, SCENE.width + 160, 68);
  }
}

function drawReeds(ctx, view) {
  const density = view.spot.reedDensity;
  const count = Math.round(16 + density * 60);
  ctx.lineWidth = 3.4;
  for (let i = 0; i < count; i++) {
    const side = i % 3 === 0 ? 1 : 0;
    const x = side ? SCENE.width - hash01(i * 29 + 1) * 150 : hash01(i * 29 + 1) * 120;
    const baseY = SCENE.height + 6;
    const hgt = 90 + hash01(i * 29 + 2) * 150 * (0.5 + density);
    const sway = Math.sin(view.timeSec * 1.2 + i * 1.3) * (view.weather.id === "breeze" ? 9 : 4);
    ctx.strokeStyle = i % 4 === 0 ? "#3d5c3a" : "#2c4a34";
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.4, baseY - hgt * 0.6, x + sway, baseY - hgt);
    ctx.stroke();
    if (i % 5 === 0) { // cattail head
      ctx.fillStyle = "#6b4a2a";
      ctx.beginPath();
      ctx.ellipse(x + sway, baseY - hgt - 8, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawDockAndSella(ctx, view) {
  const { palette, phase, timeSec } = view;
  const dockY = SCENE.dockY;
  // Posts and planks.
  ctx.fillStyle = "#4a3626";
  for (const px of [46, 168, 292]) ctx.fillRect(px, dockY + 12, 17, 150);
  const plankGrad = ctx.createLinearGradient(0, dockY, 0, dockY + 26);
  plankGrad.addColorStop(0, "#8a6844");
  plankGrad.addColorStop(1, "#5f4630");
  ctx.fillStyle = plankGrad;
  ctx.beginPath();
  ctx.moveTo(0, dockY + 18);
  ctx.lineTo(338, dockY - 4);
  ctx.lineTo(352, dockY + 16);
  ctx.lineTo(0, dockY + 44);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(40,26,16,0.55)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = 14 + i * 40;
    ctx.beginPath();
    ctx.moveTo(x, dockY + 16 - i * 2.4);
    ctx.lineTo(x + 12, dockY + 40 - i * 2.4);
    ctx.stroke();
  }
  // Tackle crate and bucket of the day's catch.
  ctx.fillStyle = "#7a5a38";
  ctx.fillRect(52, dockY - 34, 58, 36);
  ctx.strokeStyle = "#543d24";
  ctx.strokeRect(52, dockY - 34, 58, 36);
  ctx.beginPath(); ctx.moveTo(52, dockY - 16); ctx.lineTo(110, dockY - 16); ctx.stroke();
  ctx.fillStyle = "#5d6d75";
  ctx.beginPath();
  ctx.moveTo(126, dockY - 30); ctx.lineTo(162, dockY - 30);
  ctx.lineTo(157, dockY + 2); ctx.lineTo(131, dockY + 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#9fd4e8";
  ctx.beginPath(); ctx.ellipse(144, dockY - 30, 18, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  if (view.bucketFish > 0) {
    ctx.fillStyle = "#c8d8ce";
    ctx.beginPath();
    ctx.moveTo(136, dockY - 32); ctx.lineTo(124, dockY - 46); ctx.lineTo(146, dockY - 40);
    ctx.closePath(); ctx.fill();
  }

  // Lantern post: Sella keeps the ferry lantern lit from dusk.
  const lampX = 318, lampY = dockY - 148;
  ctx.strokeStyle = "#3a2c1e";
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(lampX, dockY); ctx.lineTo(lampX, lampY + 16); ctx.stroke();
  const lit = phase.id === "dusk" || phase.id === "night" || phase.id === "dawn";
  if (lit) {
    const glow = ctx.createRadialGradient(lampX, lampY, 4, lampX, lampY, 120);
    glow.addColorStop(0, "rgba(255,205,110,0.75)");
    glow.addColorStop(1, "rgba(255,205,110,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(lampX - 125, lampY - 125, 250, 250);
  }
  ctx.fillStyle = "#2e2419";
  ctx.fillRect(lampX - 13, lampY - 17, 26, 34);
  ctx.fillStyle = lit ? "#ffd98a" : "#b9c4c9";
  const flicker = lit ? Math.sin(timeSec * 9) * 1.6 : 0;
  ctx.fillRect(lampX - 8, lampY - 11 + flicker * 0.2, 16, 22);
  ctx.fillStyle = "#2e2419";
  ctx.beginPath();
  ctx.moveTo(lampX - 17, lampY - 17); ctx.lineTo(lampX, lampY - 30); ctx.lineTo(lampX + 17, lampY - 17);
  ctx.closePath(); ctx.fill();

  drawSella(ctx, view);
  void palette;
}

// Sella, the ferryman's daughter: yellow rain coat, red scarf, wide hat.
// Her rod bends with line tension; her stance leans into the fight.
function drawSella(ctx, view) {
  const lean = view.lean || 0; // -1 easing .. 1 hauling
  const baseX = 218, feetY = SCENE.dockY - 2;
  const hipX = baseX + lean * 7, hipY = feetY - 74;
  const shoulderX = hipX + 10 + lean * 13, shoulderY = hipY - 58;
  const headX = shoulderX + 4, headY = shoulderY - 26;

  // Legs and boots.
  ctx.strokeStyle = "#33414e";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(hipX - 4, hipY); ctx.lineTo(baseX - 20, feetY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hipX + 6, hipY); ctx.lineTo(baseX + 26, feetY - 4); ctx.stroke();
  ctx.fillStyle = "#22303c";
  ctx.fillRect(baseX - 34, feetY - 9, 30, 10);
  ctx.fillRect(baseX + 14, feetY - 9, 32, 10);

  // Coat.
  const coat = ctx.createLinearGradient(shoulderX - 26, shoulderY, shoulderX + 30, hipY + 30);
  coat.addColorStop(0, "#f2b63c");
  coat.addColorStop(1, "#d98f26");
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 22, shoulderY - 4);
  ctx.quadraticCurveTo(shoulderX + 26, shoulderY - 8, shoulderX + 24, shoulderY + 30);
  ctx.lineTo(hipX + 26, hipY + 26);
  ctx.quadraticCurveTo(hipX, hipY + 36, hipX - 28, hipY + 24);
  ctx.quadraticCurveTo(shoulderX - 28, shoulderY + 34, shoulderX - 22, shoulderY - 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(146,94,18,0.8)";
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(shoulderX + 2, shoulderY + 2); ctx.lineTo(hipX + 2, hipY + 28); ctx.stroke();

  // Scarf fluttering behind.
  const flutter = Math.sin(view.timeSec * 3.1) * 6 + (view.weather.id === "breeze" ? 10 : 0);
  ctx.fillStyle = "#c0392b";
  ctx.beginPath();
  ctx.moveTo(shoulderX - 8, shoulderY - 6);
  ctx.quadraticCurveTo(shoulderX - 44, shoulderY + 2 + flutter * 0.4, shoulderX - 62, shoulderY + 22 + flutter);
  ctx.lineTo(shoulderX - 40, shoulderY + 26 + flutter * 0.6);
  ctx.quadraticCurveTo(shoulderX - 22, shoulderY + 14, shoulderX - 4, shoulderY + 8);
  ctx.closePath();
  ctx.fill();

  // Head, hair, hat.
  ctx.fillStyle = "#f0c8a0";
  ctx.beginPath(); ctx.arc(headX, headY, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#4a3220";
  ctx.beginPath(); ctx.arc(headX - 8, headY + 8, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7a4a26";
  ctx.beginPath(); ctx.ellipse(headX + 2, headY - 12, 30, 7.5, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(headX, headY - 19, 16, 11, -0.08, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2c3e50";
  ctx.beginPath(); ctx.arc(headX + 10, headY - 1, 2.4, 0, Math.PI * 2); ctx.fill();

  // Arms to the rod handle, then the rod itself, bent by tension.
  const handX = shoulderX + 44, handY = shoulderY + 26;
  ctx.strokeStyle = "#e0a02e";
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(shoulderX + 8, shoulderY + 8); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulderX + 2, shoulderY + 16); ctx.lineTo(handX - 16, handY + 12); ctx.stroke();
  ctx.fillStyle = "#f0c8a0";
  ctx.beginPath(); ctx.arc(handX, handY, 7, 0, Math.PI * 2); ctx.fill();

  const bend = view.rodBend || 0; // 0 straight .. 1 fully loaded
  const rodLen = 252;
  const rodAngle = view.rodAngle !== undefined ? view.rodAngle : -0.62;
  const tipX = handX + Math.cos(rodAngle) * rodLen - bend * 66;
  const tipY = handY + Math.sin(rodAngle) * rodLen + bend * 88;
  const ctrlX = handX + Math.cos(rodAngle) * rodLen * 0.55;
  const ctrlY = handY + Math.sin(rodAngle) * rodLen * 0.55 + bend * 26;
  ctx.strokeStyle = "#5d4030";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(handX - 26, handY + 14);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,235,200,0.65)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(handX - 24, handY + 11);
  ctx.quadraticCurveTo(ctrlX, ctrlY - 2, tipX, tipY - 1);
  ctx.stroke();
  // Reel drum.
  ctx.fillStyle = "#8a6d3b";
  ctx.beginPath(); ctx.arc(handX - 8, handY + 14, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5d4a26";
  ctx.beginPath(); ctx.arc(handX - 8, handY + 14, 4.5, 0, Math.PI * 2); ctx.fill();

  view.rodTip = { x: tipX, y: tipY };
}

// A fish drawn from its species shape: body, tail, fins, pattern, eye.
// angle in radians, head pointing +x before rotation; flip mirrors it.
export function drawFish(ctx, x, y, lengthPx, angle, species, opts = {}) {
  const { depth, tail, pattern, fin } = species.shape;
  const c = species.colors;
  const L = lengthPx, H = L * depth;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.silhouette) ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 0.4;

  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(L * 0.5, 0);
    ctx.quadraticCurveTo(L * 0.28, -H * 0.62, -L * 0.08, -H * 0.5);
    ctx.quadraticCurveTo(-L * 0.38, -H * 0.34, -L * 0.46, -H * 0.1);
    ctx.lineTo(-L * 0.46, H * 0.1);
    ctx.quadraticCurveTo(-L * 0.38, H * 0.34, -L * 0.08, H * 0.5);
    ctx.quadraticCurveTo(L * 0.28, H * 0.62, L * 0.5, 0);
    ctx.closePath();
  };

  // Tail fin behind the body.
  ctx.fillStyle = opts.silhouette ? "#0d2436" : c.accent;
  ctx.beginPath();
  if (tail === "fork") {
    ctx.moveTo(-L * 0.44, 0);
    ctx.lineTo(-L * 0.68, -H * 0.62);
    ctx.lineTo(-L * 0.58, 0);
    ctx.lineTo(-L * 0.68, H * 0.62);
  } else if (tail === "eel") {
    ctx.moveTo(-L * 0.44, -H * 0.16);
    ctx.quadraticCurveTo(-L * 0.78, 0, -L * 0.44, H * 0.16);
  } else if (tail === "point") {
    ctx.moveTo(-L * 0.44, -H * 0.12);
    ctx.lineTo(-L * 0.72, 0);
    ctx.lineTo(-L * 0.44, H * 0.12);
  } else {
    ctx.moveTo(-L * 0.44, 0);
    ctx.quadraticCurveTo(-L * 0.72, -H * 0.55, -L * 0.66, 0);
    ctx.quadraticCurveTo(-L * 0.72, H * 0.55, -L * 0.44, 0);
  }
  ctx.closePath();
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(L * 0.16, -H * 0.48);
  ctx.quadraticCurveTo(-L * 0.05, -H * (0.55 + fin * 0.55), -L * 0.3, -H * 0.4);
  ctx.quadraticCurveTo(-L * 0.05, -H * 0.34, L * 0.16, -H * 0.48);
  ctx.closePath();
  ctx.fill();

  // Body with back-to-belly gradient.
  const grad = ctx.createLinearGradient(0, -H * 0.6, 0, H * 0.6);
  if (opts.silhouette) {
    grad.addColorStop(0, "#123146");
    grad.addColorStop(1, "#0d2436");
  } else {
    grad.addColorStop(0, c.back);
    grad.addColorStop(0.55, c.back);
    grad.addColorStop(1, c.belly);
  }
  bodyPath();
  ctx.fillStyle = grad;
  ctx.fill();

  if (!opts.silhouette) {
    ctx.save();
    bodyPath();
    ctx.clip();
    ctx.fillStyle = c.accent;
    ctx.globalAlpha = 0.55;
    if (pattern === "stripes") {
      for (let i = 0; i < 5; i++) {
        const sx = L * (0.3 - i * 0.17);
        ctx.beginPath();
        ctx.ellipse(sx, 0, L * 0.035, H * 0.62, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pattern === "bands") {
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(L * (0.22 - i * 0.2), -H * 0.6, L * 0.09, H * 1.2);
      }
    } else if (pattern === "spots") {
      for (let i = 0; i < 16; i++) {
        const sx = L * (0.38 - hash01(i * 3 + L) * 0.8);
        const sy = (hash01(i * 3 + 1 + L) - 0.5) * H * 0.8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.4 + hash01(i * 3 + 2) * (L * 0.028), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pattern === "glow") {
      ctx.globalAlpha = 0.95;
      for (let i = 0; i < 7; i++) {
        const sx = L * (0.34 - i * 0.13);
        const glow = ctx.createRadialGradient(sx, H * 0.16, 0.5, sx, H * 0.16, L * 0.07);
        glow.addColorStop(0, "rgba(255,214,120,0.95)");
        glow.addColorStop(1, "rgba(255,214,120,0)");
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(sx, H * 0.16, L * 0.07, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#ffd678";
      ctx.beginPath(); ctx.arc(L * 0.44, -H * 0.3, L * 0.035, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Gill curve and pectoral fin.
    ctx.strokeStyle = "rgba(20,34,40,0.4)";
    ctx.lineWidth = Math.max(1.4, L * 0.012);
    ctx.beginPath();
    ctx.arc(L * 0.3, 0, H * 0.42, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = c.accent;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.moveTo(L * 0.18, H * 0.2);
    ctx.quadraticCurveTo(L * 0.02, H * 0.62, -L * 0.1, H * 0.3);
    ctx.quadraticCurveTo(L * 0.06, H * 0.16, L * 0.18, H * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();

    // Eye and mouth.
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(L * 0.36, -H * 0.14, Math.max(2.6, L * 0.032), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#16222c";
    ctx.beginPath(); ctx.arc(L * 0.375, -H * 0.14, Math.max(1.5, L * 0.018), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(20,34,40,0.65)";
    ctx.lineWidth = Math.max(1.4, L * 0.011);
    ctx.beginPath();
    ctx.arc(L * 0.47, H * 0.06, L * 0.045, 0.4, 2.2);
    ctx.stroke();
    // Whiskers for catfish-like silhouettes read instantly.
    if (species.id === "silt-catfish" || species.id === "old-lanternjaw") {
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(L * 0.48, H * 0.1 * s);
        ctx.quadraticCurveTo(L * 0.62, H * 0.3 * s, L * 0.58, H * 0.52 * s);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawLineAndBobber(ctx, view) {
  if (!view.lineTo || !view.rodTip) return;
  const from = view.rodTip;
  const to = view.lineTo;
  const tension = view.tension01 || 0;
  const sag = (1 - tension) * 44 + 4;
  ctx.strokeStyle = tension > 0.86 ? "rgba(255,120,110,0.95)" : "rgba(240,248,255,0.88)";
  ctx.lineWidth = tension > 0.5 ? 2.4 : 1.7;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo((from.x + to.x) / 2, Math.max(from.y, to.y) + sag, to.x, to.y);
  ctx.stroke();

  if (view.bobber) {
    const b = view.bobber;
    // Ripples around the bobber; bigger when a fish is mouthing the bait.
    const ripple = b.ripple || 0;
    if (ripple > 0) {
      for (let i = 0; i < 3; i++) {
        const r = 10 + ((view.timeSec * 26 + i * 17) % 46) * ripple;
        ctx.strokeStyle = "rgba(255,255,255,0.55)";
        ctx.lineWidth = 2.6;
        ctx.globalAlpha = Math.max(0, 0.95 - r * 0.014);
        ctx.beginPath();
        ctx.ellipse(b.x, b.y + 5, r * 1.65, r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (!b.submerged) {
      ctx.fillStyle = "#e8e3d8";
      ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#d63c2f";
      ctx.beginPath(); ctx.arc(b.x, b.y, 8, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillRect(b.x - 1.6, b.y - 19, 3.2, 12);
      ctx.fillStyle = "#ffd23c";
      ctx.beginPath(); ctx.arc(b.x, b.y - 20, 3.6, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawParticles(ctx, view) {
  for (const p of view.particles || []) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color || "#eaf7ff";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Full frame. view carries palette/phase/weather/spot/timeSec plus the
// gameplay marks: shadows, fish, bobber, lineTo, tension01, rodBend, lean,
// particles, bucketFish.
export function drawWorld(ctx, view) {
  drawSky(ctx, view);
  drawHills(ctx, view);
  drawWater(ctx, view);

  // Fish shadows cruising under the surface telegraph the cast.
  for (const s of view.shadows || []) {
    drawFish(ctx, s.x, s.y, s.lengthPx, s.angle || 0, s.species, {
      silhouette: true, alpha: 0.27, flip: s.flip,
    });
  }

  drawDockAndSella(ctx, view);

  // Wake rings where the hooked fish thrashes at the surface: the fight is
  // tethered to the water, not floating over it.
  if (view.wake) {
    const wk = view.wake;
    for (let i = 0; i < 4; i++) {
      const r = 16 + ((view.timeSec * 34 + i * 23) % 92) * wk.strength;
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = Math.max(0, 0.8 - r * 0.008);
      ctx.beginPath();
      ctx.ellipse(wk.x, wk.y, r * 1.7, r * 0.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(240,250,255,0.5)";
    for (let i = 0; i < 9; i++) {
      const fx = wk.x + Math.sin(i * 2.4 + view.timeSec * 3) * 34 * wk.strength;
      const fy = wk.y + Math.cos(i * 1.7) * 5;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 7 + (i % 3) * 4, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawLineAndBobber(ctx, view);

  if (view.fish) {
    const f = view.fish;
    if (f.underwater) {
      drawFish(ctx, f.x, f.y, f.lengthPx, f.angle, f.species, { silhouette: true, alpha: 0.5, flip: f.flip });
    } else {
      drawFish(ctx, f.x, f.y, f.lengthPx, f.angle, f.species, { flip: f.flip });
    }
  }

  drawParticles(ctx, view);
  drawReeds(ctx, view);
}
