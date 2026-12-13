// The interface that stays out of the water: a counted-catch HUD along the
// top, cast and tension meters where the eye already is, the catch card
// when a fish lands, and the day log + tackle shop panel that shows what
// the day was worth. Rarity always carries an icon and a word.

import { RARITIES, SPECIES, speciesById } from "./fish-species.js";
import { GEAR_SHELVES, dayTotals, collectionCount } from "./day-log-shop.js";
import { formatClock } from "./spot-weather.js";
import { drawFish } from "./water-renderer.js";

const INK = "#f4f1e4";
const PANEL = "rgba(13,28,40,0.88)";
const PANEL_EDGE = "rgba(255,214,140,0.55)";
const NUM_FONT = (size, weight = 700) => `${weight} ${size}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
const UI_FONT = (size, weight = 600) => `${weight} ${size}px "Segoe UI", system-ui, -apple-system, sans-serif`;

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, r = 14) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function chip(ctx, x, y, text, accent) {
  ctx.font = UI_FONT(17, 700);
  const w = ctx.measureText(text).width + 26;
  roundRectPath(ctx, x, y, w, 34, 17);
  ctx.fillStyle = "rgba(10,24,36,0.78)";
  ctx.fill();
  ctx.strokeStyle = accent || "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 13, y + 18);
  return w;
}

// Top bar: where, when, weather — and the catch, counted.
export function drawHud(ctx, state) {
  const { day, minute, phase, weather, spot, ledger } = state;
  const totals = dayTotals(ledger);
  let x = 16;
  x += chip(ctx, x, 14, `Day ${day} · ${formatClock(minute)} ${phase.icon} ${phase.name}`) + 8;
  x += chip(ctx, x, 14, `${weather.icon} ${weather.name}`) + 8;
  chip(ctx, x, 14, `⚓ ${spot.name}`, "rgba(255,200,110,0.8)");

  // Counted catch, top right: fish, kilos, coins in hand.
  const label = `🐟 ${totals.fish} fish · ${totals.kg.toFixed(1)} kg · 🪙 ${ledger.coins} coins`;
  ctx.font = NUM_FONT(19);
  const w = ctx.measureText(label).width + 30;
  roundRectPath(ctx, 1280 - 16 - w, 14, w, 36, 18);
  ctx.fillStyle = "rgba(46,32,10,0.85)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,200,110,0.85)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = "#ffe3ae";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 1280 - 16 - w + 15, 33);
}

export function drawCastMeter(ctx, cast) {
  const x = 390, y = 636, w = 500, h = 30;
  panel(ctx, x - 18, y - 44, w + 36, 104, 16);
  ctx.fillStyle = INK;
  ctx.font = UI_FONT(19, 800);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  if (cast.stage === "power") {
    ctx.fillText("CAST POWER — press SPACE to lock", x, y - 22);
    // Distance bands painted on the bar: near / mid / far deep.
    const bands = [[0, 0.42, "#3f7d5a", "NEAR"], [0.42, 0.72, "#2e6b8a", "MID"], [0.72, 1, "#5b4a8a", "FAR DEEP"]];
    for (const [a, b, color, name] of bands) {
      ctx.fillStyle = color;
      ctx.fillRect(x + a * w, y, (b - a) * w, h);
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.font = UI_FONT(14, 800);
      ctx.fillText(name, x + a * w + 8, y + h / 2 + 1);
    }
    ctx.fillStyle = "#ffd23c";
    ctx.fillRect(x + cast.power * w - 3, y - 7, 6, h + 14);
    ctx.font = NUM_FONT(18);
    ctx.fillStyle = INK;
    ctx.fillText(`${Math.round(cast.power * cast.rodRangeM)} m of ${cast.rodRangeM} m (${cast.rodName})`, x, y + h + 22);
  } else {
    ctx.fillText("ACCURACY — stop the needle in the gold", x, y - 22);
    ctx.fillStyle = "#274b66";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#7fd08c";
    ctx.fillRect(x + w * 0.33, y, w * 0.34, h);
    ctx.fillStyle = "#ffd23c";
    ctx.fillRect(x + w * 0.44, y, w * 0.12, h);
    const nx = x + (cast.needle * 0.5 + 0.5) * w;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(nx - 3, y - 7, 6, h + 14);
    ctx.font = UI_FONT(16, 600);
    ctx.fillStyle = INK;
    ctx.fillText(`Locked power ${Math.round(cast.power * cast.rodRangeM)} m — a wild cast lands short and shallow.`, x, y + h + 22);
  }
}

// The tension meter: slack, green, strain, snap — icon + word, not colour alone.
export function drawTensionMeter(ctx, fight, zone, mood) {
  const x = 340, y = 600, w = 600, h = 34;
  panel(ctx, x - 20, y - 58, w + 40, 128, 16);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = UI_FONT(21, 800);
  ctx.fillStyle = mood.id === "run" ? "#ff9d8a" : mood.id === "tired" ? "#a8e063" : INK;
  ctx.fillText(`${mood.icon} ${mood.label}`, x, y - 36);
  ctx.font = UI_FONT(16, 600);
  ctx.fillStyle = "rgba(244,241,228,0.85)";
  const moodW = ctx.measureText(`${mood.icon} ${mood.label}`).width;
  ctx.fillText(`— ${mood.hint}`, x + moodW + 34, y - 35);

  const [lo, hi] = fight.greenZone;
  const zones = [
    [0, 14, "#5d6d75"], [14, lo, "#2e6b8a"], [lo, hi, "#3f9d4e"],
    [hi, 92, "#d98f26"], [92, 100, "#c0392b"],
  ];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(x + (a / 100) * w, y, ((b - a) / 100) * w, h);
  }
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.font = UI_FONT(13, 800);
  ctx.fillText("SLACK", x + 4, y + h / 2 + 1);
  ctx.fillText("GREEN", x + (lo / 100) * w + 8, y + h / 2 + 1);
  ctx.fillText("SNAP", x + w - 46, y + h / 2 + 1);
  // Needle.
  const nx = x + (fight.tension / 100) * w;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(nx, y - 10); ctx.lineTo(nx - 8, y - 22); ctx.lineTo(nx + 8, y - 22);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.5, y - 6, 5, h + 12);

  ctx.font = NUM_FONT(15.5);
  ctx.fillStyle = INK;
  const combo = fight.combo >= 1 ? ` · combo ×${Math.floor(fight.combo)}` : "";
  ctx.fillText(
    `${fight.species.name} ${fight.weightKg.toFixed(1)} kg · ${zone.icon} ${zone.label} · ${fight.distanceM.toFixed(0)} m out${combo} · hold SPACE to reel`,
    x, y + h + 24,
  );
}

export function drawBanner(ctx, text, sub, color) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = UI_FONT(64, 900);
  ctx.lineWidth = 10;
  ctx.strokeStyle = "rgba(8,20,32,0.85)";
  ctx.strokeText(text, 640, 168);
  ctx.fillStyle = color || "#ffd23c";
  ctx.fillText(text, 640, 168);
  if (sub) {
    ctx.font = UI_FONT(24, 700);
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 640, 216);
    ctx.fillStyle = INK;
    ctx.fillText(sub, 640, 216);
  }
}

export function drawPrompt(ctx, text) {
  ctx.font = UI_FONT(21, 700);
  const w = ctx.measureText(text).width + 44;
  panel(ctx, 640 - w / 2, 648, w, 46, 23);
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 640, 672);
}

// The landed card: species, weight, rarity, price — the catch, counted.
export function drawCatchCard(ctx, card) {
  const { species, weightKg, price, isNewSpecies, isRecord, combo } = card;
  const rarity = RARITIES[species.rarity];
  const x = 360, y = 150, w = 560, h = 330;
  panel(ctx, x, y, w, h, 20);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = UI_FONT(20, 800);
  ctx.fillStyle = rarity.color;
  ctx.fillText(`${rarity.icon} ${rarity.label} ${rarity.icon}`, 640, y + 36);
  ctx.font = UI_FONT(40, 900);
  ctx.fillStyle = INK;
  ctx.fillText(species.name, 640, y + 78);
  drawFish(ctx, 640, y + 166, Math.min(300, 140 + weightKg * 8), -0.06, species, {});
  ctx.font = NUM_FONT(30);
  ctx.fillStyle = "#ffe3ae";
  ctx.fillText(`${weightKg.toFixed(2)} kg · 🪙 ${price} coins`, 640, y + 248);
  const flags = [];
  if (isNewSpecies) flags.push("✦ NEW SPECIES");
  if (isRecord) flags.push("🏆 Record");
  if (combo >= 3) flags.push(`Combo ×${Math.floor(combo)}`);
  ctx.font = UI_FONT(19, 700);
  ctx.fillStyle = "#a8e063";
  ctx.fillText(flags.join("   ") || "Counted in today's log", 640, y + 284);
  ctx.font = UI_FONT(16, 600);
  ctx.fillStyle = "rgba(244,241,228,0.75)";
  ctx.fillText("SPACE or click to cast again · L for log & shop", 640, y + 312);
}

// Day log + tackle shop: what the day was worth, and what it can buy.
export function drawLogShopPanel(ctx, state) {
  const { ledger, day } = state;
  const totals = dayTotals(ledger);
  const x = 120, y = 64, w = 1040, h = 596;
  panel(ctx, x, y, w, h, 20);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  ctx.font = UI_FONT(30, 900);
  ctx.fillStyle = INK;
  ctx.fillText(`Day ${day} log — Sella's ledger`, x + 30, y + 40);
  ctx.font = NUM_FONT(20);
  ctx.fillStyle = "#ffe3ae";
  const worthLine = totals.fish === 0
    ? "No fish yet today. The lake is waiting."
    : `${totals.fish} fish · ${totals.kg.toFixed(1)} kg · worth 🪙 ${totals.worth} coins`;
  ctx.fillText(worthLine, x + 30, y + 76);

  // Log rows (latest eight), rarity icon + name + weight + price.
  const rows = ledger.today.slice(-8).reverse();
  ctx.font = UI_FONT(18, 600);
  if (rows.length === 0) {
    ctx.fillStyle = "rgba(244,241,228,0.65)";
    ctx.fillText("Cast from the dock, the reeds or the deep hollow;", x + 30, y + 126);
    ctx.fillText("every landed fish is written here with its weight.", x + 30, y + 152);
  }
  rows.forEach((e, i) => {
    const ry = y + 118 + i * 34;
    const rarity = RARITIES[e.rarity];
    ctx.fillStyle = rarity.color;
    ctx.font = UI_FONT(18, 800);
    ctx.fillText(rarity.icon, x + 30, ry);
    ctx.fillStyle = INK;
    ctx.font = UI_FONT(18, 600);
    ctx.fillText(e.name, x + 58, ry);
    ctx.font = NUM_FONT(17);
    ctx.fillStyle = "rgba(244,241,228,0.85)";
    ctx.fillText(`${e.weightKg.toFixed(2)} kg`, x + 300, ry);
    ctx.fillStyle = "#ffe3ae";
    ctx.fillText(`🪙 ${e.price}`, x + 408, ry);
  });
  if (totals.best) {
    ctx.font = UI_FONT(17, 700);
    ctx.fillStyle = "#a8e063";
    ctx.fillText(`Best today: ${totals.best.name} ${totals.best.weightKg.toFixed(2)} kg`, x + 30, y + 118 + 8 * 34 + 6);
  }

  // Collection strip: silhouettes seen / unseen.
  const coll = collectionCount(ledger, SPECIES.length);
  ctx.font = UI_FONT(18, 800);
  ctx.fillStyle = INK;
  ctx.fillText(`Species log ${coll.seen}/${coll.total}`, x + 30, y + h - 96);
  SPECIES.forEach((sp, i) => {
    const sx = x + 52 + i * 60;
    const seen = !!ledger.lifetime.speciesSeen[sp.id];
    drawFish(ctx, sx, y + h - 52, 52, 0, sp, seen ? {} : { silhouette: true, alpha: 0.45 });
    if (seen) {
      ctx.fillStyle = RARITIES[sp.rarity].color;
      ctx.font = UI_FONT(13, 800);
      ctx.textAlign = "center";
      ctx.fillText(RARITIES[sp.rarity].icon, sx, y + h - 22);
      ctx.textAlign = "left";
    }
  });

  // Shop shelves on the right half.
  const shopX = x + 540;
  ctx.font = UI_FONT(24, 900);
  ctx.fillStyle = INK;
  ctx.fillText("Tackle shop", shopX, y + 40);
  ctx.font = NUM_FONT(19);
  ctx.fillStyle = "#ffe3ae";
  ctx.fillText(`🪙 ${ledger.coins} coins in hand`, shopX, y + 72);
  let sy = y + 104;
  for (const shelf of GEAR_SHELVES) {
    ctx.font = UI_FONT(16, 800);
    ctx.fillStyle = "rgba(255,214,140,0.95)";
    ctx.fillText(shelf.title.toUpperCase(), shopX, sy);
    sy += 12;
    for (const item of shelf.items) {
      sy += 30;
      const owned = ledger.owned[shelf.id].includes(item.id);
      const equipped = ledger.equipped[shelf.id] === item.id;
      const afford = ledger.coins >= item.price;
      if (equipped) {
        roundRectPath(ctx, shopX - 10, sy - 20, 452, 40, 10);
        ctx.fillStyle = "rgba(63,157,78,0.30)";
        ctx.fill();
        ctx.strokeStyle = "rgba(168,224,99,0.8)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.font = UI_FONT(18, 700);
      ctx.fillStyle = equipped || owned ? INK : afford ? INK : "rgba(244,241,228,0.45)";
      ctx.fillText(item.name, shopX, sy);
      ctx.font = NUM_FONT(16);
      ctx.fillStyle = equipped ? "#a8e063" : owned ? "#9fd4e8" : afford ? "#ffe3ae" : "rgba(255,227,174,0.45)";
      const tag = equipped ? "✓ EQUIPPED" : owned ? "owned — click to equip" : `🪙 ${item.price}`;
      const tw = ctx.measureText(tag).width;
      ctx.fillText(tag, shopX + 442 - tw, sy);
      state.shopRows.push({ shelfId: shelf.id, itemId: item.id, x: shopX - 10, y: sy - 20, w: 452, h: 40 });
    }
    sy += 26;
  }
  ctx.font = UI_FONT(16, 600);
  ctx.fillStyle = "rgba(244,241,228,0.8)";
  ctx.fillText("S sells today's catch · click gear to buy/equip", shopX, sy + 6);
  ctx.fillText("Rods reach farther; bait chooses who bites; reels", shopX, sy + 30);
  ctx.fillText("widen the green. Gear changes the cast.", shopX, sy + 54);
}

