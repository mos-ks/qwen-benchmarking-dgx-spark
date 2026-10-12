"use strict";
const R = PK.ramps;
PK.light.x = 1;            // key light: the moon, top-right
PK.light.y = -1;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const lerp = (a, b, f) => a + (b - a) * f;

// ---- palette extensions (cool night materials, warm lamp accent) -----------------------------
const cloudRamp  = ["#141830", "#1f2547", "#333b68", "#4d5787", "#6a76a8"];
const cliffRamp  = ["#101223", "#1e2138", "#33375a", "#4d547a", "#7a82ac"];
const foamCols   = ["#cfe8f2", "#ffffff"];
const winCols    = ["#f2a33a", "#ffd56a"];

// ---- particles declared before fit() -----------------------------------------------------------
let rain = PK.drift({ n: 110, area: [0, 0, 200, 200], vx: [-20, -11], vy: [105, 150], len: [2, 6] });

let view = null, L = null, sky = null, scenery = null, clouds = [], boulders = [], cliff = null;

// ---- layout: everything anchored to view.W / view.H --------------------------------------------
function layout(v) {
  const W = v.W, H = v.H;
  const L = { W, H };
  L.seaBot    = H - Math.max(2, Math.round(H * 0.02));
  L.horizonY  = Math.round(H * (v.portrait ? 0.42 : 0.45));
  L.waterY    = Math.round(H * (v.portrait ? 0.76 : 0.8));
  const s = Math.min(W / 170, H / 200);
  L.moon = { x: Math.round(W * 0.78), y: Math.round(H * (v.portrait ? 0.15 : 0.13)), r: Math.max(4, Math.round(Math.min(W, H) * 0.035)) };

  L.cw         = Math.min(Math.round(W * 0.96), Math.max(46, Math.round(W * 0.5)));
  L.cx         = Math.round(W * 0.52);
  L.cliffX     = L.cx - Math.round(L.cw / 2);
  L.cliffH     = Math.round(Math.max(24, H * 0.42));
  L.cliffBaseY = Math.round(H * 0.93);

  L.towerX = L.cliffX + Math.round(L.cw * 0.57);
  L.tw     = Math.max(9, Math.round(15 * Math.min(1.3, s * 1.15)));
  L.towerH = Math.max(30, Math.round(Math.min(H * 0.36, 60 * s)));
  L.groundY  = L.cliffBaseY - Math.round(L.cliffH * 0.82);
  const minTop = Math.round(H * 0.16) + 9;      // keep finial + railing fully inside the frame
  if (L.groundY - L.towerH < minTop) L.towerH = Math.max(26, L.groundY - minTop);
  L.deckY    = L.groundY - L.towerH;
  L.deckTop  = L.deckY - 2;
  L.railTop  = L.deckTop - 3;
  const hwTop = Math.round(L.tw * 0.3);
  L.lrW      = hwTop * 2 + 3;
  L.lrH      = Math.max(5, Math.round(L.towerH * 0.13));
  L.lrBottom = L.railTop;
  L.lrTop    = L.railTop - L.lrH;
  L.capBottom = L.lrTop;
  L.lantern  = { x: L.towerX, y: L.lrTop - Math.round(L.lrH * 0.45) };

  L.house = { x: L.cliffX + Math.round(L.cw * 0.25), w: 17, h: Math.max(8, Math.round(10 * s)) };
  return L;
}

// ---- static sky layer ---------------------------------------------------------------------------
function buildSky() {
  const m = L.moon;
  return PK.layer(L.W, L.H, () => {
    PK.gradient(0, 0, L.W, L.horizonY + 2, PK.skies.night, 3);
    // soft horizon haze above the sea line
    PK.gradient(0, L.horizonY - 8, L.W, L.horizonY + 2, ["#20264e", "#2e3666"], 3);
    PK.glow(m.x, m.y, m.r * 3.4, "#cdd8f2", 0.4, 5);
    PK.disc(m.x, m.y, m.r, "#e8eef8");
    PK.disc(m.x - Math.round(m.r * 0.3), m.y - Math.round(m.r * 0.3), Math.max(1, m.r - 2), "#f6f8fc");
    const rnd = PK.rng(4);
    for (let k = 0; k < 6 + m.r * 1.5; k++) {   // craters
      const a = rnd() * 6.283, d = rnd() * m.r * 0.75;
      PK.px(m.x + Math.cos(a) * d, m.y + Math.sin(a) * d, rnd() < 0.5 ? "#a8b4d2" : "#8e9cc0");
    }
    for (let k = 0; k < m.r * 2; k++) {          // shaded crescent, away from the beam
      const a = 2.4 + rnd() * 1.6;
      PK.px(m.x + Math.cos(a) * m.r, m.y + Math.sin(a) * m.r, "#b6c2dc");
    }
  });
}

