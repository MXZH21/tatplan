{
const $ = i => document.getElementById(i);
const VERSION = "1.5", VERSION_DATE = "26. Dezember 2026"; // bei jedem Update erhöhen
const LVN = ["Leicht", "Mittel", "Schwer", "Meister"], LVT = ["4 Verdächtige", "5 Verdächtige", "6 Verdächtige", "7 Verdächtige"];
const pad = x => String(x).padStart(2, "0"), day = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const mmss = s => s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}`;
const svg = (inner, c = "") => `<svg class="${c}" viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;
let tab = 0, view = "home", place = -1, sel = 0, mode = 0, hist = [], busy = false, touched = false;
let S = {t: 0, cur: null, solved: {}, dots: true};

/* Speicher: sofort im Browser, dazu ein privates Dokument je Person in der Datenbank */
const LS = "tatplan";
let ref = null, writing = false, again = false, timer;
const merge = o => { if (!o || typeof o !== "object") return; S.solved = {...(o.solved || {}), ...S.solved}; if ((o.t || 0) > S.t && !touched) { S.t = o.t; S.cur = o.cur || null; S.dots = o.dots !== false; } if (S.cur && S.cur.P?.v !== 2) S.cur = null; };
try { merge(JSON.parse(localStorage.getItem(LS))); } catch {}
function save() {
  touched = true; S.t = Date.now();
  try { localStorage.setItem(LS, JSON.stringify(S)); } catch {}
  clearTimeout(timer); timer = setTimeout(push, 1500);
}
async function push() {
  if (!ref) return; if (writing) { again = true; return; }
  writing = true;
  try { await ref.set(JSON.parse(JSON.stringify(S))); $("status").textContent = ""; }
  catch (e) { if (["invalid_argument", "revoked", "not_granted"].includes(e.code)) ref = null; $("status").textContent = "Dein Stand ist gerade nur auf diesem Gerät gespeichert."; }
  writing = false; if (again) { again = false; push(); }
}
async function cloud() {
  try {
    const [db, user] = await Promise.all([window.claude?.use?.("db"), window.claude?.use?.("user")]);
    const id = db && user && await user.id(); if (!id) return;
    const r = db.doc("data/users/" + id + "/stand"), snap = await r.get();
    if (snap.metadata?.fromCache && !snap.exists) return;
    const had = Object.keys(S.solved).length; if (snap.exists) merge(JSON.parse(JSON.stringify(snap.data())));
    ref = r; if (touched || had) push();
    if (view === "home") draw();
  } catch {}
}

/* Aussagen und Texte */
const P = () => S.cur.P, PL = () => PLACES[S.cur.pl], V = () => S.cur.P.n - 1, isV = p => S.cur && +p === V();
const nm = p => isV(p) ? "Das Opfer" : WHO[p][0], fc = p => isV(p) ? VICTIM : face(p);
// Letztes freies Feld, sobald alle Verdächtigen stehen: null = noch offen, -1 = geht nicht auf
function spot() {
  const g = S.cur, n = P().n, cs = Object.values(g.place); if (cs.length < n - 1) return null;
  const all = [...Array(n).keys()], r = all.filter(i => !cs.some(c => Math.floor(c / n) === i)), k = all.filter(i => !cs.some(c => c % n === i));
  if (r.length !== 1 || k.length !== 1) return -1; const c = r[0] * n + k[0]; return P().obj[c] == null ? c : -1;
}
const num = v => v === 1 ? "eine" : "zwei";
function say(k) {
  const L = PL(), q = k.q != null ? nm(k.q) : "", room = v => L.r[P().names[v]][1], a = Math.abs(k.v), row = a === 1 ? "Reihe" : "Reihen", col = a === 1 ? "Spalte" : "Spalten";
  return "Ich " + {
    room: () => `war ${room(k.v)}.`, notroom: () => `war nicht ${room(k.v)}.`,
    obj: () => `stand direkt neben ${OBJ[L.o[k.v]][0]}.`, notobj: () => `stand nicht neben ${OBJ[L.o[k.v]][0]}.`,
    row: () => `war in der ${k.v + 1}. Reihe von oben.`, col: () => `war in der ${k.v + 1}. Spalte von links.`,
    edge: () => "stand ganz am Rand des Plans.", above: () => `war weiter ${k.v > 0 ? "oben" : "unten"} als ${q}.`, left: () => `war weiter ${k.v > 0 ? "links" : "rechts"} als ${q}.`,
    rows: () => `stand genau ${num(a)} ${row} ${k.v > 0 ? "über" : "unter"} ${q}.`, cols: () => `stand genau ${num(a)} ${col} ${k.v > 0 ? "links" : "rechts"} von ${q}.`,
    same: () => `war im selben Raum wie ${q}.`, alone: () => "war allein in meinem Raum.", notalone: () => "war nicht allein in meinem Raum."
  }[k.t]();
}
const says = p => P().clues.filter(k => k.p === p).map(say);
function because(w) {
  const [t, a, f] = w.split(":");
  if (t === "clue") { const k = P().clues[+a]; return `${nm(k.p)} sagt: „${say(k)}“`; }
  if (t === "line") return `In der Reihe und Spalte von ${nm(+a)} darf sonst niemand stehen.`;
  if (t === "row") return `Für die ${+a + 1}. Reihe kommt sonst niemand infrage.`;
  if (t === "col") return `Für die ${+a + 1}. Spalte kommt sonst niemand infrage.`;
  if (t === "target") return "Beim Opfer war genau eine Person im Raum.";
  const g = a.split(",").map(x => nm(+x)); return `${g.slice(0, -1).join(", ")} und ${g.at(-1)} belegen zusammen ${g.length === 2 ? "zwei" : "drei"} ${f === "0" ? "Reihen" : "Spalten"} ganz.`;
}

