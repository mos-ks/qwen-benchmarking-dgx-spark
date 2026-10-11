"use strict";
var fs = require("fs");
var path = require("path");
var root = path.join(__dirname, "..");
var failures = [];

function check(name, fn) {
  try {
    fn();
    console.log("ok   " + name);
  } catch (e) {
    failures.push(name + ": " + e.message);
    console.log("FAIL " + name + ": " + e.message);
  }
}

check("index.html exists", function () {
  var s = fs.statSync(path.join(root, "index.html"));
  if (!s.isFile()) throw new Error("not a file");
});

check("pixel-kit.js exists", function () {
  var s = fs.statSync(path.join(root, "pixel-kit.js"));
  if (!s.isFile()) throw new Error("not a file");
});

var html = fs.readFileSync(path.join(root, "index.html"), "utf8");

check("no external resources (http/https/protocol-relative)", function () {
  var m = html.match(/(?:src|href)\s*=\s*["'](https?:|\/\/)/i);
  if (m) throw new Error("external reference: " + m[0]);
});

check("has canvas element and local script tags", function () {
  if (!/id="c"/.test(html)) throw new Error('missing canvas id="c"');
  if (!/src="pixel-kit\.js"/.test(html)) throw new Error("pixel-kit.js not referenced");
});

var scripts = [];
var re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
var m;
while ((m = re.exec(html))) scripts.push(m[1]);

check("inline JS compiles", function () {
  if (!scripts.length) throw new Error("no inline script found");
  scripts.forEach(function (src, i) {
    try {
      new Function(src);
    } catch (e) {
      throw new Error("script " + i + ": " + e.message);
    }
  });
});

check("pixel-kit.js compiles and exposes PK", function () {
  var kit = fs.readFileSync(path.join(root, "pixel-kit.js"), "utf8");
  new Function("window", kit);
  if (!/window\.PK\s*=/.test(kit)) throw new Error("window.PK not assigned");
});

check("scene calls the animated pieces", function () {
  var src = scripts.join("\n");
  ["PK.beam", "PK.sea", "rockFoam", "rain.step", "PK.drift", "PK.loop"].forEach(function (call) {
    if (src.indexOf(call) < 0) throw new Error("missing " + call);
  });
});

if (failures.length) {
  console.log("\n" + failures.length + " check(s) failed");
  process.exit(1);
}
console.log("\nall checks passed");