// ---- drifting cloud sprite: shaded flat-bottom pads --------------------------------------------
function makeCloud(w, seed) {
  const h = Math.max(6, Math.round(w * 0.4));
  const r = Math.max(2, Math.round(w * 0.22));
  return PK.layer(w, h, () => {
    PK.pad(Math.round(w * 0.32), h - 2, Math.round(w * 0.26), Math.round(h * 0.42), cloudRamp, { seed: seed + 1, r });
    PK.pad(Math.round(w * 0.72), h - 2, Math.round(w * 0.3), Math.round(h * 0.5), cloudRamp, { seed: seed + 2, r });
    PK.pad(Math.round(w * 0.52), h - 2, Math.round(w * 0.22), Math.round(h * 0.6), cloudRamp, { seed: seed + 3, r });
    const rnd = PK.rng(seed);                     // dithered speckle so clouds read as pixel art
    for (let k = 0; k < w * 1.5; k++) {
      const sx = Math.round(rnd() * (w - 1)), sy = Math.round(2 + rnd() * (h - 4));
      if (PK.bayer(sx, sy) < 0.5) PK.px(sx, sy, rnd() < 0.55 ? cloudRamp[1] : cloudRamp[4]);
    }
  });
}

// ---- static scenery layer: cliff, boulders, house, lighthouse ----------------------------------
function drawCliff() {
  const p0 = 0.34, p1 = 0.8;
  const profile = (u) => {
    if (u < p0) return 0.32 + 0.68 * Math.pow(u / p0, 0.9);
    if (u < p1) return 1;
    return Math.max(0.12, 1 - Math.pow((u - p1) / (1 - p1), 1.2) * 0.95);
  };
  cliff = PK.rock(L.cliffX, L.cliffBaseY, L.cw, L.cliffH, cliffRamp,
    { profile, seed: 21, rough: Math.max(2, Math.round(L.cliffH * 0.07)) });
}

function drawHouse() {
  const { x, w, h } = L.house;
  const y = cliff.top(x + Math.round(w / 2));
  const yb = y + 2;                       // sink 2px into the rock
  PK.rect(x, yb - h, w, h, R.stone[3]);
  for (let i = 0; i < h; i++) {           // moonlit right flank, shaded left
    PK.px(x + w - 1, yb - h + i, R.whitePaint[3]);
    PK.px(x + w - 2, yb - h + i, R.stone[4]);
    PK.px(x, yb - h + i, R.stone[0]);
    PK.px(x + 1, yb - h + i, R.stone[1]);
  }
  PK.rect(x - 1, yb, w + 2, 1, cliffRamp[0]);   // contact shadow on the rock
  // slate gabled roof, lit along the moon-facing slope
  PK.poly([[x - 2, yb - h], [x + w / 2, yb - h - 4], [x + w + 2, yb - h]], R.glaze[1]);
  PK.line(x + w / 2, yb - h - 4, x + w + 2, yb - h, R.glaze[3]);
  PK.line(x - 2, yb - h, x + w / 2, yb - h - 4, R.glaze[0]);
  PK.line(x - 1, yb - h, x + w + 1, yb - h, R.glaze[2]);
  PK.rect(x + w - 5, yb - h - 5, 2, 4, R.glaze[1]);   // chimney
  PK.px(x + w - 5, yb - h - 5, R.glaze[3]);
  PK.px(x + w - 4, yb - h - 5, R.glaze[2]);
  // two lit windows with mullions
  for (const wx of [x + 2, x + w - 5]) {
    PK.rect(wx, yb - h + 2, 3, 3, R.nightStone[0]);
    PK.rect(wx + 1, yb - h + 3, 1, 1, winCols[1]);
    PK.px(wx, yb - h + 3, winCols[0]);
  }
  PK.rect(x + Math.round(w / 2) - 1, yb - 4, 3, 4, R.clay[2]);              // door
  PK.px(x + Math.round(w / 2) - 1, yb - 4, R.clay[1]);
  PK.px(x + Math.round(w / 2) - 1, yb - 2, R.clay[1]);
  PK.px(x + Math.round(w / 2) + 2, yb - 4, winCols[0]);                     // door lamp
  L.chim = { x: x + w - 4, y: yb - h - 6 };                                 // smoke origin
}

