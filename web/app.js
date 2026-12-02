// Warszawa // Mapa. Canvas 2D renderer over data built by the pipeline (web/data/map.json).
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const TXT = {
  pl: {
    subtitle: "Mapa danych otwartych", sources: "Źródła", lens: "Soczewka danych", layers: "Warstwy", find: "Szukaj", reset: "Całe miasto", menuBtn: "☰ Soczewka", grab: "",
    loading: "ładowanie danych miasta", osm: "© OpenStreetMap contributors / współtwórcy", credit2: "Źródła",
    lenses: { none: "Przegląd (brak)", pop: "Ludność", density: "Gęstość zaludnienia", green: "Zieleń na mieszkańca", unemp: "Bezrobocie (na 1000 w wieku produkcyjnym)", jobs: "Miejsca pracy na 1000 mieszk.", dep: "Obciążenie demograficzne", m2: "Śr. pow. nowych mieszkań", dw: "Nowe mieszkania na 1000 mieszk.", schools: "Szkoły na 10 tys. mieszk." },
    units: { pop: "osób", density: "os./km²", green: "m²/os.", unemp: "‰", jobs: "‰", dep: "na 100", m2: "m²", dw: "‰", schools: "" },
    layer: { built: "Zabudowa", parks: "Parki i lasy", water: "Wisła i wody", places: "Osiedla", landmarks: "Zabytki", bridges: "Mosty", metro: "Metro" },
    district: "Dzielnica", place: "Osiedle", landmark: "Zabytek", bridge: "Most", metro: "Stacja metra", city: "Warszawa",
    k: { pop: "Ludność (31.12.2021)", area: "Powierzchnia", density: "Gęstość", dep: "Obciążenie demograficzne (nieprodukcyjni na 100 produkcyjnych)", green: "Zieleń (parki, trawniki, skwery) na mieszkańca", park: "Parki i lasy OSM, % pow.", built: "Zabudowa OSM, % pow.",
      unemp: "Bezrobotni zarejestrowani", unk: "Bezrobotni na 1000 w wieku prod.", jobs: "Pracujący (wg miejsca pracy) na 1000 mieszk.", dwl: "Mieszkania oddane w 2021", dwk: "na 1000 mieszk.", m2: "Śr. pow. nowych mieszkań", schools: "Szkoły (OSM)", bus: "Przystanki autobusowe", tram: "Przystanki tramwajowe", metro: "Stacje metra",
      s800: "Szkoły w promieniu 800 m", st400: "Przystanki w promieniu 400 m", metrod: "Najbliższa stacja metra", parkd: "Najbliższy park", dist: "Dzielnica", kind: "Rodzaj", coords: "Współrzędne", length: "Długość", rank: "miejsce", of: "z" },
    pk: { suburb: "osiedle / dzielnica nieformalna", neighbourhood: "osiedle", quarter: "kwartał" },
    verified: "współrzędne zweryfikowane w OSM", fallback: "współrzędne przybliżone",
    cityTitle: "Warszawa - całe miasto", cityNote: "Szeregi GUS BDL dla powiatu m. st. Warszawa. GUS nie podaje dochodów ani wynagrodzeń według dzielnic.", pick: "Kliknij dzielnicę, zabytek lub osiedle.",
    notePlace: "Dane okolicy liczone z punktów OSM (szkoły, przystanki, metro, parki).", noteDist: "Źródła: Urząd Statystyczny w Warszawie (2021), OpenStreetMap.", none: "brak", m: "m", search: "dzielnica, osiedle, zabytek…"
  },
  en: {
    subtitle: "An open-data map of Warsaw", sources: "Sources", lens: "Data lens", layers: "Layers", find: "Search", reset: "Whole city", menuBtn: "☰ Data lens",
    loading: "loading city data", osm: "© OpenStreetMap contributors / współtwórcy", credit2: "Sources",
    lenses: { none: "Overview (none)", pop: "Population", density: "Population density", green: "Green space per resident", unemp: "Unemployment (per 1000 working-age)", jobs: "Jobs per 1000 residents", dep: "Dependency ratio", m2: "Avg size of new dwellings", dw: "New dwellings per 1000 residents", schools: "Schools per 10k residents" },
    units: { pop: "people", density: "per km²", green: "m²/person", unemp: "‰", jobs: "‰", dep: "per 100", m2: "m²", dw: "‰", schools: "" },
    layer: { built: "Built-up land", parks: "Parks and woods", water: "Vistula and water", places: "Neighbourhoods", landmarks: "Landmarks", bridges: "Bridges", metro: "Metro" },
    district: "Dzielnica (district)", place: "Neighbourhood", landmark: "Landmark", bridge: "Bridge", metro: "Metro station", city: "Warsaw",
    k: { pop: "Population (31 Dec 2021)", area: "Area", density: "Density", dep: "Dependency ratio (non-working per 100 working-age)", green: "Green space (parks, lawns, estate green) per resident", park: "OSM parks and woods, % of area", built: "OSM built-up land, % of area",
      unemp: "Registered unemployed", unk: "Unemployed per 1000 working-age", jobs: "Employed (by workplace) per 1000 residents", dwl: "Dwellings completed in 2021", dwk: "per 1000 residents", m2: "Avg size of new dwellings", schools: "Schools (OSM)", bus: "Bus stops", tram: "Tram stops", metro: "Metro stations",
      s800: "Schools within 800 m", st400: "Stops within 400 m", metrod: "Nearest metro station", parkd: "Nearest park", dist: "District", kind: "Type", coords: "Coordinates", length: "Length", rank: "rank", of: "of" },
    pk: { suburb: "suburb / informal district", neighbourhood: "neighbourhood", quarter: "quarter" },
    verified: "coordinates verified in OSM", fallback: "approximate coordinates",
    cityTitle: "Warsaw - whole city", cityNote: "GUS BDL series for the powiat of Warsaw. GUS publishes no income or wage figures by district.", pick: "Click a district, landmark or neighbourhood.",
    notePlace: "Surroundings counted from OSM points (schools, stops, metro, parks).", noteDist: "Sources: Statistical Office in Warsaw (2021), OpenStreetMap.", none: "none", m: "m", search: "district, neighbourhood, landmark…"
  },
};
let lang = "pl";
try { lang = localStorage.getItem("lang") || "pl"; } catch (e) {}
const T = () => TXT[lang];
const nf = (n, d = 0) => (n == null ? "–" : Number(n).toLocaleString(lang === "pl" ? "pl-PL" : "en-GB", { minimumFractionDigits: d, maximumFractionDigits: d }));

