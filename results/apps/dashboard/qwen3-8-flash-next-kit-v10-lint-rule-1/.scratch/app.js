
/* ================= Sample data ================= */
const MONTHS = [
  { id:"2026-04", short:"Apr", full:"April 2026" },
  { id:"2026-05", short:"May", full:"May 2026" },
  { id:"2026-06", short:"Jun", full:"June 2026" },
  { id:"2026-07", short:"Jul", full:"July 2026" },
  { id:"2026-08", short:"Aug", full:"August 2026" },
  { id:"2026-09", short:"Sep", full:"September 2026" },
];
const OPENING_BALANCE = 6420.35; // end of March 2026

const CATEGORIES = [
  { key:"income",        label:"Income",        icon:"wallet", color:"var(--cat-5)" },
  { key:"housing",       label:"Housing",       icon:"house",  color:"var(--cat-1)" },
  { key:"groceries",     label:"Groceries",     icon:"cart",   color:"var(--cat-2)" },
  { key:"dining",        label:"Dining out",    icon:"utensils", color:"var(--cat-3)" },
  { key:"transport",     label:"Transport",     icon:"tram",   color:"var(--cat-4)" },
  { key:"utilities",     label:"Utilities",     icon:"bolt",   color:"var(--cat-5)" },
  { key:"entertainment", label:"Entertainment", icon:"film",   color:"var(--cat-7)" },
  { key:"shopping",      label:"Shopping",      icon:"bag",    color:"var(--cat-6)" },
];
const CAT = Object.fromEntries(CATEGORIES.map(c => [c.key, c]));
const BUDGETS = { housing:1900, groceries:520, dining:220, transport:150, utilities:200, entertainment:150, shopping:250 };