function drawLighthouse() {
  const { towerX: tx, tw, towerH: th } = L;
  const groundY = L.groundY;
  for (let i = 0; i < th; i++) {                      // tapered striped shaft
    const f = i / (th - 1);
    const hw = Math.round(lerp(tw / 2, tw * 0.3, f));
    const y = groundY - 1 - i;
    const ramp = Math.floor(i / 4) % 2 === 0 ? R.whitePaint : R.brickRed;
    for (let x = -hw; x <= hw; x++) {
      let c = ramp[2];
      if (x === hw) c = ramp[4];            // moonlit rim (key light from the right)
      else if (x === hw - 1) c = ramp[3];
      else if (x === -hw) c = ramp[0];      // shadow-side outline
      else if (x <= -hw + 1) c = ramp[1];
      PK.px(tx + x, y, c);
    }
  }
  // plinth, door and tower windows (warm panes flickered in the loop)
  const hwB = Math.round(tw / 2);
  PK.rect(tx - hwB - 2, groundY - 3, hwB * 2 + 5, 3, R.nightStone[1]);
  PK.rect(tx - hwB - 2, groundY - 3, hwB * 2 + 5, 1, R.nightStone[3]);
  PK.rect(tx - 1, groundY - 5, 3, 5, R.nightStone[0]);               // door
  PK.px(tx, groundY - 4, R.nightStone[2]);
  L.towerWins = [groundY - Math.round(th * 0.34), groundY - Math.round(th * 0.62)];
  for (const wy of L.towerWins) PK.rect(tx - 1, wy - 1, 3, 3, R.nightStone[0]);

  // gallery deck on corbels, then railing
  const hwT = Math.round(tw * 0.3), deckW = (hwT + 3) * 2 + 1;
  PK.rect(tx - hwT - 3, L.deckY - 2, deckW, 2, R.nightStone[1]);
  PK.rect(tx - hwT - 3, L.deckY - 2, deckW, 1, R.nightStone[3]);
  for (let x = -hwT - 2; x <= hwT + 2; x += 2) PK.px(tx + x, L.deckY - 1, R.nightStone[0]);
  for (let x = -(hwT + 2); x <= hwT + 2; x++) PK.px(tx + x, L.railTop, R.nightStone[2]);
  for (let x = -(hwT + 2); x <= hwT + 2; x += 2) for (let r = L.railTop + 1; r < L.deckTop; r++) PK.px(tx + x, r, R.nightStone[1]);

  // lantern room: warm glass, dark mullions, frame
  const lw = L.lrW, lh = L.lrH, x0 = tx - Math.round(lw / 2);
  PK.rect(x0, L.lrTop, lw, lh, R.warmLight[2]);
  for (let x = 1; x < lw - 1; x += 3) PK.rect(x0 + x, L.lrTop + 1, 1, lh - 2, R.nightStone[0]);
  PK.rect(x0 + 1, L.lrTop + 1, lw - 2, 1, R.warmLight[3]);
  PK.rect(x0, L.lrTop, lw, 1, R.nightStone[2]);
  PK.rect(x0, L.lrTop + lh - 1, lw, 1, R.nightStone[2]);
  PK.px(x0, L.lrTop, R.nightStone[0]);
  PK.px(x0 + lw - 1, L.lrTop, R.nightStone[3]);
  // domed cap + finial
  const capW = [lw + 1, lw - 1, Math.max(3, lw - 5)];
  for (let r = 0; r < 3; r++) PK.rect(tx - Math.round(capW[r] / 2), L.capBottom - 1 - r, capW[r], 1, r === 0 ? R.nightStone[2] : R.nightStone[1]);
  PK.rect(tx - 1, L.capBottom - 4, 2, 1, R.nightStone[3]);            // lit cap edge
  PK.line(tx, L.capBottom - 3 - 2, tx, L.capBottom - 6, R.nightStone[3]); // finial
  PK.px(tx, L.capBottom - 7, R.nightStone[4]);
}

function buildScenery() {
  return PK.layer(L.W, L.H, () => {
    // distant low headland, less contrast, behind the main cliff
    PK.rock(-4, L.waterY - 1, Math.round(L.W * 0.16), Math.round(L.H * 0.06),
      ["#0a1024", "#111a36", "#182348", "#1f2c58", "#27366a"], { profile: "mound", seed: 77, rough: 2 });
    drawCliff();
    drawHouse();
    drawLighthouse();
    boulders = [
      PK.rock(L.cliffX - 12, L.waterY + 1, 11, 9, cliffRamp, { profile: "mound", seed: 31 }),
      PK.rock(L.cliffX + L.cw + 2, L.waterY + 2, 10, 7, cliffRamp, { profile: "mound", seed: 52 }),
      PK.rock(L.W - 10, L.waterY + 1, 12, 8, cliffRamp, { profile: "mound", seed: 63 }),
      PK.rock(-6, L.H + 2, Math.round(L.W * 0.22), Math.round(L.H * 0.15), cliffRamp, { profile: "mound", seed: 8 }),
      PK.rock(Math.round(L.W * 0.8), L.H + 2, Math.round(L.W * 0.28), Math.round(L.H * 0.12), cliffRamp, { profile: "mound", seed: 9 }),
    ];
  });
}

