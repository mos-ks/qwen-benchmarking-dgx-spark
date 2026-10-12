"use strict";
const fs = require("fs");

function makeCtx(name) {
  const ctx = {
    name, fillStyle: "#000", globalAlpha: 1, imageSmoothingEnabled: true,
    calls: 0, badColor: 0, badArgs: 0, samples: [],
    fillRect(x, y, w, h) {
      this.calls++;
      if (![x, y, w, h].every((v) => typeof v === "number" && Number.isFinite(v))) this.badArgs++;
      if (typeof this.fillStyle === "string") {
        if (!/^#[0-9a-fA-F]{6}$/.test(this.fillStyle)) { this.badColor++; if (this.badColor < 4) console.log("BAD COLOR", this.fillStyle); }
      } else if (!this.fillStyle || this.fillStyle.__canvas !== true) this.badColor++;
      if (this.samples.length < 40000) this.samples.push([x, y, w, h, String(this.fillStyle)]);
    },
    drawImage(img) { this.calls++; if (!img || img.__canvas !== true) { this.badColor++; console.log("BAD drawImage"); } },
    save() {}, restore() {},
  };
  return ctx;
}
function makeCanvas() {
  const c = { __canvas: true, width: 0, height: 0, style: {}, _ctx: null, getContext() { return (this._ctx = this._ctx || makeCtx("c" + Math.random())); } };
  return c;
}
const mainCanvas = makeCanvas();
global.document = { createElement: () => makeCanvas(), getElementById: () => mainCanvas, documentElement: { style: {} }, body: { style: {} } };
global.window = {
  innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1,
  addEventListener() {}, matchMedia: () => ({ matches: false }),
};
let fakeNow = 1000;
global.performance = { now: () => fakeNow };
let rafCb = null;
global.requestAnimationFrame = (cb) => { rafCb = cb; };

eval(fs.readFileSync("pixel-kit.js", "utf8"));
global.PK = global.window.PK;
const html = fs.readFileSync("index.html", "utf8");
const js = html.split("<script>")[1].split("</script>")[0];
eval(js);

// advance ~6 seconds at 60fps
const ctx = mainCanvas._ctx;
let t = 0;
for (let i = 0; i < 360; i++) {
  fakeNow += 16.7;
  const cb = rafCb; rafCb = null;
  cb(fakeNow);
}
console.log("fillRect calls:", ctx.calls, "badArgs:", ctx.badArgs, "badColor:", ctx.badColor);
const colors = new Set(ctx.samples.map((s) => s[4]));
console.log("distinct colors:", colors.size);
const xs = ctx.samples.map((s) => s[0]), ys = ctx.samples.map((s) => s[1]);
console.log("x range", Math.min(...xs), Math.max(...xs), "y range", Math.min(...ys), Math.max(...ys));
const wild = ctx.samples.filter((s) => Math.abs(s[0]) > 2000 || Math.abs(s[1]) > 2000);
console.log("wild count:", wild.length, wild.slice(0, 5));
console.log(ctx.badColor === 0 && ctx.badArgs === 0 ? "SMOKE_OK" : "SMOKE_FAIL");
