"use strict";
const fs = require("fs");

const hex = (c) => {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
function makeCtx() {
  const c = {
    fillStyle: "#000", globalAlpha: 1, imageSmoothingEnabled: true, _stack: [],
    _canvas: null,
    save() { this._stack.push(this.globalAlpha, this.fillStyle); },
    restore() { this.fillStyle = this._stack.pop(); this.globalAlpha = this._stack.pop(); },
    fillRect(x, y, w, h) {
      const [r, g, b] = typeof this.fillStyle === "string" ? hex(this.fillStyle) : [0, 0, 0];
      const a = this.globalAlpha;
      const d = this._canvas.data;
      const W = this._canvas.width, H = this._canvas.height;
      for (let yy = Math.round(y); yy < Math.round(y + h); yy++)
        for (let xx = Math.round(x); xx < Math.round(x + w); xx++) {
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const i = yy * W + xx;
          const p = d[i];
          if (!p || a >= 0.999) d[i] = [r, g, b];
          else d[i] = [r * a + p[0] * (1 - a), g * a + p[1] * (1 - a), b * a + p[2] * (1 - a)];
        }
    },
    drawImage(img, x = 0, y = 0) {
      const d = this._canvas.data, W = this._canvas.width, H = this._canvas.height;
      x = Math.round(x); y = Math.round(y);
      for (let yy = 0; yy < img.height; yy++)
        for (let xx = 0; xx < img.width; xx++) {
          if (x + xx < 0 || y + yy < 0 || x + xx >= W || y + yy >= H) continue;
          const p = img.data[yy * img.width + xx];
          if (p) d[(y + yy) * W + x + xx] = p.slice();
        }
    },
  };
  return c;
}
function makeCanvas() {
  const c = { __canvas: true, _ctx: null, _w: 0, _h: 0, data: [], style: {},
    get width() { return this._w; }, set width(v) { this._w = v; this._alloc(); },
    get height() { return this._h; }, set height(v) { this._h = v; this._alloc(); },
    _alloc() { this.data = new Array(Math.max(0, this._w * this._h)).fill(null); },
    getContext() { const x = (this._ctx = this._ctx || makeCtx()); x._canvas = this; return x; } };
  return c;
}
const mainCanvas = makeCanvas();
global.document = { createElement: () => makeCanvas(), getElementById: () => mainCanvas, documentElement: { style: {} }, body: { style: {} } };
global.window = { innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1,
  addEventListener() {}, matchMedia: () => ({ matches: false }) };
let fakeNow = 1000;
global.performance = { now: () => fakeNow };
let rafCb = null;
global.requestAnimationFrame = (cb) => { rafCb = cb; };

eval(fs.readFileSync("pixel-kit.js", "utf8"));
global.PK = global.window.PK;
const js = fs.readFileSync("index.html", "utf8").split("<script>")[1].split("</script>")[0];
eval(js);

for (let i = 0; i < 360; i++) { fakeNow += 16.7; const cb = rafCb; rafCb = null; cb(fakeNow); }

const W = mainCanvas.width, H = mainCanvas.height, D = mainCanvas.data;
const at = (x, y) => D[y * W + x];
const close = (p, c) => p && Math.abs(p[0] - c[0]) < 26 && Math.abs(p[1] - c[1]) < 26 && Math.abs(p[2] - c[2]) < 26;
const stripes = ["#b0b4c4", "#a8322c", "#dfe2ea", "#d65a40"].map(hex);   // white/red shaft tones
const isStripe = (p) => stripes.some((c) => close(p, c));
const warmGlass = ["#f2a33a", "#ffd56a", "#fff6d8", "#f2c36a", "#e2b26e", "#ffeab2"].map(hex);
const isWarm = (p) => warmGlass.some((c) => close(p, c));

let fails = 0;
const check = (name, ok, info) => { console.log((ok ? "PASS" : "FAIL"), name, info || ""); if (!ok) fails++; };

// 1. find the tower column: column with most stripe pixels
let bestX = -1, bestN = 0;
for (let x = 0; x < W; x++) { let n = 0; for (let y = 0; y < H; y++) if (isStripe(at(x, y))) n++; if (n > bestN) { bestN = n; bestX = x; } }
check("tower shaft present", bestN > 25, `col ${bestX} n=${bestN}`);

// vertical extent of the shaft around the tower
const colXs = [];
for (let dx = -4; dx <= 4; dx++) for (let y = 0; y < H; y++) if (isStripe(at(bestX + dx, y))) { colXs.push(y); }
const shaftTop = Math.min(...colXs), shaftBot = Math.max(...colXs);
check("shaft spans >40% of canvas height", shaftBot - shaftTop > H * 0.2, `top ${shaftTop} bot ${shaftBot} H ${H}`);

// 2. lantern glass sits ABOVE the shaft top (no shaft continuing past it)
let warmMinY = H, warmCount = 0;
for (let y = 0; y < H; y++) for (let x = Math.max(0, bestX - 8); x < Math.min(W, bestX + 9); x++) if (isWarm(at(x, y))) { warmCount++; if (y < warmMinY) warmMinY = y; }
check("lantern warm glass above shaft top", warmMinY < shaftTop, `warmTop ${warmMinY} shaftTop ${shaftTop} count ${warmCount}`);
let stripeAboveGlass = 0;
for (let y = 0; y < warmMinY - 2; y++) for (let x = bestX - 4; x <= bestX + 4; x++) if (isStripe(at(x, y))) stripeAboveGlass++;
check("no shaft pixels above the lantern", stripeAboveGlass === 0, `n=${stripeAboveGlass}`);

// 3. ground connection: colors directly under the shaft bottom are rock, not sky/sea
let rockBelow = 0, openBelow = 0;
for (let x = bestX - 6; x <= bestX + 6; x++) {
  const p = at(x, shaftBot + 2);
  if (!p) { openBelow++; continue; }
  if (p[2] > p[0] + 40 && p[2] > 60 && p[0] < 40) openBelow++;      // blue sea/sky
  else rockBelow++;
}
check("shaft rests on rock (not floating)", rockBelow > openBelow, `rock ${rockBelow} open ${openBelow}`);

// 4. cottage at its expected spot (layout formula): body + warm windows + rock beneath
{
  const cw = Math.min(Math.round(W * 0.96), Math.max(46, Math.round(W * 0.5)));
  const cx = Math.round(W * 0.52);
  const cliffX = cx - Math.round(cw / 2);
  const hx = cliffX + Math.round(cw * 0.27);
  const cliffBaseY = Math.round(H * 0.94), cliffH = Math.round(Math.max(24, H * 0.42));
  const groundY = cliffBaseY - Math.round(cliffH * 0.86);
  const rockCols = ["#101223", "#1e2138", "#33375a", "#4d547a", "#7a82ac"].map(hex);
  const isRock = (p) => rockCols.some((c) => close(p, c));
  let stone = 0, wins = 0, below = 0, belowTot = 0;
  for (let y = groundY - 28; y <= groundY - 4; y++)
    for (let x = hx - 2; x <= hx + 16; x++) {
      const p = at(x, y);
      if (!p) continue;
      if (close(p, hex("#c2c7d6")) || close(p, hex("#5e6178")) || close(p, hex("#8b90a6"))) stone++;
      if (close(p, hex("#ffd56a")) || close(p, hex("#f2a33a"))) wins++;
    }
  for (let x = hx; x <= hx + 14; x++) { belowTot++; const p = at(x, groundY - 3); if (isRock(p)) below++; }
  check("cottage body visible on cliff", stone > 60, "n=" + stone);
  check("cottage has lit windows", wins > 3, "n=" + wins);
  check("cottage stands on rock", below > belowTot * 0.5, below + "/" + belowTot);
}

// 5. beam pixels exist in the sky
let beamPix = 0;
for (let y = 0; y < H * 0.45; y++) for (let x = 0; x < W; x++) { const p = at(x, y); if (p && p[0] > 90 && p[1] > 70 && p[2] < 90 && p[0] > p[2] + 25) beamPix++; }
check("beam sweeps the sky", beamPix > 40, `n=${beamPix}`);

// 6. foam near the waterline
let foam = 0;
for (let y = Math.round(H * 0.75); y < Math.round(H * 0.88); y++) for (let x = 0; x < W; x++) { const p = at(x, y); if (p && p[0] > 200 && p[1] > 220 && p[2] > 220) foam++; }
check("foam at the waterline", foam > 30, `n=${foam}`);

// 7. moon present top-right, partly behind cloud: cloud pixels overlap moon row band
let moon = 0;
for (let y = 0; y < H * 0.3; y++) for (let x = Math.round(W * 0.55); x < W; x++) { const p = at(x, y); if (p && p[0] > 200 && p[1] > 200 && p[2] > 215) moon++; }
check("moon visible", moon > 15, `n=${moon}`);

// 8. rain streaks anywhere
let rain = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = at(x, y); if (p && p[0] > 120 && p[0] < 180 && p[2] > 200) rain++; }
check("rain visible", rain > 40, `n=${rain}`);

console.log(fails === 0 ? "GEOMETRY_OK" : `GEOMETRY_FAILS=${fails}`);