// ---- frame loop ---------------------------------------------------------------------------------
PK.fit(document.getElementById("c"), 160, (v) => {
  view = v;
  L = layout(v);
  rain.setArea([0, 0, L.W, L.H]);
  clouds = [
    { img: makeCloud(Math.max(20, Math.round(L.W * 0.24)), 101), x: L.W * 0.10, y: Math.round(L.H * 0.06), s: 3.2 },
    { img: makeCloud(Math.max(15, Math.round(L.W * 0.17)), 202), x: L.W * 0.55, y: Math.round(L.H * 0.16), s: 2.4 },
    { img: makeCloud(Math.max(12, Math.round(L.W * 0.13)), 303), x: L.W * 0.78, y: Math.round(L.H * 0.25), s: 4.0 },
  ];
  sky = buildSky();
  scenery = buildScenery();
});

PK.loop((t, dt) => {
  const W = view.W;
  PK.blit(sky);
  PK.stars(0, 0, W, L.horizonY - 4, Math.round((W * L.horizonY) / 260), t);

  for (const c of clouds) {
    const span = W + c.img.width;
    const x = (((c.x - t * c.s) % span) + span) % span - c.img.width;
    PK.blit(c.img, x, c.y);
  }

  PK.sea(0, L.horizonY, W, L.seaBot, t, R.nightWater, 5);
  const rnd = PK.rng(19);                        // moon glints on the water
  for (let x = L.moon.x - 3; x <= L.moon.x + 3; x++)
    for (let y = L.horizonY + 1; y < L.waterY; y++)
      if (bayerOk(x, y, t) && (x < L.cliffX || x > L.cliffX + L.cw))
        PK.px(x, y, rnd() < 0.5 ? R.nightWater[4] : R.nightWater[3]);

  const ang = reduced ? -Math.PI / 2 : -Math.PI / 2 + Math.sin(t * (2 * Math.PI / 14)) * Math.PI * 0.46;
  const len = Math.max(W, L.H);
  PK.beam(L.lantern.x, L.lantern.y, ang, len * 1.25, 0.1, ["#4d4864", "#7d6f5e", "#a89470"], 0.16);
  PK.beam(L.lantern.x, L.lantern.y, ang, len, 0.065, ["#5d5372", "#b9a077", "#f2dfae"], 0.26);
  PK.beam(L.lantern.x, L.lantern.y, ang, len * 0.55, 0.03, ["#a08a63", "#e2c284", "#fff0b8"], 0.34);

  PK.blit(scenery);

  const pulse = reduced ? 0.6 : 0.55 + 0.1 * Math.sin(t * 3) + 0.05 * Math.sin(t * 7.3);
  PK.glow(L.lantern.x, L.lantern.y, Math.max(7, Math.round(L.towerH * 0.2)), "#f2c36a", pulse, 4);
  PK.px(L.lantern.x, L.lantern.y, "#fff6d8");
  const fl = Math.sin(t * 9) > -0.7;
  for (const wy of L.towerWins) PK.rect(L.towerX - 1, wy - 1, 3, 3, fl ? winCols[1] : winCols[0]);

  PK.rockFoam(cliff, L.waterY, t, foamCols, 17);
  for (const b of boulders) PK.rockFoam(b, L.waterY, t, foamCols, 23);

  if (L.chim) {                                       // chimney smoke drifting in the wind
    for (let i = 0; i < 6; i++) {
      const prog = (t * 0.3 + i / 6) % 1;
      const sy = L.chim.y - Math.round(prog * 11);
      const sx = L.chim.x + Math.round(Math.sin(prog * 5 + i) * 2 - prog * 3);
      PK.px(sx, sy, prog < 0.45 ? "#3a4366" : prog < 0.8 ? "#28304e" : "#1c2238");
    }
  }

  rain.step(dt);
  rain.streaks(["#4a5c94", "#a8bce8"]);
});

function bayerOk(x, y, t) {
  return PK.bayer(x + Math.floor(t * 1.5), y) < 0.45;
}