export function drawTitleCard(ctx, state) {
  panel(ctx, 290, 96, 700, 470, 22);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = UI_FONT(21, 800);
  ctx.fillStyle = "#ffc857";
  ctx.fillText("EPISODE ONE", 640, 146);
  ctx.font = UI_FONT(47, 900);
  ctx.fillStyle = INK;
  ctx.fillText("The Ferryman's Daughter", 640, 196);
  ctx.font = UI_FONT(22, 600);
  ctx.fillStyle = "rgba(244,241,228,0.88)";
  ctx.fillText("of Larkwater", 640, 234);
  ctx.font = UI_FONT(19, 500);
  const lines = [
    "Sella keeps the ferry lantern on a lake that changes",
    "its fish with every spot, hour and weather. Cast far,",
    "read the bite, and reel only when the fish lets you.",
    "",
    "SPACE — cast power, accuracy, hook, reel (hold)",
    "1 / 2 / 3 — Lantern Dock · Reedwater Bay · Deep Hollow",
    "L — day log & tackle shop      E — end the day",
    "P pause · M sound · H help",
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 292 + i * 30));
  ctx.font = UI_FONT(23, 800);
  ctx.fillStyle = "#a8e063";
  ctx.fillText(state.blink ? "Press SPACE or click CAST to fish" : " ", 640, 292 + lines.length * 30 + 8);
}