const LENS = {
  none: null,
  pop: (d) => d.pop, density: (d) => d.density, green: (d) => d.green_m2_pp, unemp: (d) => d.unemp_per_1000,
  jobs: (d) => d.jobs_per_1000, dep: (d) => d.dep, m2: (d) => d.avg_m2, dw: (d) => d.dw_per_1000, schools: (d) => (d.schools / d.pop) * 1e4,
};
const TINT = ["rgba(70,60,190,.62)", "rgba(25,120,170,.62)", "rgba(130,50,170,.62)", "rgba(20,140,140,.58)", "rgba(170,60,120,.58)"];
const COL = { y: "#ffd400", c: "#19f3ff", m: "#ff2bd6" };
const ICONS = ["palac-kultury", "stare-miasto", "zamek", "syrenka", "lazienki", "wilanow", "stadion", "muzeum-powstania", "metro", "most", "park", "place", "district"];

const state = { lens: "density", layers: { built: true, parks: true, water: true, places: true, landmarks: true, bridges: true, metro: true }, sel: null, hover: null, s: 0.03, ox: 0, oy: 0 };
let M, art = { title: false, cover: false, icons: [] }, iconImg = {};
const cv = $("#map"), ctx = cv.getContext("2d");
let W = 0, H = 0, DPR = 1, dirty = true;

const mkPath = (polys) => { const p = new Path2D(); for (const poly of polys) for (const r of poly) { p.moveTo(r[0][0], r[0][1]); for (let i = 1; i < r.length; i++) p.lineTo(r[i][0], r[i][1]); p.closePath(); } return p; };
const P = {};

async function init() {
  const [m, a] = await Promise.all([fetch("data/map.json").then((r) => r.json()), fetch("art/manifest.json").then((r) => (r.ok ? r.json() : null)).catch(() => null)]);
  M = m; if (a) art = a;
  P.built = mkPath(M.built); P.parks = mkPath(M.parks); P.water = mkPath(M.water); P.city = mkPath(M.city);
  for (const d of M.districts) d.path = mkPath(d.polys);
  P.rivers = new Path2D(); for (const l of M.rivers) { P.rivers.moveTo(l[0][0], l[0][1]); for (const q of l) P.rivers.lineTo(q[0], q[1]); }
  P.bridges = new Path2D(); for (const b of M.bridges) for (const l of b.lines) { P.bridges.moveTo(l[0][0], l[0][1]); for (const q of l) P.bridges.lineTo(q[0], q[1]); }
  for (const n of art.icons || []) { const im = new Image(); im.onload = () => { iconImg[n] = im; dirty = true; }; im.src = "art/icons/" + n + ".png"; }
  if (art.title) { const l = $("#logo"); l.src = "art/title.png"; l.hidden = false; $("#boot-logo").src = "art/title.png"; $("#boot-logo").style.display = "block"; } else $("#boot-logo").style.display = "none";
  if (art.cover) $("#boot").style.backgroundImage = "url(art/cover.jpg)";
  for (const d of M.districts) { const xs = d.polys.flatMap((p) => p[0].map((q) => q[0])), ys = d.polys.flatMap((p) => p[0].map((q) => q[1])); d.bb = [Math.min(...xs) - 60, Math.min(...ys) - 60, Math.max(...xs) + 60, Math.max(...ys) + 60]; }
  for (const d of M.districts) { const used = new Set(M.districts.filter((o) => o.tint !== undefined && o !== d && o.bb[0] < d.bb[2] && o.bb[2] > d.bb[0] && o.bb[1] < d.bb[3] && o.bb[3] > d.bb[1]).map((o) => o.tint)); d.tint = [0, 1, 2, 3, 4].find((k) => !used.has(k)) ?? 0; }
  try { await Promise.all(["500 12px Rajdhani", "600 13px Rajdhani", "700 12px Orbitron"].map((f) => document.fonts.load(f))); } catch (e) {}
  buildUI(); applyLang(); resize(); fit(); readHash(); showDetail(); loop();
  setTimeout(() => $("#boot").classList.add("off"), art.cover ? 1800 : 500);
}

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = W * DPR; cv.height = H * DPR; dirty = true;
}
function fit() {
  const [x0, y0, x1, y1] = M.bbox;
  const padL = W > 900 ? 300 : 20, padR = W > 900 ? 390 : 20;
  const phone = W <= 620, aw = W - padL - padR, ah = phone ? H - 190 : H - 150;
  state.s = Math.min(aw / (x1 - x0), ah / (y1 - y0));
  state.ox = padL + (aw - (x1 - x0) * state.s) / 2 - x0 * state.s;
  state.oy = (phone ? 120 : 80) + (ah - (y1 - y0) * state.s) / 2 - y0 * state.s;
  dirty = true;
}
const toWorld = (px, py) => [(px - state.ox) / state.s, (py - state.oy) / state.s];
function zoomAt(px, py, f) {
  const [wx, wy] = toWorld(px, py);
  state.s = Math.max(0.012, Math.min(1.6, state.s * f));
  state.ox = px - wx * state.s; state.oy = py - wy * state.s; dirty = true;
}
function toLonLat(wx, wy) { return [M.origin[0] + wx / (Math.cos((M.origin[1] * Math.PI) / 180) * 111320), M.origin[1] - wy / 110574]; }