const TX = [
  /* April 2026 */
  { date:"2026-04-01", desc:"Acme Studio — payroll", cat:"income", amount:5200 },
  { date:"2026-04-01", desc:"Rent — April", cat:"housing", amount:-1850 },
  { date:"2026-04-04", desc:"Greenline Market", cat:"groceries", amount:-96.40 },
  { date:"2026-04-05", desc:"City Power & Light", cat:"utilities", amount:-72.50 },
  { date:"2026-04-08", desc:"Metro Transit pass", cat:"transport", amount:-75 },
  { date:"2026-04-09", desc:"Ferry & Oak Bistro", cat:"dining", amount:-42.80 },
  { date:"2026-04-11", desc:"Streamly+", cat:"entertainment", amount:-15.99 },
  { date:"2026-04-12", desc:"Harvest Co-op", cat:"groceries", amount:-68.15 },
  { date:"2026-04-15", desc:"Fill-N-Go", cat:"transport", amount:-41.20 },
  { date:"2026-04-17", desc:"Bloom Home Goods", cat:"shopping", amount:-52.30 },
  { date:"2026-04-19", desc:"Nook Coffee", cat:"dining", amount:-6.75 },
  { date:"2026-04-22", desc:"Greenline Market", cat:"groceries", amount:-110.75 },
  { date:"2026-04-25", desc:"Flicks cinema night", cat:"entertainment", amount:-24 },
  { date:"2026-04-26", desc:"Corner Pizza", cat:"dining", amount:-28.40 },
  { date:"2026-04-29", desc:"Fresh Fields", cat:"groceries", amount:-74.90 },
  { date:"2026-04-30", desc:"Fiberlink Internet", cat:"utilities", amount:-59.99 },

  /* May 2026 */
  { date:"2026-05-01", desc:"Acme Studio — payroll", cat:"income", amount:5200 },
  { date:"2026-05-01", desc:"Rent — May", cat:"housing", amount:-1850 },
  { date:"2026-05-03", desc:"Greenline Market", cat:"groceries", amount:-88.60 },
  { date:"2026-05-05", desc:"City Power & Light", cat:"utilities", amount:-78.10 },
  { date:"2026-05-07", desc:"Metro Transit pass", cat:"transport", amount:-75 },
  { date:"2026-05-10", desc:"Saffron House", cat:"dining", amount:-54.20 },
  { date:"2026-05-11", desc:"Vinylcrate records", cat:"shopping", amount:-38 },
  { date:"2026-05-12", desc:"Harvest Co-op", cat:"groceries", amount:-79.30 },
  { date:"2026-05-14", desc:"Fill-N-Go", cat:"transport", amount:-44.80 },
  { date:"2026-05-16", desc:"Kicks Sneaker Care", cat:"shopping", amount:-64.50 },
  { date:"2026-05-18", desc:"Riverside Arcade", cat:"entertainment", amount:-32 },
  { date:"2026-05-19", desc:"Nook Coffee", cat:"dining", amount:-8.50 },
  { date:"2026-05-21", desc:"Greenline Market", cat:"groceries", amount:-101.45 },
  { date:"2026-05-24", desc:"Sunday roast at The Elm", cat:"dining", amount:-36.90 },
  { date:"2026-05-26", desc:"Streamly+", cat:"entertainment", amount:-15.99 },
  { date:"2026-05-28", desc:"Fresh Fields", cat:"groceries", amount:-92.80 },
  { date:"2026-05-29", desc:"Bookworm", cat:"shopping", amount:-42.99 },
  { date:"2026-05-30", desc:"Fiberlink Internet", cat:"utilities", amount:-59.99 },

  /* June 2026 */
  { date:"2026-06-01", desc:"Acme Studio — payroll", cat:"income", amount:5200 },
  { date:"2026-06-03", desc:"Freelance — brand project", cat:"income", amount:850 },
  { date:"2026-06-01", desc:"Rent — June", cat:"housing", amount:-1850 },
  { date:"2026-06-04", desc:"Greenline Market", cat:"groceries", amount:-99.75 },
  { date:"2026-06-05", desc:"City Power & Light", cat:"utilities", amount:-92.40 },
  { date:"2026-06-07", desc:"Metro Transit pass", cat:"transport", amount:-75 },
  { date:"2026-06-09", desc:"Taco Loco", cat:"dining", amount:-31.60 },
  { date:"2026-06-12", desc:"Harvest Co-op", cat:"groceries", amount:-72.20 },
  { date:"2026-06-13", desc:"CityCycles rental", cat:"transport", amount:-28 },
  { date:"2026-06-15", desc:"Picnic in the Park", cat:"entertainment", amount:-45 },
  { date:"2026-06-18", desc:"Bloom Home Goods", cat:"shopping", amount:-61.80 },
  { date:"2026-06-19", desc:"Greenline Market", cat:"groceries", amount:-88.30 },
  { date:"2026-06-21", desc:"Rooftop Barbecue", cat:"dining", amount:-58.40 },
  { date:"2026-06-23", desc:"Moviehouse", cat:"entertainment", amount:-28 },
  { date:"2026-06-25", desc:"Nook Coffee", cat:"dining", amount:-7.25 },
  { date:"2026-06-27", desc:"Fresh Fields", cat:"groceries", amount:-76.90 },
  { date:"2026-06-28", desc:"Fill-N-Go", cat:"transport", amount:-48.60 },
  { date:"2026-06-30", desc:"Fiberlink Internet", cat:"utilities", amount:-59.99 },

  /* July 2026 */
  { date:"2026-07-01", desc:"Acme Studio — payroll", cat:"income", amount:5200 },
  { date:"2026-07-01", desc:"Rent — July", cat:"housing", amount:-1850 },
  { date:"2026-07-03", desc:"Greenline Market", cat:"groceries", amount:-104.20 },
  { date:"2026-07-05", desc:"City Power & Light", cat:"utilities", amount:-112.60 },
  { date:"2026-07-08", desc:"Metro Transit pass", cat:"transport", amount:-75 },
  { date:"2026-07-10", desc:"Bay Noodle Bar", cat:"dining", amount:-47.10 },
  { date:"2026-07-12", desc:"Harvest Co-op", cat:"groceries", amount:-83.55 },
  { date:"2026-07-14", desc:"Kayak day rental", cat:"entertainment", amount:-55 },
  { date:"2026-07-16", desc:"Fill-N-Go", cat:"transport", amount:-45.90 },
  { date:"2026-07-18", desc:"Summer Market finds", cat:"shopping", amount:-79.50 },
  { date:"2026-07-19", desc:"Nook Coffee", cat:"dining", amount:-9.40 },
  { date:"2026-07-21", desc:"Greenline Market", cat:"groceries", amount:-96.60 },
  { date:"2026-07-23", desc:"Outdoor cinema", cat:"entertainment", amount:-18 },
  { date:"2026-07-25", desc:"Smoke & Ember BBQ", cat:"dining", amount:-63.80 },
  { date:"2026-07-27", desc:"Fresh Fields", cat:"groceries", amount:-93.90 },
  { date:"2026-07-29", desc:"Rideshare home", cat:"transport", amount:-16.40 },
  { date:"2026-07-30", desc:"Fiberlink Internet", cat:"utilities", amount:-59.99 },

  /* August 2026 */
  { date:"2026-08-01", desc:"Acme Studio — payroll", cat:"income", amount:5200 },
  { date:"2026-08-12", desc:"Freelance — landing page", cat:"income", amount:1200 },
  { date:"2026-08-01", desc:"Rent — August", cat:"housing", amount:-1850 },
  { date:"2026-08-04", desc:"Greenline Market", cat:"groceries", amount:-118.30 },
  { date:"2026-08-05", desc:"City Power & Light", cat:"utilities", amount:-142.50 },
  { date:"2026-08-07", desc:"Metro Transit pass", cat:"transport", amount:-75 },
  { date:"2026-08-09", desc:"Taco Loco", cat:"dining", amount:-36.20 },
  { date:"2026-08-11", desc:"Harvest Co-op", cat:"groceries", amount:-91.75 },
  { date:"2026-08-14", desc:"Fill-N-Go", cat:"transport", amount:-52.30 },
  { date:"2026-08-15", desc:"Summer Fest ticket", cat:"entertainment", amount:-85 },
  { date:"2026-08-17", desc:"Kicks Sneaker Care", cat:"shopping", amount:-95 },
  { date:"2026-08-19", desc:"Nook Coffee", cat:"dining", amount:-7.90 },
  { date:"2026-08-21", desc:"Weekend road trip", cat:"shopping", amount:-120 },
  { date:"2026-08-22", desc:"Greenline Market", cat:"groceries", amount:-102.60 },
  { date:"2026-08-24", desc:"Board game café", cat:"entertainment", amount:-24.50 },
  { date:"2026-08-26", desc:"Thai Basil", cat:"dining", amount:-52.75 },
  { date:"2026-08-28", desc:"Fresh Fields", cat:"groceries", amount:-86.40 },
  { date:"2026-08-29", desc:"Rideshare home", cat:"transport", amount:-12.80 },
  { date:"2026-08-30", desc:"Fiberlink Internet", cat:"utilities", amount:-59.99 },

  /* September 2026 */
  { date:"2026-09-01", desc:"Acme Studio — payroll", cat:"income", amount:5200 },
  { date:"2026-09-01", desc:"Rent — September", cat:"housing", amount:-1850 },
  { date:"2026-09-03", desc:"Greenline Market", cat:"groceries", amount:-112.40 },
  { date:"2026-09-05", desc:"City Power & Light", cat:"utilities", amount:-118 },
  { date:"2026-09-07", desc:"Metro Transit pass", cat:"transport", amount:-75 },
  { date:"2026-09-08", desc:"Bay Noodle Bar", cat:"dining", amount:-24.50 },
  { date:"2026-09-10", desc:"Streamly+", cat:"entertainment", amount:-15.99 },
  { date:"2026-09-11", desc:"Harvest Co-op", cat:"groceries", amount:-86.15 },
  { date:"2026-09-12", desc:"Bookworm", cat:"shopping", amount:-34.99 },
  { date:"2026-09-14", desc:"Climb Central", cat:"entertainment", amount:-38 },
  { date:"2026-09-15", desc:"Weekend trip", cat:"shopping", amount:-129 },
  { date:"2026-09-17", desc:"Nook Coffee", cat:"dining", amount:-5.40 },
  { date:"2026-09-18", desc:"Greenline Market", cat:"groceries", amount:-97.30 },
  { date:"2026-09-19", desc:"Rooftop dinner", cat:"dining", amount:-118.40 },
  { date:"2026-09-22", desc:"Date-night dinner", cat:"dining", amount:-58 },
  { date:"2026-09-21", desc:"Fill-N-Go", cat:"transport", amount:-48.20 },
  { date:"2026-09-23", desc:"Kicks Sneaker Care", cat:"shopping", amount:-42.50 },
  { date:"2026-09-25", desc:"Fresh Fields", cat:"groceries", amount:-104.22 },
  { date:"2026-09-26", desc:"Taco Loco", cat:"dining", amount:-38.90 },
  { date:"2026-09-27", desc:"Bouldering day pass", cat:"entertainment", amount:-12.99 },
  { date:"2026-09-28", desc:"Rideshare home", cat:"transport", amount:-18.55 },
  { date:"2026-09-30", desc:"Fiberlink Internet", cat:"utilities", amount:-59.99 },
  { date:"2026-09-30", desc:"Farmers market", cat:"groceries", amount:-68.94 },
];