export function drawDaySummary(ctx, summary) {
  panel(ctx, 340, 150, 600, 380, 20);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = UI_FONT(36, 900);
  ctx.fillStyle = INK;
  ctx.fillText(`Day ${summary.day} — lanterns out`, 640, 206);
  ctx.font = NUM_FONT(24);
  ctx.fillStyle = "#ffe3ae";
  ctx.fillText(`${summary.fish} fish · ${summary.kg.toFixed(1)} kg · 🪙 ${summary.worth} coins`, 640, 262);
  ctx.font = UI_FONT(20, 600);
  ctx.fillStyle = "rgba(244,241,228,0.9)";
  ctx.fillText(summary.best ? `Best of the day: ${summary.best.name}, ${summary.best.weightKg.toFixed(2)} kg` : "The lake kept its secrets today.", 640, 308);
  ctx.fillText(`Species logged so far: ${summary.seen}/${summary.total}`, 640, 344);
  ctx.fillText(summary.note, 640, 388);
  ctx.font = UI_FONT(21, 800);
  ctx.fillStyle = "#a8e063";
  ctx.fillText("SPACE — dawn of the next day", 640, 452);
}

export function speciesCardLine(speciesId) {
  const sp = speciesById(speciesId);
  const r = RARITIES[sp.rarity];
  return `${r.icon} ${r.label} ${sp.name}`;
}