function ramp(t) {
  const st = [[58, 48, 170], [150, 50, 215], [255, 43, 214], [255, 226, 40]];
  t = Math.max(0, Math.min(1, t)) * 3; const i = Math.min(2, Math.floor(t)), f = t - i;
  const a = st[i], b = st[i + 1]; return a.map((v, k) => Math.round(v + (b[k] - v) * f));
}
function lensRange() {
  const f = LENS[state.lens]; if (!f) return null;
  const v = M.districts.map(f); return [Math.min(...v), Math.max(...v)];
}

let used = [];
const hit = (r) => used.some((u) => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1]);
function label(t, x, y, fill, force, dodge, defer) {
  const w = ctx.measureText(t).width, hh = 14;
  const box = (dx, dy) => [x + dx - w / 2 - 3, y + dy - hh / 2 - 1, x + dx + w / 2 + 3, y + dy + hh / 2 + 1];
  let r = box(0, 0);
  if (dodge && hit(r)) {
    const c = [[0, -16], [0, 16], [-28, 0], [28, 0], [0, -30], [0, 30], [-40, -14], [40, -14], [-40, 14], [40, 14], [-60, 0], [60, 0], [0, -46], [0, 46], [-56, -26], [56, -26], [-56, 26], [56, 26], [0, -64], [0, 64], [-80, 0], [80, 0], [-76, -34], [76, -34], [-76, 34], [76, 34]];
    const f = c.map((o) => box(o[0], o[1])).findIndex((b) => !hit(b));
    if (f >= 0) { r = box(c[f][0], c[f][1]); x += c[f][0]; y += c[f][1]; }
  } else if (!force && hit(r)) return;
  used.push(r); if (defer) { defer.push([t, x, y, fill, ctx.font]); return; } ctx.lineWidth = ctx.font.includes("Orbitron") ? 4 : 3; ctx.strokeStyle = "rgba(5,6,11,.92)"; ctx.strokeText(t, x, y); ctx.fillStyle = fill; ctx.fillText(t, x, y);
}
function draw() {
  const s = state.s; used = [];
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = "#05060b"; ctx.fillRect(0, 0, W, H);
  // grid, 1 km
  ctx.save(); ctx.translate(state.ox, state.oy); ctx.scale(s, s);
  ctx.strokeStyle = "rgba(25,243,255,.05)"; ctx.lineWidth = 1 / s;
  const [x0, y0] = toWorld(0, 0), [x1, y1] = toWorld(W, H); const g = s > 0.2 ? 500 : s > 0.06 ? 1000 : 2000;
  ctx.beginPath();
  for (let x = Math.floor(x0 / g) * g; x < x1; x += g) { ctx.moveTo(x, y0); ctx.lineTo(x, y1); }
  for (let y = Math.floor(y0 / g) * g; y < y1; y += g) { ctx.moveTo(x0, y); ctx.lineTo(x1, y); }
  ctx.stroke();
  // districts fill
  const rng = lensRange(), f = LENS[state.lens];
  const fade = Math.max(0.28, Math.min(1, 1 - 0.72 * (Math.log(s / 0.06) / Math.log(0.4 / 0.06))));
  for (const d of M.districts) {
    let fill = TINT[d.tint || 0];
    if (rng) { const t = (f(d) - rng[0]) / (rng[1] - rng[0] || 1); const c = ramp(t); fill = `rgba(${c[0]},${c[1]},${c[2]},${(0.62 + 0.28 * t) * fade})`; }
    ctx.fillStyle = fill; ctx.fill(d.path, "evenodd");
    if (state.hover === d || (state.sel && state.sel.o === d)) { ctx.fillStyle = "rgba(255,212,0,.22)"; ctx.fill(d.path, "evenodd"); }
  }
  ctx.save(); ctx.clip(P.city, "evenodd");
  if (state.layers.built) { if (s > 0.15) { ctx.fillStyle = "rgba(8,6,24,.5)"; ctx.fill(P.built, "evenodd"); ctx.strokeStyle = "rgba(5,6,11,.9)"; ctx.lineWidth = 1.2 / s; ctx.stroke(P.built); } else { ctx.fillStyle = "rgba(235,215,255,.17)"; ctx.fill(P.built, "evenodd"); } }
  if (state.layers.parks) { ctx.fillStyle = "rgba(40,255,150,.42)"; ctx.fill(P.parks, "evenodd"); ctx.strokeStyle = "rgba(120,255,190,.7)"; ctx.lineWidth = 0.8 / s; ctx.stroke(P.parks); }
  if (state.layers.water) {
    ctx.fillStyle = "rgba(40,170,255,.85)"; ctx.fill(P.water, "evenodd"); ctx.strokeStyle = "rgba(160,235,255,1)"; ctx.lineWidth = 1 / s; ctx.stroke(P.water);
  }
  ctx.restore();
  // glowing outlines
  ctx.lineJoin = "round";
  for (const d of M.districts) {
    const sel = state.sel && state.sel.o === d;
    ctx.strokeStyle = sel ? "rgba(255,212,0,.25)" : "rgba(25,243,255,.14)"; ctx.lineWidth = (sel ? 9 : 6) / s; ctx.stroke(d.path);
    ctx.strokeStyle = sel ? COL.y : "rgba(25,243,255,.85)"; ctx.lineWidth = (sel ? 2.4 : 1.2) / s; ctx.stroke(d.path);
  }
  ctx.strokeStyle = "rgba(255,43,214,.7)"; ctx.lineWidth = 1.6 / s; ctx.stroke(P.city);
  if (state.layers.bridges) {
    ctx.strokeStyle = "rgba(255,43,214,.35)"; ctx.lineWidth = 8 / s; ctx.stroke(P.bridges);
    ctx.strokeStyle = COL.m; ctx.lineWidth = 2.5 / s; ctx.stroke(P.bridges);
  }
  ctx.restore();
  // screen-space
  const sx = (x) => x * s + state.ox, sy = (y) => y * s + state.oy;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  // district labels (reserve marker space first; district names win, then dodge)
  const dlabels = [];
  const mr = Object.keys(iconImg).length ? (s < 0.05 ? 22 : 28) : (s < 0.05 ? 9 : 13);
  if (state.layers.landmarks) for (const l of M.landmarks) used.push([sx(l.x) - mr, sy(l.y) - mr, sx(l.x) + mr, sy(l.y) + mr]);
  ctx.font = "900 " + Math.max(W <= 620 ? 14 : 12, Math.min(19, 11 + s * 110)) + "px Orbitron, sans-serif";
  for (const d of M.districts) {
    const x = sx(d.label[0]), y = sy(d.label[1]); if (x < -80 || x > W + 80 || y < -20 || y > H + 20) continue;
    label(d.name.toUpperCase(), x, y, state.sel && state.sel.o === d ? COL.y : "#ffffff", true, true, dlabels);
  }
  const lm = [];
  if (state.layers.landmarks) { ctx.font = "600 13px Rajdhani, sans-serif"; for (const l of M.landmarks) { const x = sx(l.x), y = sy(l.y); if (s > 0.045 || state.hover === l) label(lang === "pl" ? l.pl : l.en, x, y + (iconImg[l.icon] ? (s < 0.05 ? 21 : 27) : 15) + 9, COL.y, state.hover === l || (state.sel && state.sel.o === l)); } }
  if (state.layers.bridges && s > 0.05) { ctx.font = "600 12px Rajdhani, sans-serif"; for (const b of M.bridges) { const x = sx(b.x), y = sy(b.y); if (s > 0.1 || state.hover === b) label(b.name, x, y - (iconImg.most ? 12 : 8) - 9, "#ff8ae9", state.hover === b); } }
  if (state.layers.places && s > 0.05) {
    ctx.font = "500 " + (W <= 620 ? 14 : 12) + "px Rajdhani, sans-serif";
    const half = iconImg.place ? 10 : 5, vis = M.places.filter((p) => { const x = sx(p.x), y = sy(p.y); return x > -20 && x < W + 20 && y > -20 && y < H + 20; });
    for (const p of vis) used.push([sx(p.x) - half + 1, sy(p.y) - half + 1, sx(p.x) + half - 1, sy(p.y) + half - 1]);
    for (const p of vis) if (s > 0.16 || state.hover === p || (state.sel && state.sel.o === p)) label(p.name, sx(p.x), sy(p.y) + half + 9, "rgba(180,240,250,.95)", state.hover === p);
    for (const p of vis) marker(sx(p.x), sy(p.y), "place", COL.c, 3.5, null, p);
  }
  if (state.layers.metro && s > 0.04) for (const m of M.metro) marker(sx(m.x), sy(m.y), "metro", COL.y, 7, "M", m);
  if (state.layers.bridges && s > 0.05) for (const b of M.bridges) marker(sx(b.x), sy(b.y), "most", COL.m, 6, null, b);
  if (state.layers.landmarks) for (const l of M.landmarks) marker(sx(l.x), sy(l.y), l.icon, COL.y, s < 0.05 ? 6.5 : 10, null, l, true);
  for (const [t, x, y, fill, font] of dlabels) { ctx.font = font; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(5,6,11,.92)"; ctx.strokeText(t, x, y); ctx.fillStyle = fill; ctx.fillText(t, x, y); }
  $("#ro-zoom").textContent = `ZOOM ${(s / 0.03).toFixed(1)}x · ${Math.round(100 / s) < 1000 ? "100 px = " + Math.round(100 / s) + " m" : "100 px = " + (100 / s / 1000).toFixed(1) + " km"}`;
}

// angular marker, or the owner's icon art when art/icons/<name>.png exists
function marker(x, y, icon, col, r, glyph, obj, big) {
  const s_ = state.s;
  const sel = (state.sel && state.sel.o === obj) || state.hover === obj;
  const im = iconImg[icon];
  if (im && big) { const z = (sel ? 66 : s_ < 0.05 ? 42 : 54) * (W <= 620 ? 0.65 : 1); ctx.shadowColor = col; ctx.shadowBlur = sel ? 16 : 8; ctx.drawImage(im, x - z / 2, y - z / 2, z, z); ctx.shadowBlur = 0; return; }
  if (im) { const z = sel ? 26 : 20; ctx.drawImage(im, x - z / 2, y - z / 2, z, z); return; }
  const rr = sel ? r * 1.5 : r;
  ctx.save(); ctx.translate(x, y); ctx.shadowColor = col; ctx.shadowBlur = sel ? 18 : 9;
  ctx.fillStyle = "rgba(5,6,11,.92)"; ctx.strokeStyle = col; ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (big) { ctx.moveTo(0, -rr * 1.25); ctx.lineTo(rr, 0); ctx.lineTo(0, rr * 1.25); ctx.lineTo(-rr, 0); ctx.closePath(); } else { ctx.moveTo(-rr, -rr * .4); ctx.lineTo(-rr * .4, -rr); ctx.lineTo(rr, -rr); ctx.lineTo(rr, rr * .4); ctx.lineTo(rr * .4, rr); ctx.lineTo(-rr, rr); ctx.closePath(); }
  ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
  ctx.fillStyle = col;
  if (glyph) { ctx.font = "700 " + Math.round(rr * 1.4) + "px Orbitron, sans-serif"; ctx.fillText(glyph, 0, 1); }
  else if (big) { glyphFor(icon, rr, col); }
  else { ctx.fillRect(-1.5, -1.5, 3, 3); }
  ctx.restore();
}
// tiny ink-free neon glyphs inside the big markers
function glyphFor(icon, r, col) {
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.5; ctx.beginPath();
  const k = r * 0.55;
  if (icon === "palac-kultury") { ctx.moveTo(0, -k * 1.2); ctx.lineTo(0, k); ctx.moveTo(-k * .6, k * .3); ctx.lineTo(0, -k * .5); ctx.lineTo(k * .6, k * .3); ctx.stroke(); }
  else if (icon === "zamek" || icon === "stare-miasto") { ctx.moveTo(-k, k); ctx.lineTo(-k, -k * .3); ctx.lineTo(-k * .4, -k * .3); ctx.lineTo(-k * .4, -k); ctx.lineTo(k * .4, -k); ctx.lineTo(k * .4, -k * .3); ctx.lineTo(k, -k * .3); ctx.lineTo(k, k); ctx.closePath(); ctx.stroke(); }
  else if (icon === "stadion") { ctx.ellipse(0, 0, k * 1.1, k * .7, 0, 0, 7); ctx.stroke(); }
  else if (icon === "lazienki" || icon === "park") { ctx.moveTo(0, -k); ctx.lineTo(k * .8, k * .5); ctx.lineTo(-k * .8, k * .5); ctx.closePath(); ctx.fill(); }
  else if (icon === "wilanow" || icon === "muzeum-powstania") { ctx.moveTo(-k, k * .6); ctx.lineTo(0, -k); ctx.lineTo(k, k * .6); ctx.closePath(); ctx.stroke(); }
  else if (icon === "syrenka") { ctx.moveTo(0, -k); ctx.quadraticCurveTo(k, 0, 0, k); ctx.quadraticCurveTo(-k, 0, 0, -k); ctx.stroke(); }
  else { ctx.arc(0, 0, k * .6, 0, 7); ctx.fill(); }
}

function loop() { requestAnimationFrame(loop); if (dirty) { dirty = false; draw(); } }

// ---------- hit testing
function pip(x, y, ring) { let ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) ins = !ins; } return ins; }
function districtAt(wx, wy) { for (const d of M.districts) for (const poly of d.polys) if (pip(wx, wy, poly[0]) && !poly.slice(1).some((h) => pip(wx, wy, h))) return d; return null; }
function pick(px, py) {
  const s = state.s, near = (o, rr) => Math.hypot(o.x * s + state.ox - px, o.y * s + state.oy - py) < rr;
  if (state.layers.landmarks) for (const l of M.landmarks) if (near(l, 16)) return { t: "landmark", o: l };
  if (state.layers.metro && s > 0.04) for (const m of M.metro) if (near(m, 10)) return { t: "metro", o: m };
  if (state.layers.bridges && s > 0.05) for (const b of M.bridges) if (near(b, 12)) return { t: "bridge", o: b };
  if (state.layers.places && s > 0.05) { let best = null, bd = 12; for (const p of M.places) { const d = Math.hypot(p.x * s + state.ox - px, p.y * s + state.oy - py); if (d < bd) { bd = d; best = p; } } if (best) return { t: "place", o: best }; }
  const [wx, wy] = toWorld(px, py), d = districtAt(wx, wy); return d ? { t: "district", o: d } : null;
}