/* Fälle */
let worker;
function make(lv, seed) {
  return new Promise(res => {
    const plain = () => setTimeout(() => res(Engine.make(lv, seed)), 60);
    try { worker?.terminate(); worker = new Worker("engine.js"); worker.onmessage = e => res(e.data); worker.onerror = plain; worker.postMessage({lv, seed}); } catch { plain(); }
  });
}
async function start(lv, seed, pl, daily) {
  if (busy) return; busy = true;
  sheet(`<div class="pic">${scene(pl)}</div><h2>${PLACES[pl].n}</h2><p class="soft">Der Tatort wird abgesperrt …</p>`, true);
  const p = await make(lv, seed); busy = false;
  S.cur = {P: p, pl, lv, seed, daily: daily || "", place: {}, x: [], n: {}, secs: 0, hints: 0, errs: 0, story: seed % 3};
  sel = 0; mode = 0; hist = []; view = "game"; save(); draw(); scrollTo(0, 0);
  sheet(`<div class="pic">${scene(pl, sleuth)}</div><h2>${PL().n}</h2><p>${PL().s[S.cur.story]}</p><p class="soft" style="margin-top:12px">${p.n - 1} Verdächtige, alle sagen die Wahrheit. Finde heraus, wo das Opfer lag und wer mit ihm allein im Raum war.</p><button class="main" data-do="close">Ermittlung starten</button>`);
}
const dailySeed = d => +d.replaceAll("-", "");
const dailyPl = d => Math.floor(Engine.rng(dailySeed(d))() * 6);
const dailyLv = d => [0, 1, 1, 2, 1, 2, 3][(new Date(d + "T12:00").getDay() + 6) % 7];
const newSeed = () => 1000 + Math.floor(Math.random() * 98999);