/* ================= Icons (hand-drawn, 24 grid, 1.75 stroke) ================= */
const ICONS = {
  house:'<path d="M4 11.5 12 5l8 6.5"/><path d="M6 10.2V19h12v-8.8"/><path d="M10.3 19v-4.5h3.4V19"/>',
  cart:'<circle cx="9.5" cy="18.5" r="1.4"/><circle cx="17" cy="18.5" r="1.4"/><path d="M3.5 4.5h2l2.2 10.4h9.8l2-7.9H6.2"/>',
  utensils:'<path d="M7 3v7.5a2.2 2.2 0 0 0 2.2 2.2h0A2.2 2.2 0 0 0 11.4 10.5V3"/><path d="M9.2 3v5.5"/><path d="M16.5 3c-1.6.9-2.4 3.4-2.4 6.2 0 2 .8 3.1 2.4 3.3V21"/>',
  tram:'<rect x="5.5" y="4" width="13" height="13" rx="3"/><path d="M5.5 11h13"/><circle cx="9" cy="14" r=".6"/><circle cx="15" cy="14" r=".6"/><path d="M8 17l-1.5 3"/><path d="M16 17l1.5 3"/><path d="M12 4V2"/>',
  bolt:'<path d="M13 2.5 5.5 13.5H11l-1.5 8L18.5 10H13z"/>',
  film:'<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M8 5v14"/><path d="M16 5v14"/><path d="M3.5 12h17"/>',
  bag:'<path d="M5 8h14l1 12H4L5 8Z"/><path d="M8.8 10.5V7a3.2 3.2 0 0 1 6.4 0v3.5"/>',
  wallet:'<path d="M3.5 8.5A2.5 2.5 0 0 1 6 6h12.5a2.5 2.5 0 0 1 2.5 2.5V17a2.5 2.5 0 0 1-2.5 2.5H6a2.5 2.5 0 0 1-2.5-2.5z"/><path d="M15.5 12.5h4"/><path d="M3.5 9.5h13a2.5 2.5 0 0 1 2.5 2.5"/>',
  up:'<path d="M7 17 17 7"/><path d="M9 7h8v8"/>',
  down:'<path d="M7 7l10 10"/><path d="M17 9v8H9"/>',
  minus:'<path d="M6 12h12"/>',
};
function icon(name, size){
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

/* ================= Formatting ================= */
const money0 = n => (n < 0 ? "-" : "") + new Intl.NumberFormat("en-US", { style:"currency", currency:"USD", maximumFractionDigits:0 }).format(Math.abs(n));
const money2 = n => (n < 0 ? "-" : "") + new Intl.NumberFormat("en-US", { style:"currency", currency:"USD", minimumFractionDigits:2, maximumFractionDigits:2 }).format(Math.abs(n));
const moneyCompact = n => {
  const sign = n < 0 ? "-" : "";
  const a = Math.abs(n);
  return a >= 1000 ? sign + "$" + (a / 1000).toFixed(a % 1000 === 0 ? 0 : 1) + "k" : sign + "$" + Math.round(a);
};
const pct1 = n => n.toFixed(1) + "%";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
function countUp(el, to, fmt, dur = 700){
  if (!isFinite(to) || reduceMotion.matches) return;
  const t0 = performance.now();
  const tick = t => {
    const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(to * e);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
const monthIdx = id => MONTHS.findIndex(m => m.id === id);

/* ================= Aggregates (single source of truth: TX) ================= */
const monthTx = id => TX.filter(t => t.date.startsWith(id)).sort((a, b) => b.date.localeCompare(a.date) || a.desc.localeCompare(b.desc));
const incomeOf = id => TX.filter(t => t.date.startsWith(id) && t.amount > 0).reduce((s, t) => s + t.amount, 0);
const spentOf = id => TX.filter(t => t.date.startsWith(id) && t.amount < 0).reduce((s, t) => s - t.amount, 0);
const catSpendOf = (id, cat) => TX.filter(t => t.date.startsWith(id) && t.cat === cat && t.amount < 0).reduce((s, t) => s - t.amount, 0);
function balanceOf(index){ // balance at end of MONTHS[index]
  let bal = OPENING_BALANCE;
  for (let i = 0; i <= index; i++) bal += incomeOf(MONTHS[i].id) - spentOf(MONTHS[i].id);
  return bal;
}
const savingsRateOf = id => { const inc = incomeOf(id); return inc > 0 ? (inc - spentOf(id)) / inc * 100 : 0; };

/* ================= Nice ticks ================= */
function niceTicks(max, count){
  if (max <= 0) return { ticks:[0, 1], max:1 };
  const raw = max / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) || 10 * mag;
  const top = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v);
  return { ticks, max:top };
}

/* ================= Tooltip ================= */
const tipEl = document.getElementById("tooltip");
let tipPinned = false;
function showTip(html, x, y){
  tipEl.innerHTML = html;
  tipEl.classList.add("show");
  const r = tipEl.getBoundingClientRect();
  let left = x + 14, top = y - r.height - 12;
  if (left + r.width > window.innerWidth - 8) left = x - r.width - 14;
  if (left < 8) left = 8;
  if (top < 8) top = y + 18;
  tipEl.style.left = left + "px";
  tipEl.style.top = top + "px";
}
function hideTip(){ tipEl.classList.remove("show"); tipPinned = false; }
function bindTip(el, makeHTML){
  const at = e => showTip(makeHTML(), e.clientX, e.clientY);
  el.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") at(e); });
  el.addEventListener("pointermove", e => { if (e.pointerType !== "touch" && !tipPinned) at(e); });
  el.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") hideTip(); });
  el.addEventListener("pointerdown", e => { at(e); tipPinned = true; });
  el.addEventListener("focus", () => { const r = el.getBoundingClientRect(); showTip(makeHTML(), r.left + r.width / 2, r.top + r.height / 2); });
  el.addEventListener("blur", hideTip);
}
document.addEventListener("pointerdown", e => { if (!e.target.closest(".hit")) hideTip(); }, true);

/* ================= SVG helpers ================= */
const SVGNS = "http://www.w3.org/2000/svg";
function svgEl(tag, attrs, parent){
  const el = document.createElementNS(SVGNS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(el);
  return el;
}
function addHit(parent, attrs, tipHTML, label){
  const hit = svgEl("rect", { ...attrs, class:"hit", fill:"transparent", tabindex:"0", role:"img", "aria-label":label }, parent);
  bindTip(hit, () => tipHTML);
  return hit;
}

/* ================= KPI cards ================= */
function deltaChip(value, goodWhenDown){
  if (!isFinite(value)) return `<span class="delta delta--neutral">${icon("minus", 12)} no prior month</span>`;
  const up = value > 0.049, down = value < -0.049;
  const good = goodWhenDown ? down : up;
  const cls = Math.abs(value) < 0.05 ? "neutral" : (good ? "pos" : "neg");
  const glyph = up ? "up" : (down ? "down" : "minus");
  const sign = value > 0 ? "+" : (value < 0 ? "−" : "±");
  return `<span class="delta delta--${cls}">${icon(glyph, 12)} ${sign}${Math.abs(value).toFixed(1)}%</span>`;
}
function renderKPIs(id){
  const i = monthIdx(id), prev = i > 0 ? MONTHS[i - 1].id : null;
  const bal = balanceOf(i), inc = incomeOf(id), spd = spentOf(id), rate = savingsRateOf(id);
  const cards = [];
  const pctDelta = (cur, prv) => prv != null && prv !== 0 ? (cur - prv) / Math.abs(prv) * 100 : NaN;

  const balPrev = i > 0 ? balanceOf(i - 1) : null;
  cards.push({
    label:"Balance", value:money0(bal), raw:bal, fmt:money0,
    delta:deltaChip(pctDelta(bal, balPrev), false),
    note:balPrev != null ? `vs ${money0(balPrev)} last month` : `Starting balance ${money0(OPENING_BALANCE)}`,
  });
  const incPrev = prev ? incomeOf(prev) : null;
  cards.push({
    label:"Income", value:money0(inc), raw:inc, fmt:money0,
    delta:deltaChip(pctDelta(inc, incPrev), false),
    note:incPrev != null ? `vs ${money0(incPrev)} last month` : "First month in view",
  });
  const spdPrev = prev ? spentOf(prev) : null;
  cards.push({
    label:"Spending", value:money0(spd), raw:spd, fmt:money0,
    delta:deltaChip(pctDelta(spd, spdPrev), true),
    note:spdPrev != null ? `vs ${money0(spdPrev)} last month` : "First month in view",
  });
  const ratePrev = prev ? savingsRateOf(prev) : null;
  const rd = ratePrev != null ? rate - ratePrev : NaN;
  const rCls = isFinite(rd) ? (rd >= 0 ? "pos" : "neg") : "neutral";
  const rSign = rd > 0 ? "+" : (rd < 0 ? "−" : "±");
  cards.push({
    label:"Savings rate", value:pct1(rate), raw:rate, fmt:pct1,
    delta:isFinite(rd) ? `<span class="delta delta--${rCls}">${icon(rd >= 0 ? "up" : "down", 12)} ${rSign}${Math.abs(rd).toFixed(1)} pp</span>` : `<span class="delta delta--neutral">${icon("minus", 12)} no prior month</span>`,
    note:ratePrev != null ? `${money0(inc - spd)} kept of ${money0(inc)}` : `${money0(inc - spd)} kept of ${money0(inc)}`,
  });

  document.getElementById("kpis").innerHTML = cards.map((c, i) => `
    <div class="panel kpi rise" style="animation-delay:${i * 55}ms">
      <span class="kpi-label">${esc(c.label)}</span>
      <span class="kpi-value num">${esc(c.value)}</span>
      <span class="kpi-foot">${c.delta}<span class="kpi-note">${esc(c.note)}</span></span>
    </div>`).join("");
  document.querySelectorAll("#kpis .kpi-value").forEach((el, i) => countUp(el, cards[i].raw, cards[i].fmt));
}

/* ================= Category chart ================= */
function renderCategoryChart(id, animate = true){
  const host = document.getElementById("categoryChart");
  const total = spentOf(id);
  const rows = CATEGORIES.filter(c => c.key !== "income")
    .map(c => ({ ...c, value:catSpendOf(id, c.key) }))
    .filter(r => r.value > 0)
    .sort((a, b) => b.value - a.value);
  document.getElementById("catSub").textContent = `${MONTHS[monthIdx(id)].full} · ${money0(total)} total`;

  if (!rows.length){ host.innerHTML = `<p class="chart-empty">No spending recorded this month.</p>`; return; }

  const w = Math.max(host.clientWidth || 420, 320);
  const labelW = w < 420 ? 112 : 140, valW = 64, rowH = 36;
  const plotX = labelW, plotW = Math.max(w - labelW - valW, 120), H = rows.length * rowH + 30;
  const { ticks, max } = niceTicks(rows[0].value, 4);

  host.textContent = "";
  const svg = svgEl("svg", { class:"chart" + (animate ? " animate" : ""), viewBox:`0 0 ${w} ${H}`, width:"100%", height:H, role:"img",
    "aria-label":`Spending by category for ${MONTHS[monthIdx(id)].full}. ${rows.map(r => `${r.label} ${money0(r.value)}`).join(", ")}.` });
  ticks.forEach(t => {
    const x = plotX + (t / max) * plotW;
    svgEl("line", { class:"gridline", x1:x, x2:x, y1:4, y2:H - 26 }, svg);
    svgEl("text", { class:"tick-label", x, y:H - 8, "text-anchor":"middle" }, svg).textContent = moneyCompact(t);
  });
  rows.forEach((r, i) => {
    const y = i * rowH + 10, barH = 22;
    const g = svgEl("g", {}, svg);
    const lab = svgEl("text", { class:"cat-label", x:0, y:y + barH / 2 + 4.5 }, g);
    lab.textContent = `${r.label}`;
    const bw = Math.max((r.value / max) * plotW, 2);
    const bar = svgEl("rect", { class:"bar", x:plotX, y, width:bw, height:barH, rx:5, fill:r.color, style:`--d:${i * 60}` }, g);
    const val = svgEl("text", { class:"bar-value num", x:plotX + bw + 8, y:y + barH / 2 + 4.5 }, g);
    val.textContent = moneyCompact(r.value);
    const share = (r.value / total * 100).toFixed(1);
    const tip = `<strong>${esc(r.label)}</strong><span class="t-val">${money2(r.value)}</span> <span class="t-dim">· ${share}% of spending</span>`;
    addHit(g, { x:plotX, y:y - 6, width:plotW, height:rowH - 2 }, tip, `${r.label}: ${money2(r.value)}, ${share}% of spending`);
  });
  host.appendChild(svg);

  const table = document.createElement("table");
  table.className = "sr-only";
  table.innerHTML = `<caption>Spending by category, ${MONTHS[monthIdx(id)].full}</caption><tr><th>Category</th><th>Amount</th></tr>` +
    rows.map(r => `<tr><td>${esc(r.label)}</td><td>${money2(r.value)}</td></tr>`).join("");
  host.appendChild(table);
}

/* ================= Trend chart ================= */
function renderTrendChart(animate = true){
  const host = document.getElementById("trendChart");
  document.getElementById("trendLegend").innerHTML =
    `<span class="legend-item"><span class="legend-swatch" style="background:var(--cat-1)"></span>Income</span>` +
    `<span class="legend-item"><span class="legend-swatch" style="background:var(--cat-6)"></span>Spending</span>`;
  const data = MONTHS.map(m => ({ id:m.id, short:m.short, income:incomeOf(m.id), spent:spentOf(m.id) }));
  const maxVal = Math.max(...data.flatMap(d => [d.income, d.spent]));
  const { ticks, max } = niceTicks(maxVal, 4);

  const w = Math.max(host.clientWidth || 560, 320);
  const H = w < 480 ? 212 : 232;
  const padL = 50, padR = 14, padT = 16, padB = 34;
  const plotX = padL, plotW = w - padL - padR, plotH = H - padT - padB;
  const groupW = plotW / data.length;
  const barW = Math.max(8, Math.min(20, (groupW - 20) / 2)), gap = 5;

  host.textContent = "";
  const first = MONTHS[0].full.replace(/ \d+$/, ""), last = MONTHS[5].full;
  const svg = svgEl("svg", { class:"chart" + (animate ? " animate" : ""), viewBox:`0 0 ${w} ${H}`, width:"100%", height:H, role:"img",
    "aria-label":`Income versus spending by month, ${first} to ${last}. ${data.map(d => `${d.short}: income ${money0(d.income)}, spending ${money0(d.spent)}`).join("; ")}.` });

  ticks.forEach(t => {
    const y = padT + plotH - (t / max) * plotH;
    svgEl("line", { class:"gridline", x1:plotX, x2:plotX + plotW, y1:y, y2:y }, svg);
    svgEl("text", { class:"tick-label", x:plotX - 8, y:y + 4, "text-anchor":"end" }, svg).textContent = moneyCompact(t);
  });
  svgEl("line", { class:"gridline", x1:plotX, x2:plotX + plotW, y1:padT + plotH, y2:padT + plotH, stroke:"var(--border)" }, svg);

  data.forEach((d, i) => {
    const cx = plotX + groupW * i + groupW / 2;
    const g = svgEl("g", { class:"group" }, svg);
    const pair = [
      { key:"Income", value:d.income, color:"var(--cat-1)", x:cx - barW - gap / 2 },
      { key:"Spending", value:d.spent, color:"var(--cat-6)", x:cx + gap / 2 },
    ];
    pair.forEach((p, j) => {
      const h = Math.max((p.value / max) * plotH, 2);
      svgEl("rect", { class:"bar", x:p.x, y:padT + plotH - h, width:barW, height:h, rx:3, fill:p.color, style:`--d:${i * 60 + j * 30}` }, g);
      if (w >= 480) svgEl("text", { class:"bar-label", x:p.x + barW / 2, y:padT + plotH - h - 6, "text-anchor":"middle" }, g).textContent = moneyCompact(p.value);
    });
    svgEl("text", { class:"tick-label", x:cx, y:H - 10, "text-anchor":"middle" }, g).textContent = d.short;
    const tip = `<strong>${MONTHS[i].full}</strong><span style="display:inline-flex;align-items:center;gap:6px"><span class="legend-swatch" style="background:var(--cat-1)"></span><span class="t-val">Income ${money2(d.income)}</span></span><br><span style="display:inline-flex;align-items:center;gap:6px"><span class="legend-swatch" style="background:var(--cat-6)"></span><span class="t-val">Spending ${money2(d.spent)}</span></span>`;
    addHit(g, { x:plotX + groupW * i + 2, y:padT, width:groupW - 4, height:plotH }, tip,
      `${d.short}: income ${money2(d.income)}, spending ${money2(d.spent)}`);
  });
  svgEl("text", { class:"axis-title", x:plotX, y:12 }, svg).textContent = "USD";
  host.appendChild(svg);

  const table = document.createElement("table");
  table.className = "sr-only";
  table.innerHTML = `<caption>Income and spending, last 6 months</caption><tr><th>Month</th><th>Income</th><th>Spending</th></tr>` +
    data.map((d, i) => `<tr><td>${MONTHS[i].full}</td><td>${money2(d.income)}</td><td>${money2(d.spent)}</td></tr>`).join("");
  host.appendChild(table);
}

/* ================= Transactions ================= */
function renderTransactions(id){
  const txs = monthTx(id);
  const month = MONTHS[monthIdx(id)];
  document.getElementById("txSub").textContent = `${txs.length} transactions · ${month.full}`;
  const list = document.getElementById("txList");
  if (!txs.length){ list.innerHTML = `<li class="tx-empty">No transactions in ${month.full}.</li>`; return; }
  list.innerHTML = txs.map(t => {
    const c = CAT[t.cat];
    const dateLabel = new Date(t.date + "T12:00:00").toLocaleDateString("en-US", { month:"short", day:"numeric" });
    const amt = t.amount > 0 ? `+${money2(t.amount)}` : money2(t.amount);
    return `
      <li class="tx">
        <span class="tx-icon" style="--txc:${c.color}" aria-hidden="true">${icon(c.icon, 18)}</span>
        <span class="tx-main">
          <span class="tx-desc">${esc(t.desc)}</span>
          <span class="tx-meta">${c.label} · ${dateLabel}</span>
        </span>
        <span class="tx-amt num${t.amount > 0 ? " is-income" : ""}">${amt}</span>
      </li>`;
  }).join("");
}

/* ================= Budgets ================= */
function renderBudgets(id){
  const list = document.getElementById("budgetList");
  const entries = Object.entries(BUDGETS).map(([key, limit]) => ({ key, limit, cat:CAT[key], spent:catSpendOf(id, key) }));
  list.innerHTML = entries.map(e => {
    const ratio = e.limit > 0 ? e.spent / e.limit : 0;
    const state = ratio > 1 ? "over" : (ratio >= 0.9 ? "warn" : "ok");
    const status = state === "over"
      ? `${icon("up", 12)} Over budget by ${money0(e.spent - e.limit)}`
      : state === "warn"
        ? `${icon("bolt", 12)} Nearing limit · ${Math.round(ratio * 100)}% used`
        : `${Math.round(ratio * 100)}% used`;
    const remaining = e.limit - e.spent;
    const rem = remaining >= 0 ? `${money0(remaining)} left` : `${money0(-remaining)} over`;
    return `
      <li class="budget is-${state}" style="--pct:${(ratio * 100).toFixed(1)}%; --lim:100%; --txc:${e.cat.color}"
          role="progressbar" aria-valuenow="${Math.round(ratio * 100)}" aria-valuemin="0" aria-valuemax="100"
          aria-label="${e.cat.label} budget: ${money0(e.spent)} of ${money0(e.limit)} spent">
        <div class="budget-head">
          <span class="budget-name">${icon(e.cat.icon, 15)} ${e.cat.label}</span>
          <span class="budget-nums num">${money0(e.spent)} / ${money0(e.limit)}</span>
        </div>
        <div class="budget-track"><span class="budget-fill"></span><span class="budget-limit" aria-hidden="true"></span></div>
        <div class="budget-foot">
          <span class="budget-status">${status}</span>
          <span class="budget-remaining num">${rem}</span>
        </div>
      </li>`;
  }).join("");
}

/* ================= Orchestration ================= */
let currentId = MONTHS[MONTHS.length - 1].id;
function renderAll(){
  const month = MONTHS[monthIdx(currentId)];
  document.getElementById("pageTitle").textContent = month.full;
  document.getElementById("txTitle").textContent = `Transactions`;
  renderKPIs(currentId);
  renderCategoryChart(currentId);
  renderTrendChart();
  renderTransactions(currentId);
  renderBudgets(currentId);
}

const select = document.getElementById("monthSelect");
select.innerHTML = MONTHS.map(m => `<option value="${m.id}">${m.full}</option>`).join("");
select.value = currentId;
select.addEventListener("change", () => {
  currentId = select.value;
  document.getElementById("pageTitle").textContent = MONTHS[monthIdx(currentId)].full;
  renderKPIs(currentId);
  renderCategoryChart(currentId);
  renderTransactions(currentId);
  renderBudgets(currentId);
});

/* Header shadow when scrolled */
const header = document.getElementById("siteHeader");
new IntersectionObserver(([e]) => header.classList.toggle("is-stuck", e.intersectionRatio < 1), { threshold:[1] })
  .observe(header);

/* Responsive re-render */
let rafId;
new ResizeObserver(() => {
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(() => { renderCategoryChart(currentId, false); renderTrendChart(false); });
}).observe(document.querySelector(".grid-charts"));

renderAll();