// ---------- input
let drag = null, lastTap = null, pinch = null;
const ptrs = new Map();
const pinchState = () => { const [p, q] = [...ptrs.values()]; return { d: Math.hypot(p.x - q.x, p.y - q.y) || 1, cx: (p.x + q.x) / 2, cy: (p.y + q.y) / 2 }; };
cv.addEventListener("pointerdown", (e) => {
  cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { const ps = pinchState(); const [wx, wy] = toWorld(ps.cx, ps.cy); pinch = { d: ps.d, s: state.s, wx, wy }; drag = null; }
  else if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, ox: state.ox, oy: state.oy, moved: false };
  cv.classList.add("drag");
});
cv.addEventListener("pointermove", (e) => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size >= 2) { // two-finger pinch: zoom keeps the world point under the pinch centre, and follows the centre as it moves
    const ps = pinchState(); state.s = Math.max(0.012, Math.min(1.6, pinch.s * (ps.d / pinch.d)));
    state.ox = ps.cx - pinch.wx * state.s; state.oy = ps.cy - pinch.wy * state.s; dirty = true; return;
  }
  const [wx, wy] = toWorld(e.clientX, e.clientY), [lo, la] = toLonLat(wx, wy); $("#ro-cur").textContent = `${la.toFixed(4)} N ${lo.toFixed(4)} E`;
  if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 8) drag.moved = true; if (drag.moved) { state.ox = drag.ox + dx; state.oy = drag.oy + dy; dirty = true; } return; }
  if (e.pointerType === "touch") return;
  const h = pick(e.clientX, e.clientY); const o = h ? h.o : null; if (o !== state.hover) { state.hover = o; dirty = true; cv.style.cursor = h ? "pointer" : "grab"; }
});
const endPtr = (e) => {
  const wasPinch = !!pinch; ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  if (ptrs.size === 1) { const [p] = [...ptrs.values()]; drag = { x: p.x, y: p.y, ox: state.ox, oy: state.oy, moved: true }; return; } // fingers lifted one by one: keep panning with the rest, no accidental tap
  if (ptrs.size > 0) return;
  cv.classList.remove("drag");
  if (drag && !drag.moved && !wasPinch && e.type === "pointerup") {
    const now = performance.now();
    if (lastTap && now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 32) { zoomAt(e.clientX, e.clientY, 2); lastTap = null; }
    else { lastTap = { t: now, x: e.clientX, y: e.clientY }; select(pick(e.clientX, e.clientY)); }
  }
  drag = null;
};
cv.addEventListener("pointerup", endPtr); cv.addEventListener("pointercancel", endPtr);
cv.addEventListener("wheel", (e) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
window.addEventListener("resize", () => { resize(); });
for (const id of ["zin", "zin2"]) $("#" + id).onclick = () => zoomAt(W / 2, H / 2, 1.5);
for (const id of ["zout", "zout2"]) $("#" + id).onclick = () => zoomAt(W / 2, H / 2, 1 / 1.5);
$("#zhome").onclick = () => { state.sel = null; fit(); showDetail(); writeHash(); };
$("#close").onclick = () => { state.sel = null; showDetail(); dirty = true; writeHash(); };
const sheetSet = (o) => { $("#right").classList.toggle("open", o); document.body.classList.toggle("sheet-open", o); $("#grab").setAttribute("aria-expanded", String(o)); };
$("#grab").onclick = () => sheetSet(!$("#right").classList.contains("open"));
const menuSet = (o) => { document.body.classList.toggle("menu-open", o); $("#menu").setAttribute("aria-expanded", String(o)); };
$("#menu").onclick = () => menuSet(!document.body.classList.contains("menu-open")); $("#lclose").onclick = () => menuSet(false);
$("#lang").onclick = () => { lang = lang === "pl" ? "en" : "pl"; try { localStorage.setItem("lang", lang); } catch (e) {} applyLang(); };

function select(h, focus) {
  menuSet(false); sheetSet(false);
  state.sel = h; dirty = true; showDetail(); writeHash();
  if (h && focus) { const o = h.o; const tx = o.x ?? o.label?.[0], ty = o.y ?? o.label?.[1]; const s = h.t === "district" ? Math.max(state.s, 0.07) : Math.max(state.s, 0.14); state.s = s; if (W <= 620) { state.ox = W / 2 - tx * s; state.oy = H * 0.36 - ty * s; } else { state.ox = (W - 380) / 2 + 20 - tx * s; state.oy = H / 2 - ty * s; } }
}
const keyOf = (h) => (h ? ({ district: "d", landmark: "l", place: "p", bridge: "b", metro: "m" }[h.t]) + "=" + encodeURIComponent(h.o.id || h.o.name) : "");
function writeHash() { history.replaceState(null, "", keyOf(state.sel) ? "#" + keyOf(state.sel) : location.pathname); }
function readHash() {
  let h; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
  const m = h.match(/^([dlpbm])=(.+)$/); if (!m) return;
  const v = m[2], sets = { d: ["district", M.districts, (o) => o.name === v], l: ["landmark", M.landmarks, (o) => o.id === v], p: ["place", M.places, (o) => o.name === v], b: ["bridge", M.bridges, (o) => o.name === v], m: ["metro", M.metro, (o) => o.name === v] }[m[1]];
  const o = sets[1].find(sets[2]); if (o) select({ t: sets[0], o }, true);
}

// ---------- UI
function buildUI() {
  const lens = $("#lens"); lens.innerHTML = "";
  for (const k of Object.keys(LENS)) { const o = document.createElement("option"); o.value = k; lens.appendChild(o); }
  lens.onchange = () => { state.lens = lens.value; dirty = true; legend(); };
  const L = $("#layers"); L.innerHTML = "";
  const colors = { built: COL.m, parks: "#00ff96", water: "#3ca0ff", places: COL.c, landmarks: COL.y, bridges: COL.m, metro: COL.y };
  for (const k of Object.keys(state.layers)) {
    const lb = document.createElement("label"); lb.innerHTML = `<input type="checkbox" checked data-k="${k}"><span class="sw" style="background:${esc(colors[k])}"></span><span data-l="${k}"></span>`;
    lb.querySelector("input").onchange = (e) => { state.layers[k] = e.target.checked; dirty = true; }; L.appendChild(lb);
  }
  $("#q").oninput = search;
}
const ABOUT = { pl: `<summary>O mapie</summary>
<h2>Mapa Warszawy: dzielnice, osiedla i ludność dzielnic</h2>
<p>Interaktywna mapa Warszawy z otwartych danych. Miasto (około 1,86 mln mieszkańców, GUS BDL) dzieli się na 18 dzielnic: Bemowo, Białołęka, Bielany, Mokotów, Ochota, Praga-Południe, Praga-Północ, Rembertów, Targówek, Ursus, Ursynów, Wawer, Wesoła, Wilanów, Wola, Włochy, Śródmieście i Żoliborz. Mapa pokazuje ludność dzielnic, gęstość zaludnienia, mieszkania, bezrobocie, zieleń, szkoły, przystanki, 38 stacji metra, mosty, zabytki i osiedla.</p>
<p>Dane pochodzą z OpenStreetMap i z publicznych źródeł; zob. <a href="sources.html">źródła i licencje</a>. Stronę można przełączyć między polskim a angielskim.</p>`, en: `<summary>About the map</summary>
<h2>Map of Warsaw: districts, neighbourhoods and population</h2>
<p>An interactive map of Warsaw from open data. The city (about 1.86 million residents, GUS BDL) has 18 districts: Bemowo, Białołęka, Bielany, Mokotów, Ochota, Praga-Południe, Praga-Północ, Rembertów, Targówek, Ursus, Ursynów, Wawer, Wesoła, Wilanów, Wola, Włochy, Śródmieście and Żoliborz. The map shows district population, density, housing, unemployment, green space, schools, stops, 38 metro stations, bridges, landmarks and neighbourhoods.</p>
<p>The data comes from OpenStreetMap and public sources; see <a href="sources.html">sources and licences</a>. The page switches between Polish and English.</p>` };
function applyLang() {
  document.documentElement.lang = lang; const t = T(); $("#about").innerHTML = ABOUT[lang];
  document.querySelectorAll("[data-i]").forEach((e) => { if (t[e.dataset.i]) e.textContent = t[e.dataset.i]; });
  document.querySelectorAll("[data-l]").forEach((e) => (e.textContent = t.layer[e.dataset.l]));
  [...$("#lens").options].forEach((o) => (o.textContent = t.lenses[o.value])); $("#lens").value = state.lens;
  $("#lang").textContent = lang === "pl" ? "EN" : "PL"; $("#q").placeholder = t.search; legend(); showDetail(); dirty = true;
}
function legend() {
  const rng = lensRange(), el = $("#legend");
  if (!rng) { el.innerHTML = `<span>${T().pick}</span>`; return; }
  const u = T().units[state.lens], d = state.lens === "dw" || state.lens === "green" || state.lens === "unemp" || state.lens === "schools" ? 1 : 0;
  el.innerHTML = `<div class="lr"><span>${nf(rng[0], d)}</span><span>${u}</span><span>${nf(rng[1], d)}</span></div><div class="bar"></div>`;
}
function search() {
  const q = $("#q").value.trim().toLowerCase(), ul = $("#results"); ul.innerHTML = ""; if (q.length < 2) return;
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l");
  const nq = norm(q), out = [];
  for (const d of M.districts) out.push([d.name, T().district, { t: "district", o: d }]);
  for (const l of M.landmarks) out.push([lang === "pl" ? l.pl : l.en, T().landmark, { t: "landmark", o: l }]);
  for (const b of M.bridges) out.push([b.name, T().bridge, { t: "bridge", o: b }]);
  for (const p of M.places) out.push([p.name, p.d, { t: "place", o: p }]);
  for (const [n, k, h] of out.filter((x) => norm(x[0]).includes(nq)).slice(0, 12)) { const li = document.createElement("li"); li.innerHTML = `<span></span><small></small>`; li.firstChild.textContent = n; li.lastChild.textContent = k; li.onclick = () => select(h, true); ul.appendChild(li); }
}

// ---------- detail panels
const SVG = {
  district: '<svg viewBox="0 0 32 32"><path d="M4 8l8-4 16 2 0 18-10 6-14-6z" fill="none" stroke="#ffd400" stroke-width="2"/><path d="M12 4l6 10 10-8M18 14l0 16" fill="none" stroke="#19f3ff" stroke-width="1.5"/></svg>',
  default: '<svg viewBox="0 0 32 32"><path d="M16 3l11 13-11 13L5 16z" fill="none" stroke="#ffd400" stroke-width="2"/><circle cx="16" cy="16" r="3" fill="#19f3ff"/></svg>',
};
const ICON_OF = { district: "district", place: "place", bridge: "most", metro: "metro" };
function iconHtml(name) { return iconImg[name] ? `<img src="art/icons/${name}.png" alt="">` : SVG[name] || SVG.default; }
function rankBlock(label, key, d, unit, dec = 0, city) {
  const vals = M.districts.map((x) => key(x)); const v = key(d), mn = Math.min(...vals), mx = Math.max(...vals);
  const rank = vals.filter((x) => x > v).length + 1, t = T().k;
  const pos = ((v - mn) / (mx - mn || 1)) * 100, cm = city != null ? Math.max(0, Math.min(100, ((city - mn) / (mx - mn || 1)) * 100)) : null;
  return `<div class="k">${label}</div><div class="v">${nf(v, dec)} ${unit}<em>#${rank}/18</em></div><div class="meter"><i style="width:${pos}%"></i>${cm != null ? `<b style="left:${cm}%" title="${T().city}"></b>` : ""}</div>`;
}
function showDetail() {
  const R = $("#right"), D = $("#detail"), t = T(), k = t.k; R.hidden = false;
  const h = state.sel; R.classList.toggle("city", !h); document.body.classList.toggle("has-sel", !!h);
  $("#ro-sel").textContent = h ? "> " + (h.o.name || (lang === "pl" ? h.o.pl : h.o.en)).toUpperCase() : "";
  if (!h) { // city overview
    const b = M.bdl, yr = (o) => Object.keys(o.values).sort().pop();
    const row = (o, d = 0, extra = "") => `<div class="k">${esc(lang === "pl" ? o.pl : o.en)} <small>(${esc(yr(o))})</small></div><div class="v">${nf(o.values[yr(o)], d)} ${esc(o.unit)}${extra}</div>`;
    D.innerHTML = `<div class="dh"><div class="ico">${iconHtml("district")}</div><div><div class="kind">${t.city}</div><h2>${t.cityTitle}</h2></div></div>
      <div class="big">${nf(b.population.values[yr(b.population)])}<small> ${t.units.pop}</small></div>
      <div class="rows">${row(b.density)}${row(b.wage, 0)}${row(b.unemployment, 1)}${row(b.postwork, 1)}${row(b.firms, 0)}
      <div class="k">${k.schools}</div><div class="v">${nf(M.totals.schools)}</div><div class="k">${k.bus} / ${k.tram}</div><div class="v">${nf(M.totals.bus)} / ${nf(M.totals.tram)}</div><div class="k">${k.metro}</div><div class="v">${nf(M.totals.metro)}</div></div>
      <div class="note">${t.cityNote}</div><div class="note">${t.pick}</div>`;
    return;
  }
  if (h.t === "district") {
    const d = h.o, c = M.city2021, hd = (a) => nf(a, 0);
    D.innerHTML = `<div class="dh"><div class="ico">${iconHtml("district")}</div><div><div class="kind">${t.district}</div><h2>${esc(d.name)}</h2></div></div>
      <div class="big">${nf(d.pop)}<small> ${t.units.pop}</small></div>
      <div class="rows">
      <div class="k">${k.area}</div><div class="v">${nf(d.area_km2, 1)} km²</div>
      ${rankBlock(k.density, (x) => x.density, d, t.units.density)}
      ${rankBlock(k.dep, (x) => x.dep, d, "", 0, c.dep)}
      ${rankBlock(k.green, (x) => x.green_m2_pp, d, "m²", 1, c.green)}
      <div class="k">${k.park}</div><div class="v">${nf(d.park_pct, 1)} %</div>
      <div class="k">${k.built}</div><div class="v">${nf(d.built_pct, 1)} %</div>
      ${rankBlock(k.unk, (x) => x.unemp_per_1000, d, "‰", 1, c.unk)}
      <div class="k">${k.unemp}</div><div class="v">${nf(d.unemployed)}</div>
      ${rankBlock(k.jobs, (x) => x.jobs_per_1000, d, "‰", 0, c.jobs)}
      ${rankBlock(k.dwl + " (" + k.dwk + ")", (x) => x.dw_per_1000, d, "‰", 1, c.dwpk)}
      <div class="k">${k.dwl}</div><div class="v">${nf(d.dwellings)}</div>
      ${rankBlock(k.m2, (x) => x.avg_m2, d, "m²", 1, c.m2)}
      <div class="k">${k.schools}</div><div class="v">${nf(d.schools)}</div>
      <div class="k">${k.bus} / ${k.tram}</div><div class="v">${nf(d.bus_stops)} / ${nf(d.tram_stops)}</div>
      <div class="k">${k.metro}</div><div class="v">${nf(d.metro)}</div></div>
      <div class="note">${t.noteDist}</div>`;
  } else if (h.t === "place") {
    const p = h.o;
    D.innerHTML = `<div class="dh"><div class="ico">${iconHtml("place")}</div><div><div class="kind">${t.place}</div><h2>${esc(p.name)}</h2></div></div>
      <div class="rows"><div class="k">${k.dist}</div><div class="v">${esc(p.d)}</div><div class="k">${k.kind}</div><div class="v">${esc(t.pk[p.kind] || p.kind)}</div>
      <div class="k">${k.s800}</div><div class="v">${nf(p.schools_800)}</div><div class="k">${k.st400}</div><div class="v">${nf(p.stops_400)}</div>
      <div class="k">${k.metrod}</div><div class="v">${p.metro_m == null ? "–" : nf(p.metro_m) + " m"}</div><div class="k">${k.parkd}</div><div class="v">${p.park_m == null ? "–" : nf(p.park_m) + " m"}</div>
      <div class="k">${k.coords}</div><div class="v">${esc(p.lat)}, ${esc(p.lon)}</div></div><div class="note">${t.notePlace}</div>`;
  } else if (h.t === "landmark") {
    const l = h.o;
    D.innerHTML = `<div class="dh"><div class="ico">${iconHtml(l.icon)}</div><div><div class="kind">${t.landmark}</div><h2>${esc(lang === "pl" ? l.pl : l.en)}</h2></div></div>
      <p class="txt">${esc(lang === "pl" ? l.text_pl : l.text_en)}</p>
      <div class="rows"><div class="k">${k.dist}</div><div class="v">${esc(l.district)}</div><div class="k">${k.coords}</div><div class="v">${esc(l.lat)}, ${esc(l.lon)}</div></div>
      <div class="note"><span class="tag ok">${l.verified ? "OSM ✓" : "~"}</span>${l.verified ? t.verified : t.fallback}${l.osm ? " · " + esc(l.osm) : ""}</div>`;
  } else if (h.t === "bridge") {
    const b = h.o;
    D.innerHTML = `<div class="dh"><div class="ico">${iconHtml("most")}</div><div><div class="kind">${t.bridge}</div><h2>${esc(b.name)}</h2></div></div>
      <div class="rows"><div class="k">${k.length}</div><div class="v">${nf(b.length_m)} m</div><div class="k">${k.coords}</div><div class="v">${esc(b.lat)}, ${esc(b.lon)}</div></div>`;
  } else {
    const m = h.o;
    D.innerHTML = `<div class="dh"><div class="ico">${iconHtml("metro")}</div><div><div class="kind">${t.metro}</div><h2>${esc(m.name)}</h2></div></div>
      <div class="rows"><div class="k">${k.dist}</div><div class="v">${esc(m.d)}</div><div class="k">${k.coords}</div><div class="v">${esc(m.lat)}, ${esc(m.lon)}</div></div>`;
  }
}
window.__app = { focus: (x, y, sc) => { state.s = sc; state.ox = (W - 380) / 2 + 20 - x * sc; state.oy = H / 2 - y * sc; dirty = true; }, state, select: (t, id) => { const set = { district: M.districts, landmark: M.landmarks, place: M.places }[t]; const o = set.find((x) => (x.id === id || x.name === id)); select({ t, o }, true); }, errors: [] };
init();
