(function () {
  "use strict";
  const R = PK.ramps;
  const CLOUD = { dark: "#141a38", body: "#232b52", lit: "#39406e" };
  const MOON = { dim: "#aab6dd", body: "#c9d4f2", bright: "#eef2ff" };
  const FOAM = ["#cfe8f2", "#ffffff"];
  const FG = ["#080810", "#12121e", "#1e2032", "#303348", "#4a4e68"];
  const RED = R.brickRed, WHT = R.whitePaint;
  const DOME = { fin: "#8b90a6", roofD: "#141830", roofM: "#262b4c", roofL: "#3b4270", frame: "#23222e" };

  const S = {};
  let sky, ground, rkCliff, rkS1, rkS2, rkS3;

  const rain = PK.drift({ n: 80, seed: 21, area: [0, 0, 100, 100], vx: [-40, -32], vy: [88, 104], len: [4, 6] });
  const smoke = PK.drift({ n: 14, seed: 77, area: [0, 0, 10, 10], vx: [-5, -2], vy: [-16, -9], len: [1, 1] });
  const clouds = PK.drift({ n: 5, seed: 31, area: [0, 0, 100, 10], vx: [-2.4, -1.2], vy: [0, 0], len: [1, 1] });

  const c2d = document.getElementById("c").getContext("2d");
  function ctxLighter(fn) {
    c2d.save();
    c2d.globalCompositeOperation = "lighter";
    fn();
    c2d.restore();
  }

  function cloud(cx, cy, s, seed) {
    const rnd = PK.rng(seed);
    const n = 5 + Math.floor(rnd() * 3);
    const blobs = [];
    for (let i = 0; i < n; i++)
      blobs.push({
        x: cx + Math.round((rnd() * 2 - 1) * s * 3.2),
        y: cy + Math.round((rnd() - 0.5) * s),
        r: Math.max(2, Math.round(s * (0.9 + rnd() * 0.9))),
      });
    for (const b of blobs) PK.disc(b.x, b.y + Math.round(s * 0.55), b.r, CLOUD.dark);
    for (const b of blobs) PK.disc(b.x, b.y, b.r, CLOUD.body);
    for (const b of blobs) PK.disc(b.x - Math.round(s * 0.6), b.y - Math.round(s * 0.7), Math.max(1, b.r - 2), CLOUD.lit);
  }

  function drawTower(cx, baseY, hgt) {
    const wb = 15, wt = 9;
    const bot = Math.round(baseY);
    const topY = bot - hgt;
    PK.rect(cx - 9, bot - 2, 19, 4, R.nightStone[1]);
    PK.rect(cx - 9, bot - 2, 19, 1, R.nightStone[3]);
    PK.px(cx - 9, bot - 1, R.nightStone[0]); PK.px(cx + 9, bot - 1, R.nightStone[0]);
    for (let y = bot - 2; y > topY; y--) {
      const p = (bot - 2 - y) / (hgt - 2);
      const w = wb + Math.round((wt - wb) * p);
      const x0 = cx - (w >> 1);
      const r = Math.floor((bot - 2 - y) / 6) % 2 ? RED : WHT;
      PK.px(x0, y, r[0]);
      PK.px(x0 + 1, y, r[3]);
      PK.rect(x0 + 2, y, Math.max(0, w - 4), 1, r[2]);
      PK.px(x0 + w - 2, y, r[1]);
      PK.px(x0 + w - 1, y, r[0]);
      if ((y * 7 + x0 * 3) % 29 === 0) PK.px(x0 + 2 + ((y * 5) % Math.max(1, w - 4)), y, r[1]);
    }
    // door (warm) and tower windows
    PK.rect(cx - 2, bot - 9, 5, 7, R.warmLight[0]);
    PK.rect(cx - 1, bot - 8, 3, 6, R.warmLight[2]);
    PK.rect(cx - 1, bot - 6, 1, 4, R.warmLight[3]);
    const w1 = Math.round(topY + hgt * 0.42), w2 = Math.round(topY + hgt * 0.66);
    PK.rect(cx - 1, w1, 2, 2, R.warmLight[2]); PK.px(cx - 1, w1, R.warmLight[3]);
    PK.rect(cx - 1, w2, 2, 2, R.warmLight[2]); PK.px(cx - 1, w2, R.warmLight[3]);
    // gallery platform + railing
    const gy = topY;
    PK.rect(cx - 7, gy - 2, 15, 2, R.nightStone[2]);
    PK.rect(cx - 7, gy - 1, 15, 1, R.nightStone[0]);
    PK.rect(cx - 6, gy - 5, 12, 1, R.whitePaint[3]);
    for (let pxp = cx - 6; pxp <= cx + 5; pxp += 2) PK.px(pxp, gy - 4, R.whitePaint[2]);
    PK.px(cx - 6, gy - 4, R.whitePaint[3]);
    PK.rect(cx - 6, gy - 3, 12, 1, R.whitePaint[1]);
    // lantern room: frame, glass, dome, finial
    const ly0 = gy - 12;
    PK.rect(cx - 4, ly0 + 6, 9, 3, DOME.frame);
    PK.rect(cx - 3, ly0 + 7, 7, 1, "#ffd56a");
    PK.rect(cx - 2, ly0 + 7, 5, 1, "#fff2c0");
    PK.rect(cx - 3, ly0 + 8, 7, 1, "#f2a33a");
    PK.rect(cx - 2, ly0 + 8, 5, 1, "#ffd56a");
    PK.px(cx - 3, ly0 + 7, DOME.frame); PK.px(cx + 3, ly0 + 7, DOME.frame);
    PK.px(cx, ly0 + 8, DOME.frame);
    PK.rect(cx - 5, ly0 + 5, 11, 1, R.nightStone[2]);
    PK.rect(cx - 5, ly0 + 3, 11, 2, DOME.roofM);
    PK.rect(cx - 3, ly0 + 1, 7, 2, DOME.roofM);
    PK.rect(cx - 5, ly0 + 4, 11, 1, DOME.roofD);
    PK.rect(cx - 5, ly0 + 3, 5, 1, DOME.roofL);
    PK.rect(cx - 3, ly0 + 1, 3, 1, DOME.roofL);
    PK.px(cx, ly0, DOME.fin); PK.px(cx, ly0 - 1, DOME.fin);
  }

  function drawHouse(bx, by) {
    const rows = [
      "..................CC..........",
      "..................CC..........",
      "............RRRRRR............",
      "........RRRRRRRRRR............",
      ".....RRRRRRRRRRRRRRR.........",
      "..RRRRRRRRRRRRRRRRRRRRRR......",
      "RRRRRRRRRRRRRRRRRRRRRRRRRRRRRR",
      "LLWWWWWWWWWWWWWWWWWWWWWWWWWWWW",
      "LLWWWW++WWWWWWWWWWW++WWWWWWWWW",
      "LLWWWW++WWWWWWWWWWW++WWWWWWWWW",
      "LLWWWWWWWWWWWWDDDWWWWWWWWWWWWW",
      "LLWWWWWWWWWWWWDDDWWWWWWWWWWWWW",
      "LLWWWWWWWWWWWWDDDWWWWWWWWWWWWW",
      "WWWWWWWWWWWWWWWWDDDWWWWWWWWWWW",
      "WWWWWWWWWWWWWWWWDDDWWWWWWWWWWW",
    ];
    const pal = {
      C: "#3a4366",
      R: "#2c3a66",
      W: "#3f4a72",
      L: "#55649a",
      "+": "#ffd56a",
      D: "#5a2e1e",
    };
    const palO = {};
    for (const k in pal) palO[k] = "#070a16";
    PK.rect(bx - 2, by - 2, 34, 4, R.nightStone[1]);
    PK.rect(bx - 2, by - 2, 34, 1, R.nightStone[3]);
    for (let i = 0; i < 34; i += 4) PK.px(bx - 2 + i, by - 1, R.nightStone[0]);
    PK.px(bx + 8, by, R.nightStone[0]); PK.px(bx + 20, by, R.nightStone[0]);
    PK.sprite(rows, palO, bx - 1, by - 15);
    PK.sprite(rows, palO, bx + 1, by - 15);
    PK.sprite(rows, palO, bx, by - 14);
    PK.sprite(rows, palO, bx, by - 16);
    PK.sprite(rows, pal, bx, by - 15);
    for (let i = 12; i < 18; i++) PK.px(bx + i, by - 13, "#4e5f96");
    PK.px(bx + 2, by - 11, "#4e5f96");
    PK.px(bx + 13, by - 11, "#4e5f96");
    PK.px(bx + 8, by - 10, "#4e5f96"); PK.px(bx + 22, by - 10, "#4e5f96");
    PK.px(bx + 15, by - 4, "#f2a33a");
    PK.px(bx + 15, by - 2, "#f2a33a");
    PK.px(bx + 6, by - 7, "#fff2c0");
    PK.px(bx + 19, by - 7, "#fff2c0");
    PK.px(bx + 5, by - 6, "#7a5a44"); PK.px(bx + 8, by - 6, "#6a4c3a");
    PK.px(bx + 18, by - 6, "#7a5a44"); PK.px(bx + 21, by - 6, "#6a4c3a");
    PK.px(bx + 15, by - 6, "#ffd56a"); PK.px(bx + 15, by - 7, "#c4612a");
    PK.rect(bx, by, 30, 1, "#05060d");
    for (let i = 0; i < 4; i++) PK.rect(bx + 32 + i * 3, by - 3, 1, 3, "#3a4066");
    PK.line(bx + 32, by - 3, bx + 41, by - 3, "#4a5580");
  }

  function addRockDetail(rk, ramp, seed, moss) {
    const rnd = PK.rng(seed);
    const n = Math.max(6, Math.round(rk.w / 4));
    for (let c = 0; c < n; c++) {
      const gx = rk.x + 2 + Math.floor(rnd() * (rk.w - 4));
      const t0 = rk.top(gx);
      if (t0 >= rk.baseY - 4) continue;
      const gy = t0 + 2 + Math.floor(rnd() * (rk.baseY - t0 - 4));
      const r = rnd();
      const cols = r < 0.3 ? [ramp[4], ramp[3]] : r < 0.65 ? [ramp[0], ramp[1]] : moss && r < 0.85 ? ["#1c3230", "#2a4a3c"] : [ramp[0]];
      const cl = 2 + Math.floor(rnd() * 4);
      let dx = 0, dy = 0;
      for (let i = 0; i < cl; i++) {
        if (gy + dy >= rk.baseY - 1 || gy + dy <= t0) break;
        PK.px(gx + dx, gy + dy, cols[i % cols.length]);
        if (rnd() < 0.5) dx += rnd() < 0.5 ? -1 : 1; else dy += rnd() < 0.7 ? 1 : -1;
      }
    }
  }

  PK.fit(document.getElementById("c"), 140, (v) => {
    const W = v.W, H = v.H;
    S.W = W; S.H = H;
    S.horizon = Math.round(H * 0.47);
    const cliffX = Math.round(W / 2 - Math.min(W * 0.36, 58));
    const cliffW = Math.round(Math.min(W * 0.72, 116));
    const cliffBase = Math.round(H * 0.87);
    const cliffH = Math.round(H * 0.40);
    const cx = Math.round(W * 0.53);
    S.cx = cx;
    S.lanternX = cx;
    S.moonX = Math.round(W * 0.2);
    S.moonY = Math.round(H * 0.17);

    sky = PK.layer(W, H, () => {
      PK.gradient(0, 0, W, S.horizon, PK.skies.night);
      PK.glow(S.moonX, S.moonY, 15, "#9fb4ff", 0.45);
      PK.disc(S.moonX, S.moonY, 6, MOON.body);
      PK.disc(S.moonX - 2, S.moonY - 2, 3, MOON.bright);
      PK.px(S.moonX + 2, S.moonY + 1, MOON.dim);
      PK.px(S.moonX - 1, S.moonY + 3, MOON.dim);
      PK.px(S.moonX + 3, S.moonY - 2, MOON.dim);
    });

    ground = PK.layer(W, H, () => {
      const FAR = ["#0b0c16", "#181a2a", "#26283c", "#383c52", "#4c5170"];
      PK.rock(cliffX + Math.round(cliffW * 0.45), cliffBase - Math.round(cliffH * 0.15), Math.round(cliffW * 0.55), Math.round(cliffH * 0.6), FAR, { profile: "cliff", seed: 13 });
      rkCliff = PK.rock(cliffX, cliffBase, cliffW, cliffH, R.nightStone, { profile: "cliff", seed: 7, cracks: Math.round(cliffW / 14), ledges: Math.round(cliffH / 10) });
      addRockDetail(rkCliff, R.nightStone, 5, true);
      const towerBaseY = rkCliff.top(cx) + 3;
      const hgt = Math.max(34, Math.min(Math.round(H * 0.33), towerBaseY - Math.round(H * 0.10) - 14));
      S.topY = towerBaseY - hgt;
      S.lanternY = S.topY - 5;
      drawTower(cx, towerBaseY, hgt);

      const bx = cx - 45;
      const houseBase = rkCliff.top(bx + 15) + 4;
      drawHouse(bx, houseBase);
      S.smokeX = bx + 19; S.smokeY = houseBase - 15;

      rkS1 = PK.rock(Math.round(W * 0.12), Math.round(H * 0.97), Math.min(26, Math.round(W * 0.2)), Math.round(H * 0.10), FG, { profile: "mound", seed: 23 });
      rkS2 = PK.rock(Math.round(W * 0.86), Math.round(H * 0.99), Math.min(24, Math.round(W * 0.2)), Math.round(H * 0.08), FG, { profile: "mound", seed: 41 });
      rkS3 = PK.rock(Math.round(W * 0.68), Math.round(H * 0.88), Math.min(14, Math.round(W * 0.14)), Math.round(H * 0.05), R.nightStone, { profile: "mound", seed: 57 });
      addRockDetail(rkS1, FG, 9, false);
      addRockDetail(rkS2, FG, 11, false);
      addRockDetail(rkS3, R.nightStone, 15, true);
    });

    rain.setArea([-6, -6, W + 6, H + 6]);
    smoke.setArea([S.smokeX - 6, S.smokeY - 32, S.smokeX + 14, S.smokeY + 1]);
    clouds.setArea([-24, 3, W + 24, Math.round(S.horizon * 0.52)]);
  });

  const glintRnd = PK.rng(99);
  let glintFrame = 0, glints = [];

  PK.loop((t, dt) => {
    PK.blit(sky);
    PK.stars(0, 2, S.W, S.horizon - 8, Math.round(S.W / 3), t);

    clouds.step(dt);
    clouds.particles.forEach((p, i) => cloud(p.x, p.y, 2 + Math.round(p.k * 2), 40 + i * 17));

    PK.sea(0, S.horizon, S.W, S.H, t, R.nightWater);
    PK.rect(0, S.horizon, S.W, 1, "#355488");
    PK.rect(0, S.horizon + 1, S.W, 1, "#2a5080");
    for (let k = 0; k < 7; k++) {
      const depth = (k + 0.5) / 7;
      const yy = S.horizon + 3 + depth * (S.H - S.horizon - 6);
      const amp = 0.8 + depth * 2.6;
      for (let x = 0; x < S.W; x++) {
        const s = Math.sin(((x + t * (6 + depth * 14) + k * 37) / (12 + depth * 18)) * 6.283);
        if (s > 0.95 && depth > 0.6) {
          PK.px(x, Math.round(yy - amp * s), "#a8c8e0");
          PK.px(x, Math.round(yy - amp * s) + 1, "#6a9cc8");
        } else if (s > 0.86) PK.px(x, Math.round(yy - amp * s), "#6a9cc8");
        else if (s > 0.72) {
          PK.px(x, Math.round(yy - s), "#2a5080");
          if (depth > 0.5) PK.px(x, Math.round(yy - s) + 1, "#0e1a3a");
        }
      }
    }
    if (glintFrame % 5 === 0) {
      glints = [];
      for (let i = 0; i < 10; i++)
        glints.push({ x: S.moonX + Math.round((glintRnd() * 2 - 1) * 5), y: S.horizon + 2 + Math.floor(glintRnd() * (S.H - S.horizon - 6)) });
    }
    glintFrame++;
    for (const g of glints) PK.px(g.x, g.y, glintRnd() < 0.5 ? "#4a6a96" : "#6a9cc8");

    const ang = t * 0.44;
    const BEAM = ["#8a6a2e", "#e8c060", "#fff6d0"];
    const beamFade = (a) => {
      const s = Math.sin(a);
      return s > 0.06 ? Math.max(0, 1 - (s - 0.06) / 0.4) : 1;
    };
    ctxLighter(() => {
      PK.beam(S.lanternX, S.lanternY, ang, Math.max(S.W, S.H) * 0.95, 0.10, BEAM, 0.3 * beamFade(ang));
      PK.beam(S.lanternX, S.lanternY, ang + Math.PI, Math.max(S.W, S.H) * 0.95, 0.10, BEAM, 0.3 * beamFade(ang + Math.PI));
    });

    PK.blit(ground);

    PK.rockFoam(rkCliff, rkCliff.baseY - 1, t, FOAM, 17);
    PK.rockFoam(rkS1, rkS1.baseY - 1, t, FOAM, 23);
    PK.rockFoam(rkS2, rkS2.baseY - 1, t, FOAM, 41);
    PK.rockFoam(rkS3, rkS3.baseY - 1, t, FOAM, 57);
    const splash = (sx, ph) => {
      const surge = Math.sin(t * 1.7 + ph) * 0.5 + 0.5;
      if (surge < 0.5) return;
      const hgt = 3 + Math.round(surge * 6);
      for (let k = 0; k < hgt; k++) PK.px(sx, rkCliff.baseY - 1 - k, k > hgt - 3 ? "#ffffff" : "#cfe8f2");
      if (surge > 0.75) {
        PK.px(sx + 1, rkCliff.baseY - 2 - hgt, "#ffffff");
        PK.px(sx - 1, rkCliff.baseY - 1 - hgt, "#cfe8f2");
        PK.px(sx + 2, rkCliff.baseY - 4 - hgt, "#cfe8f2");
      }
    };
    splash(rkCliff.x + 2, 0);
    splash(rkCliff.x + rkCliff.w - 2, 2.8);

    smoke.step(dt);
    smoke.dots(["#2a3254", "#3c466e"]);

    const flick = 0.85 + 0.15 * Math.sin(t * 9.7) * Math.sin(t * 3.3);
    PK.glow(S.lanternX, S.lanternY, 10, "#f2a33a", 0.4 * flick);
    PK.glow(S.lanternX, S.lanternY, 4, "#fff2c0", 0.75 * flick);

    rain.step(dt);
    rain.streaks(["#4a5e96", "#b9cbf0"]);
  });
})();