/* Ansichten */
const crew = n => `<span class="crew" aria-hidden="true">${Array.from({length: n}, (_, i) => svg(face(i))).join("")}</span>`;
const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const IC = {pin: "M12 21s-7-6.500-7-11.500a7 7 0 0 1 14 0C19 14.500 12 21 12 21zM12 7.500v4M10 9.500h4", pen: "M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19zM14 6.500l3.500 3.500", no: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM5.700 5.700l12.600 12.600", undo: "M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-3", bulb: "M9 18h6M10 21h4M8.500 15C5 12 5.500 3.500 12 3.500S19 12 15.500 15z", neu: "M19 8a8 8 0 1 0 1 6M20 3.500V8.500h-5"};
let fresh = -1, warn = "";
function home() {
  const d = day(), pl = dailyPl(d), lv = dailyLv(d), done = S.solved["d" + d], c = S.cur, running = c && !c.done;
  const cnt = l => Object.values(S.solved).filter(x => x[0] === l).length;
  return `<div class="hd"><h1>Tatplan</h1>${document.fullscreenEnabled && !matchMedia("(display-mode:standalone),(display-mode:fullscreen)").matches ? `<button data-do="full">${ic(document.fullscreenElement ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5")}${document.fullscreenElement ? "Beenden" : "Vollbild"}</button>` : ""}</div><button class="hero" data-do="daily">${scene(pl, sleuth)}<div><span><b>Fall des Tages</b>${PLACES[pl].n}, ${LVN[lv].toLowerCase()}</span><i>${done ? "Gelöst" : running && c.daily === d ? "Weiter" : "Lösen"}</i></div></button>
  ${running && c.daily !== d ? `<div class="grp" style="margin-top:14px"><button class="cell chev" data-do="resume">${svg(LOOT[PL().loot]).replace("<svg", '<svg width="44"')}<span>Weiter ermitteln<small>${PL().n}, ${LVN[c.lv].toLowerCase()}, ${Object.keys(c.place).length} von ${c.P.n - 1} platziert</small></span></button></div>` : ""}
  <div class="cap">Tatort</div><div class="pl" id="pl"><button data-pl="-1" aria-pressed="${place === -1}" style="background:radial-gradient(circle at 50% 40%,#8f8cff,#3a35ad 70%)"><svg class="scene" viewBox="0 0 136 172" aria-hidden="true"><g fill="#fff" opacity=".18">${[[22, 34, 20], [112, 30, 26], [20, 112, 24], [114, 104, 20]].map(([x, y, s]) => `<circle cx="${x}" cy="${y}" r="${s / 2}"/>`).join("")}</g><g transform="translate(24 24) scale(.9)"><path d="M50 8c22 0 32 14 32 26 0 18-22 20-24 38H42c0-26 20-26 20-38 0-6-5-9-12-9s-12 4-13 13H18C19 20 30 8 50 8z" fill="#fff"/><circle cx="50" cy="86" r="9" fill="#ffc83d"/></g></svg><span>Überraschung</span></button>${PLACES.map((x, i) => `<button data-pl="${i}" aria-pressed="${place === i}">${scene(i)}<span>${x.n}</span></button>`).join("")}</div>
  <div class="cap">Neuer Fall</div><div class="grp">${LVN.map((n, i) => `<button class="cell chev" data-lv="${i}"><span>${n}<small>${LVT[i]}${cnt(i) ? `, ${cnt(i)} gelöst` : ""}</small></span>${crew(4 + i)}</button>`).join("")}</div>`;
}
function file() {
  const all = Object.entries(S.solved), v = all.map(x => x[1]);
  let d = new Date(), run = 0; if (!S.solved["d" + day(d)]) d.setDate(d.getDate() - 1);
  while (S.solved["d" + day(d)]) { run++; d.setDate(d.getDate() - 1); }
  return `<h1>Akte</h1><div class="nums"><div><strong>${v.length}</strong>Fälle gelöst</div><div><strong>${v.filter(x => !x[3]).length}</strong>ohne Tipp</div><div><strong>${run}</strong>${run === 1 ? "Tag" : "Tage"} in Folge</div></div>
  <div class="cap">Bestzeiten</div><div class="grp">${LVN.map((n, i) => { const t = v.filter(x => x[0] === i).map(x => x[1]); return `<div class="cell"><span>${n}<small>${t.length ? t.length + " gelöst" : "Noch kein Fall gelöst"}</small></span><b>${t.length ? mmss(Math.min(...t)) : ""}</b></div>`; }).join("")}</div>
  <div class="cap">Tatorte</div><div class="got">${PLACES.map((x, i) => { const c = v.filter(y => y[4] === i).length; return `<div class="${c ? "" : "off"}">${scene(i)}<span>${x.n}<small>${c ? c + " gelöst" : "Noch offen"}</small></span></div>`; }).join("")}</div>
  <div class="cap">Zuletzt gelöst</div><div class="grp">${all.sort((a, b) => b[1][2] - a[1][2]).slice(0, 12).map(([, x]) => `<div class="cell">${svg(LOOT[PLACES[x[4]].loot]).replace("<svg", '<svg width="40"')}<span>${PLACES[x[4]].n}<small>${LVN[x[0]]}, ${new Date(x[2]).toLocaleDateString("de-DE", {day: "numeric", month: "long"})}</small></span><span style="flex:none">${mmss(x[1])}</span></div>`).join("") || `<div class="cell"><span class="soft">Hier landen deine gelösten Fälle.</span></div>`}</div><p class="foot">Dein Spielstand liegt nur auf diesem Gerät.</p>`;
}
const mini = (cells, extra = "") => `<svg viewBox="-3 -3 306 306" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(c => `<rect class="f${[0, 0, 1, 0, 1, 1, 2, 2, 2][c]}" x="${c % 3 * 100}" y="${Math.floor(c / 3) * 100}" width="100" height="100"/>`).join("")}<path class="thin" d="M100 0v300M200 0v300M0 100h300M0 200h300"/><path class="wall" fill="none" d="M0 0h300v300H0zM200 0v100h-100v100M0 200h300"/>${cells.map(([c, p]) => `<g transform="translate(${c % 3 * 100 + 12} ${Math.floor(c / 3) * 100 + 12}) scale(.76)">${p === 8 ? VICTIM : face(p)}</g>`).join("")}${extra}</svg>`;
const help = () => `<h1>So geht’s</h1>
  <div class="rule">${mini([[1, 0], [5, 1], [6, 2]])}<h2>Eine Person pro Reihe und Spalte</h2><p>Finde heraus, wo jeder Verdächtige zur Tatzeit stand. In jeder Reihe und in jeder Spalte ist genau eine Person, das Opfer zählt mit. Auf Gegenständen steht niemand.</p></div>
  <div class="rule">${mini([[1, 0]], `<g transform="translate(5 5) scale(.9)">${OBJ.pflanze[1]}</g>`)}<h2>Alle sagen die Wahrheit</h2><p>Tippe auf eine Person, um ihre Aussage zu lesen. „Direkt neben“ heißt: darüber, darunter, links oder rechts, und im selben Raum. „Am Rand“ meint die äußeren Felder des Plans.</p></div>
  <div class="rule">${mini([[1, 3], [8, 0], [3, 8]])}<h2>Das Opfer liegt auf dem letzten Feld</h2><p>Vom Opfer gibt es keine Aussage. Stehen alle Verdächtigen, bleibt nur noch eine Reihe und eine Spalte frei. Wo sie sich treffen, lag das Opfer.</p></div>
  <div class="rule"><h2>Wer ist der Mörder?</h2><p>Der Mörder war mit dem Opfer allein im selben Raum. Im Bild oben ist es Doro. Schau nach, wer im Raum des Opfers steht, und benenne die Person.</p></div>
  <div class="rule"><h2>Notizen helfen</h2><p>Mit „Notiz“ merkst du dir mögliche Personen auf einem Feld, mit „Sperren“ streichst du es durch. Jeder Fall ist ohne Raten lösbar. Der Tipp zeigt dir den nächsten Schritt mit Begründung.</p></div>
  <p class="ver">Tatplan, Version ${VERSION}<br>${VERSION_DATE}</p>`;

function board() {
  const p = P(), c = S.cur, n = p.n, L = PL(), at = {}; for (const k in c.place) at[c.place[k]] = +k;
  const vc = spot();
  const rowOf = x => Math.floor(x / n), hitR = new Set(), hitC = new Set(); if (S.dots) for (const k in at) { hitR.add(rowOf(k)); hitC.add(k % n); }
  const fs = {5: 20, 6: 23, 7: 25, 8: 27}[n];
  let g = "", lab = "", walls = "", thin = "";
  for (let i = 0; i < n * n; i++) {
    const x = i % n * 100, y = rowOf(i) * 100, o = p.obj[i], r = p.room[i], who = at[i];
    let inn = `<rect class="fl f${r}" x="${x}" y="${y}" width="100" height="100"/><rect x="${x}" y="${y}" width="100" height="100" fill="url(#${floorOf(L.r[p.names[r]][0])})"/>`, t = `Reihe ${rowOf(i) + 1}, Spalte ${i % n + 1}, ${L.r[p.names[r]][0]}`;
    const art = (a, s, dx, dy) => `<g transform="translate(${x + dx} ${y + dy}) scale(${s})">${a}</g>`;
    const sh = `<ellipse cx="${x + 50}" cy="${y + 88}" rx="34" ry="8" fill="#1a1433" opacity=".24"/>`;
    if (vc >= 0 && p.room[i] === p.room[vc]) inn += `<rect x="${x}" y="${y}" width="100" height="100" fill="#ff3b48" opacity=".2"/>`;
    if (i === vc) { inn += sh + `<g class="${fresh >= 0 ? "pop" : ""}">${art(VICTIM, .86, 7, 11)}</g>`; t += ", hier lag das Opfer"; }
    else if (o != null) { inn += sh + art(OBJ[L.o[o]][1], .86, 7, 16); t += ", " + OBJ[L.o[o]][0]; }
    else if (who != null) { inn += sh + `<g class="${fresh === i ? "pop" : ""}"><circle cx="${x + 50}" cy="${y + 54}" r="42" style="fill:${who === sel ? "var(--acc)" : "#fff"}"/>${art(face(who), .76, 12, 16)}</g>`; t += ", " + nm(who); }
    else if (c.x.includes(i)) { inn += `<path class="no" d="M${x + 36} ${y + 42}l28 28m0-28l-28 28"/>`; t += ", gesperrt"; }
    else if (hitR.has(rowOf(i)) || hitC.has(i % n)) inn += `<circle class="dot" cx="${x + 50}" cy="${y + 56}" r="8"/>`;
    else if (c.n[i]?.length) { inn += c.n[i].map((q, j) => art(fc(q), .3, 3 + j % 3 * 32, 30 + Math.floor(j / 3) * 33)).join(""); t += ", Notiz: " + c.n[i].map(q => nm(q)).join(", "); }
    g += o == null ? `<g data-c="${i}" role="button" tabindex="0" aria-label="${t}">${inn}</g>` : `<g role="img" aria-label="${t}">${inn}</g>`;
    if (i % n < n - 1) (p.room[i + 1] !== r) ? walls += `M${x + 100} ${y}v100` : thin += `M${x + 100} ${y}v100`;
    if (rowOf(i) < n - 1) (p.room[i + n] !== r) ? walls += `M${x} ${y + 100}h100` : thin += `M${x} ${y + 100}h100`;
  }
  for (let r = 0; r < p.k; r++) { const cs = p.room.map((v, i) => v === r ? i : -1).filter(i => i >= 0), i = cs.find(i => p.obj[i] == null) ?? cs[0]; const nam = L.r[p.names[r]][0], w = nam.length * fs * .57 + 16, lx = Math.min(i % n * 100 + 7, n * 100 - w - 7); lab += `<rect class="pill" x="${lx}" y="${rowOf(i) * 100 + 7}" width="${w}" height="${fs + 9}" rx="${fs / 2 + 4}"/><text class="rl" text-anchor="middle" x="${lx + w / 2}" y="${rowOf(i) * 100 + fs + 7}" style="font-size:${fs}px">${nam}</text>`; }
  return `<svg id="board" viewBox="-10 -10 ${n * 100 + 20} ${n * 100 + 20}" role="group" aria-label="Grundriss">${PATTERNS}${g}<path class="thin" d="${thin}"/><path class="shade" fill="none" pointer-events="none" transform="translate(5 9)" d="${walls}"/><path class="wall" fill="none" pointer-events="none" d="${walls}M0 0h${n * 100}v${n * 100}H0z"/><path class="wall2" fill="none" pointer-events="none" transform="translate(-1.500 -2)" d="${walls}"/>${lab}</svg>`;
}
function game() {
  const c = S.cur, p = P(), L = PL(), all = Object.keys(c.place).length === p.n - 1, vc = spot();
  const found = vc == null ? "Fundort noch offen" : vc < 0 ? "Kein freies Feld übrig, da stimmt etwas nicht" : `Lag ${L.r[p.names[p.room[vc]]][1]}, ${Math.floor(vc / p.n) + 1}. Reihe, ${vc % p.n + 1}. Spalte`;
  return `<div class="top"><div class="back">${scene(c.pl, "", false)}</div><div class="bar"><button class="link" data-do="home"><svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2L2 10l8 8"/></svg>Fälle</button><div><b>${L.n}</b><span>${LVN[c.lv]}, ${c.daily ? "Fall des Tages" : "Fall " + c.seed}</span></div><span id="clock">${mmss(c.secs)}</span></div>
  ${board()}</div>
  <div class="tray" style="grid-template-columns:repeat(${p.n},minmax(0,1fr))">${p.sol.map((_, i) => `<button data-p="${i}" class="${(isV(i) ? vc >= 0 && vc != null : c.place[i] != null) ? "in" : ""}" aria-pressed="${sel === i}" aria-label="${nm(i)}${c.place[i] != null ? ", platziert" : ""}">${svg(fc(i))}</button>`).join("")}</div>
  <div class="say" style="--x:${(sel + .5) / p.n * 100}%" aria-live="polite"><b>${isV(sel) ? L.v[0] : nm(sel)}</b> <span class="soft">${isV(sel) ? "Opfer, " + L.v[1] : L.who[sel]}</span>${isV(sel) ? `<p>${found}.</p><p class="soft">Das Opfer lag auf dem letzten freien Feld, allein mit dem Mörder.</p>` : says(sel).map(t => `<p>„${t}“</p>`).join("")}${warn || vc === -1 ? `<p class="warn">${warn || "Für das Opfer bleibt kein freies Feld. Mindestens eine Person steht falsch."}</p>` : ""}</div>
  ${c.done ? `<button class="main" data-do="home" style="margin-top:12px">Fall gelöst, zurück zu den Fällen</button>` : `<div class="seg">${["Platzieren", "Notiz", "Sperren"].map((x, i) => `<button data-mode="${i}" aria-pressed="${mode === i}">${ic([IC.pin, IC.pen, IC.no][i])}${x}</button>`).join("")}</div>
  <div class="acts"><button data-do="undo" ${hist.length ? "" : "disabled"}>${ic(IC.undo)}Zurück</button><button data-do="hint">${ic(IC.bulb)}Tipp</button><button data-do="reset">${ic(IC.neu)}Neu</button></div>
  <button class="main" data-do="accuse" ${all && vc !== -1 ? "" : "disabled"}>${vc === -1 ? "Kein Platz fürs Opfer" : all ? "Mörder benennen" : `Noch ${p.n - 1 - Object.keys(c.place).length} zu platzieren`}</button>`}
  <div class="cap">Alle Aussagen</div><div class="grp">${p.sol.slice(0, -1).map((_, i) => `<button class="cell who ${c.place[i] != null ? "done" : ""}" data-p="${i}">${svg(face(i))}<span>${nm(i)}<small>${says(i).join(" ")}</small></span></button>`).join("")}</div>
  <div class="grp" style="margin-top:22px"><label class="cell" style="font-size:17px;font-weight:400"><span>Belegte Reihen und Spalten markieren</span><input type="checkbox" class="sw" id="dots" ${S.dots ? "checked" : ""}></label></div>
  <div class="cap">Der Fall</div><div class="grp"><div class="cell"><span>${L.s[c.story]} Der Mörder war mit dem Opfer allein im Raum.</span></div></div>`;
}
function draw() {
  const f = document.activeElement?.closest?.("[data-c]")?.dataset.c, sx = $("pl")?.scrollLeft;
  if (view === "game" && !S.cur) view = "home";
  document.body.classList.toggle("play", view === "game"); $("tabs").hidden = view === "game";
  $("app").innerHTML = view === "game" ? game() : [home, file, help][tab]();
  for (const b of $("tabs").children) b.setAttribute("aria-pressed", +b.dataset.tab === tab);
  fresh = -1; warn = "";
  if (sx && $("pl")) $("pl").scrollLeft = sx;
  if (f) document.querySelector(`[data-c="${f}"]`)?.focus({preventScroll: true});
}
function sheet(html, lock) { const d = $("dlg"); d.innerHTML = html; d.dataset.lock = lock ? "1" : ""; if (!d.open) d.showModal(); d.scrollTop = 0; }

/* Spielzüge */
const keep = () => { hist.push(JSON.stringify([S.cur.place, S.cur.x, S.cur.n])); if (hist.length > 200) hist.shift(); };
function put(p, c) { const g = S.cur; for (const k in g.place) if (g.place[k] === c) delete g.place[k]; g.place[p] = c; g.x = g.x.filter(i => i !== c); delete g.n[c]; fresh = c; }
function tap(c) {
  const g = S.cur; if (g.done || (mode === 0 && isV(sel))) return;
  const on = Object.keys(g.place).find(k => g.place[k] === c);
  if (on != null && (mode !== 0 || +on !== sel)) { sel = +on; return draw(); }
  if (mode === 0 && on == null) {
    // Je Reihe und Spalte nur eine Person, damit am Ende genau ein Feld fürs Opfer bleibt
    const n = P().n, other = Object.keys(g.place).filter(k => +k !== sel);
    const r = other.find(k => Math.floor(g.place[k] / n) === Math.floor(c / n)), s = other.find(k => g.place[k] % n === c % n);
    if (r != null || s != null) { warn = `Hier geht es nicht: ${[r != null && `In dieser Reihe steht schon ${nm(r)}`, s != null && `${r != null ? "in" : "In"} dieser Spalte steht schon ${nm(s)}`].filter(Boolean).join(", ")}.`; return draw(); }
  }
  keep();
  if (mode === 0) { if (on != null) delete g.place[sel]; else put(sel, c); }
  else if (mode === 1) { const a = g.n[c] || []; g.n[c] = a.includes(sel) ? a.filter(q => q !== sel) : [...a, sel].sort(); g.x = g.x.filter(i => i !== c); }
  else { g.x = g.x.includes(c) ? g.x.filter(i => i !== c) : [...g.x, c]; delete g.n[c]; }
  save(); draw();
}
function hint() {
  const g = S.cur, p = P(), bad = Object.keys(g.place).find(k => g.place[k] !== p.sol[k]);
  g.hints++; save();
  if (bad != null) { sel = +bad; draw(); return sheet(`${svg(face(+bad), "art")}<h2>${nm(+bad)} steht falsch</h2><p>Vergleiche den Platz noch einmal mit allen Aussagen.</p><button class="main" data-do="take" data-p="${bad}">Vom Plan nehmen</button><button class="link" data-do="close">Selbst nachsehen</button>`); }
  if (Object.keys(g.place).length === p.n - 1) return sheet(`${svg(VICTIM, "art")}<h2>Alle stehen richtig</h2><p>Schau, wer mit dem Opfer im selben Raum steht. Das ist der Mörder.</p><button class="main" data-do="close">Alles klar</button>`);
  const h = Engine.hint(p, g.place), w = [...new Set(h.why.map(because))]; sel = h.p; draw();
  sheet(`${svg(face(h.p), "art")}<h2>${nm(h.p)} hat nur noch einen Platz</h2><ul>${w.slice(0, 5).map(x => `<li>${x}</li>`).join("")}</ul><button class="main" data-do="close">Selbst finden</button><button class="link" data-do="fill" data-p="${h.p}" data-to="${h.c}">Platz zeigen</button>`);
}
function accuse() {
  const g = S.cur, p = P(), wrong = Object.keys(g.place).filter(k => g.place[k] !== p.sol[k]).length;
  if (wrong) { g.errs++; save(); return sheet(`${svg(VICTIM, "art")}<h2>Das passt noch nicht</h2><p>${wrong === 1 ? "Eine Person steht" : wrong + " Personen stehen"} am falschen Platz. Der Tipp zeigt dir, wo du ansetzen kannst.</p><button class="main" data-do="close">Weiter ermitteln</button>`); }
  sheet(`<h2>Wer ist der Mörder?</h2><p class="soft">${PL().v[0]} lag ${PL().r[p.names[p.target]][1]}. Wer war mit dabei?</p><div class="grp">${p.sol.slice(0, -1).map((_, i) => `<button class="cell chev" data-do="blame" data-p="${i}">${svg(face(i))}<span>${nm(i)}<small>${PL().who[i]}</small></span></button>`).join("")}</div><button class="link" data-do="close">Abbrechen</button>`);
}
function blame(i) {
  const g = S.cur, p = P(), L = PL();
  if (i !== p.culprit) { g.errs++; save(); return sheet(`${svg(face(i), "art")}<h2>${nm(i)} war es nicht</h2><p>${nm(i)} war ${L.r[p.names[p.room[p.sol[i]]]][1]}, nicht beim Opfer.</p><button class="main" data-do="accuse">Noch einmal überlegen</button>`); }
  g.done = true; const key = g.daily ? "d" + g.daily : g.lv + "-" + g.seed + "-" + g.pl, old = S.solved[key];
  if (!old) S.solved[key] = [g.lv, g.secs, Date.now(), g.hints, g.pl];
  save(); draw();
  sheet(`<div class="pic win">${scene(g.pl, "", false)}<svg class="mug" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="#fff"/><g transform="translate(4 4) scale(.92)">${face(i)}</g><path d="M17 17v66M33.500 6v88M50 2v96M66.500 6v88M83 17v66" stroke="#2b2742" stroke-width="4.500"/><circle cx="50" cy="50" r="48" fill="none" stroke="#2b2742" stroke-width="4"/></svg>${Array.from({length: 26}, (_, q) => `<i class="conf" style="left:${(q * 37) % 100}%;background:${COL[q % 8]};animation-delay:${q % 9 * .13}s"></i>`).join("")}<div class="stamp">Überführt</div></div><h2>${nm(i)} war es</h2><p>${L.e[g.story]}</p><div class="nums" style="margin-top:18px"><div><strong>${mmss(g.secs)}</strong>Zeit</div><div><strong>${g.hints}</strong>${g.hints === 1 ? "Tipp" : "Tipps"}</div><div><strong>${g.errs}</strong>${g.errs === 1 ? "Fehler" : "Fehler"}</div></div><button class="main" data-do="next">Nächster Fall</button><button class="link" data-do="home">Zurück zu den Fällen</button>`);
}
const ask = (t, b, act) => sheet(`<h2>${t}</h2><p>${b}</p><button class="main" ${act}>Neuen Fall starten</button><button class="link" data-do="close">Abbrechen</button>`);
const pick = () => place >= 0 ? place : Math.floor(Math.random() * 6);

document.addEventListener("click", e => {
  const b = e.target.closest("button,[data-c]"); if (!b) { if (e.target === $("dlg") && !$("dlg").dataset.lock) $("dlg").close(); return; }
  const d = b.dataset, g = S.cur, open = g && !g.done && Object.keys(g.place).length;
  if (d.c != null) return tap(+d.c);
  if (d.tab != null) { tab = +d.tab; draw(); return scrollTo(0, 0); }
  if (d.pl != null) { place = +d.pl; return draw(); }
  if (d.lv != null) return open ? ask("Laufenden Fall aufgeben?", "Dein begonnener Fall geht dabei verloren.", `data-do="go" data-l="${d.lv}"`) : start(+d.lv, newSeed(), pick());
  if (d.mode != null) { mode = +d.mode; return draw(); }
  const day0 = day(), goDaily = () => start(dailyLv(day0), dailySeed(day0), dailyPl(day0), day0);
  switch (d.do) {
    case "close": return $("dlg").close();
    case "go": return start(+d.l, newSeed(), pick());
    case "goDaily": return goDaily();
    case "daily":
      if (g?.daily === day0) { view = "game"; sel = 0; hist = []; draw(); return scrollTo(0, 0); }
      return open ? ask("Laufenden Fall aufgeben?", "Dein begonnener Fall geht dabei verloren.", `data-do="goDaily"`) : goDaily();
    case "resume": view = "game"; sel = 0; draw(); return scrollTo(0, 0);
    case "home": $("dlg").close(); view = "home"; tab = 0; save(); draw(); return scrollTo(0, 0);
    case "next": return start(g.lv, newSeed(), pick());
    case "undo": if (hist.length) { [g.place, g.x, g.n] = JSON.parse(hist.pop()); save(); draw(); } return;
    case "reset": if (Object.keys(g.place).length + g.x.length + Object.keys(g.n).length) { keep(); g.place = {}; g.x = []; g.n = {}; save(); draw(); } return;
    case "full": return void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => sheet(`<h2>Vollbild geht hier nicht</h2><p>Öffne Tatplan im Browser und versuche es dort noch einmal.</p><button class="main" data-do="close">Alles klar</button>`));
    case "hint": return hint();
    case "take": keep(); delete g.place[d.p]; save(); $("dlg").close(); return draw();
    case "fill": keep(); put(+d.p, +d.to); save(); $("dlg").close(); return draw();
    case "accuse": return accuse();
    case "blame": return blame(+d.p);
  }
  if (d.p != null) { sel = +d.p; draw(); if (b.classList.contains("who")) scrollTo({top: 0, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth"}); }
});
document.addEventListener("keydown", e => { const c = e.target.closest?.("[data-c]"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); tap(+c.dataset.c); } });
document.addEventListener("change", e => { if (e.target.id === "dots") { S.dots = e.target.checked; save(); draw(); } });
document.addEventListener("fullscreenchange", () => { if (view === "home") draw(); });
$("dlg").addEventListener("cancel", e => { if ($("dlg").dataset.lock) e.preventDefault(); });
setInterval(() => { if (view === "game" && S.cur && !S.cur.done && !document.hidden && !$("dlg").open) { S.cur.secs++; if ($("clock")) $("clock").textContent = mmss(S.cur.secs); if (S.cur.secs % 20 === 0) save(); } }, 1000);
addEventListener("pagehide", () => { if (touched) try { localStorage.setItem(LS, JSON.stringify(S)); } catch {} });
window.claude?.hot?.snapshot(() => ({S, tab, view, place, sel, mode, hist, touched}));
const go = s => { if (s?.S) ({S, tab, view, place, sel, mode, hist, touched} = s); draw(); cloud(); };
window.claude?.hot?.ready ? window.claude.hot.ready(go) : go(window.claude?.hot?.data);
}
