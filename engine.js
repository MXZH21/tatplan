// Erzeugt Fälle und löst sie mit reiner Logik. Ein Fall wird nur ausgegeben, wenn er ohne Raten aufgeht.
const Engine = (() => {
  const LV = [
    {n:5, rooms:4, obj:4, str:1, max:2, w:{room:5,obj:5,row:2,col:2,above:1,left:1,notroom:1,alone:1}},
    {n:6, rooms:5, obj:6, str:1, max:2, w:{room:3,obj:5,row:1,col:1,above:3,left:3,rows:2,cols:2,notobj:1,same:2,alone:2,edge:1}},
    {n:7, rooms:6, obj:8, str:2, max:2, w:{room:1.5,obj:4,above:3,left:3,rows:2,cols:2,notobj:2,same:3,alone:2,notalone:2,edge:2}},
    {n:8, rooms:7, obj:12, str:2, max:3, w:{room:.7,obj:4,above:3,left:3,rows:2,cols:2,notobj:2,same:3,alone:2,notalone:2,edge:2,notroom:1}}
  ];
  function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, R) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const near = (n, c) => { const r = Math.floor(c / n), k = c % n, o = []; if (r) o.push(c - n); if (r < n - 1) o.push(c + n); if (k) o.push(c - 1); if (k < n - 1) o.push(c + 1); return o; };

  function rooms(n, k, R) {
    for (;;) {
      const room = Array(n * n).fill(-1), seeds = shuffle([...room.keys()], R).slice(0, k), size = Array(k).fill(1);
      seeds.forEach((c, i) => room[c] = i);
      let left = n * n - k;
      while (left) {
        const opts = [];
        for (let c = 0; c < n * n; c++) if (room[c] >= 0) for (const d of near(n, c)) if (room[d] < 0) opts.push([size[room[c]] + R() * 3 - near(n, d).filter(x => room[x] === room[c]).length * 2.5, room[c], d]);
        opts.sort((a, b) => a[0] - b[0]);
        const [, i, d] = opts[0]; room[d] = i; size[i]++; left--;
      }
      if (Math.min(...size) >= 4) return room;
    }
  }

  // Stimmt eine Aussage, wenn die Person auf c steht (und q auf d)?
  const TWO = {above:1, left:1, rows:1, cols:1, same:1};
  function unary(P, k, c) {
    const n = P.n, r = Math.floor(c / n), s = c % n;
    const by = o => near(n, c).some(d => P.obj[d] === o && P.room[d] === P.room[c]);
    switch (k.t) {
      case "room": return P.room[c] === k.v;
      case "notroom": return P.room[c] !== k.v;
      case "obj": return by(k.v);
      case "notobj": return !by(k.v);
      case "row": return r === k.v;
      case "col": return s === k.v;
      case "edge": return r === 0 || s === 0 || r === n - 1 || s === n - 1;
    }
    return true;
  }
  function binary(P, k, c, d) {
    const n = P.n, dr = Math.floor(d / n) - Math.floor(c / n), ds = d % n - c % n;
    if (!dr || !ds) return false;
    switch (k.t) {
      case "above": return k.v > 0 ? dr > 0 : dr < 0;
      case "left": return k.v > 0 ? ds > 0 : ds < 0;
      case "rows": return dr === k.v;
      case "cols": return ds === k.v;
      case "same": return P.room[c] === P.room[d];
    }
    return true;
  }

  // Streicht Felder, bis nichts mehr folgt. onOne(p, cell, why) meldet jede Person, die feststeht.
  function solve(P, clues, start, str, onOne) {
    const n = P.n, N = n, S = n * n, V = n - 1;
    const dom = start || Array.from({length: N}, () => P.obj.map(o => o == null));
    const cnt = dom.map(d => d.filter(Boolean).length), why = dom.map(() => new Set()), told = cnt.map(x => x === 1);
    const list = Array(N).fill(null), only = Array(N).fill(-2);
    let changed = true, dead = false, stop = false;
    const kill = (p, c, w) => { if (dom[p][c]) { dom[p][c] = false; cnt[p]--; list[p] = null; only[p] = -2; why[p].add(w); changed = true; if (!cnt[p]) dead = true; if (cnt[p] === 1 && !told[p]) { told[p] = true; if (onOne && onOne(p, dom[p].indexOf(true), [...why[p]])) stop = true; } } };
    const cells = p => { if (list[p]) return list[p]; const o = []; for (let c = 0; c < S; c++) if (dom[p][c]) o.push(c); return list[p] = o; };
    const onlyRoom = p => { if (only[p] !== -2) return only[p]; let r = -1; for (const c of cells(p)) { if (r < 0) r = P.room[c]; else if (r !== P.room[c]) return only[p] = -1; } return only[p] = r; };
    const line = [c => Math.floor(c / n), c => c % n];
    while (changed && !dead && !stop) {
      changed = false;
      for (const k of clues) {
        const a = cells(k.p), w = "clue:" + clues.indexOf(k);
        if (TWO[k.t]) {
          const b = cells(k.q);
          for (const c of a) if (!b.some(d => binary(P, k, c, d))) kill(k.p, c, w);
          for (const d of b) if (!a.some(c => dom[k.p][c] && binary(P, k, c, d))) kill(k.q, d, w);
        } else if (k.t === "alone") {
          for (let q = 0; q < N; q++) if (q !== k.p) { const r = onlyRoom(q); if (r >= 0) for (const c of a) if (P.room[c] === r) kill(k.p, c, w); }
          const r = onlyRoom(k.p); if (r >= 0) for (let q = 0; q < N; q++) if (q !== k.p) for (const c of cells(q)) if (P.room[c] === r) kill(q, c, w);
        } else if (k.t === "notalone") {
          const ok = (c, q) => cells(q).some(d => P.room[d] === P.room[c] && line[0](c) !== line[0](d) && line[1](c) !== line[1](d));
          for (const c of a) { let any = false; for (let q = 0; q < N && !any; q++) any = q !== k.p && ok(c, q); if (!any) kill(k.p, c, w); }
          const r = onlyRoom(k.p);
          if (r >= 0) { const qs = []; for (let q = 0; q < N; q++) if (q !== k.p && cells(q).some(c => P.room[c] === r)) qs.push(q); if (qs.length === 1) for (const c of cells(qs[0])) if (P.room[c] !== r) kill(qs[0], c, w); }
        } else for (const c of a) if (!unary(P, k, c)) kill(k.p, c, w);
        if (dead || stop) return {dom, solved: false, dead};
      }
      for (let p = 0; p < N; p++) if (cnt[p] === 1) { const x = dom[p].indexOf(true); for (let q = 0; q < N; q++) if (q !== p) for (const c of cells(q)) if (line[0](c) === line[0](x) || line[1](c) === line[1](x)) kill(q, c, "line:" + p); }
      for (const f of [0, 1]) for (let i = 0; i < n; i++) { const ps = []; for (let p = 0; p < N; p++) if (cells(p).some(c => line[f](c) === i)) ps.push(p); if (!ps.length) dead = true; if (ps.length === 1) for (const c of cells(ps[0])) if (line[f](c) !== i) kill(ps[0], c, (f ? "col:" : "row:") + i); }
      // Beim Opfer war genau eine Person
      for (const c of cells(V)) {
        const r = P.room[c]; let sure = 0, may = false;
        for (let p = 0; p < V; p++) { if (onlyRoom(p) === r) sure++; if (!may && cells(p).some(x => P.room[x] === r && line[0](x) !== line[0](c) && line[1](x) !== line[1](c))) may = true; }
        if (sure > 1 || !may) kill(V, c, "target");
      }
      const T = onlyRoom(V);
      if (T >= 0) {
        const at = []; for (let p = 0; p < V; p++) if (cells(p).some(c => P.room[c] === T)) at.push(p);
        if (!at.length) dead = true;
        if (at.length === 1) for (const c of cells(at[0])) if (P.room[c] !== T) kill(at[0], c, "target");
        const sure = at.find(p => onlyRoom(p) === T);
        if (sure != null) for (const q of at) if (q !== sure) for (const c of cells(q)) if (P.room[c] === T) kill(q, c, "target");
      }
      if (str > 1 && !changed && !dead && !stop) for (const f of [0, 1]) {
        const L = dom.map((_, p) => cells(p).reduce((m, c) => m | 1 << line[f](c), 0)), bits = m => { let b = 0; for (; m; m &= m - 1) b++; return b; };
        const hit = (g, m) => { for (let q = 0; q < N; q++) if (!g.includes(q)) for (const c of cells(q)) if (m >> line[f](c) & 1) kill(q, c, "group:" + g.join(",") + ":" + f); };
        for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) { if (bits(L[a] | L[b]) === 2) hit([a, b], L[a] | L[b]); for (let c = b + 1; c < N; c++) if (bits(L[a] | L[b] | L[c]) === 3) hit([a, b, c], L[a] | L[b] | L[c]); }
      }
    }
    return {dom, dead, solved: !dead && cnt.every(x => x === 1)};
  }

  function facts(P, sol, p) {
    const n = P.n, V = n - 1, c = sol[p], r = Math.floor(c / n), s = c % n, out = [], add = (t, x) => out.push({p, t, ...x});
    add("room", {v: P.room[c]}); add("row", {v: r}); add("col", {v: s});
    for (let v = 0; v < P.k; v++) if (v !== P.room[c]) add("notroom", {v});
    for (let v = 0; v < 4; v++) { const k = {p, t: "obj", v}; if (unary(P, k, c)) out.push(k); else if (P.obj.includes(v)) add("notobj", {v}); }
    if (unary(P, {t: "edge"}, c)) add("edge", {});
    let mates = 0;
    for (let q = 0; q < V; q++) if (q !== p) {
      const dr = Math.floor(sol[q] / n) - r, ds = sol[q] % n - s;
      add("above", {q, v: Math.sign(dr)}); add("left", {q, v: Math.sign(ds)});
      if (Math.abs(dr) <= 2) add("rows", {q, v: dr}); if (Math.abs(ds) <= 2) add("cols", {q, v: ds});
      if (P.room[sol[q]] === P.room[c]) { mates++; add("same", {q}); }
    }
    if (P.room[sol[V]] !== P.room[c]) add(mates ? "notalone" : "alone", {});
    return out;
  }

  function make(lv, seed) {
    const L = LV[lv], n = L.n, R = rng(seed * 7 + lv * 1013);
    for (let tries = 1; ; tries++) {
      const room = rooms(n, L.rooms, R), names = shuffle([...Array(8).keys()], R).slice(0, L.rooms), obj = Array(n * n).fill(null);
      const cols = shuffle([...Array(n).keys()], R), sol = shuffle(cols.map((c, r) => r * n + c), R);
      const count = Array(L.rooms).fill(0); for (const c of sol) count[room[c]]++;
      const free = shuffle([...obj.keys()].filter(c => !sol.includes(c)), R);
      const V = n - 1, target = room[sol[V]]; if (count[target] !== 2) continue;
      free.slice(0, L.obj).forEach((c, i) => obj[c] = i % 4);
      if (room.some((_, i) => i < L.rooms && room.filter((r, c) => r === i && obj[c] == null).length < 2)) continue;
      const P = {n, k: L.rooms, room, names, obj, target, sol, v: 2, culprit: sol.findIndex(c => room[c] === target && c !== sol[V])};
      const pool = sol.slice(0, V).map((_, p) => facts(P, sol, p).filter(k => L.w[k.t]).map(k => { const m = ["above", "left", "rows", "cols"].includes(k.t) ? n / 2 : k.t.startsWith("not") && k.t !== "notalone" ? 4 : 1; return [Math.pow(R(), 1 / (L.w[k.t] / m)), k]; }).sort((a, b) => b[0] - a[0]).map(x => x[1]));
      // höchstens zwei direkte Raum-Aussagen
      let direct = 0, clues = [];
      const take = p => { while (pool[p].length) { const k = pool[p].shift(); if (k.t === "room" && direct >= 2) continue; if (clues.some(x => x.q === k.p && x.p === k.q && x.t === k.t) || clues.some(x => x.p === p && x.t === k.t)) continue; if (k.t === "room") direct++; clues.push(k); return true; } return false; };
      for (let p = 0; p < V; p++) { take(p); if (lv > 1) take(p); }
      let res = solve(P, clues, null, L.str);
      while (!res.solved) {
        const open = [...Array(V).keys()].filter(p => clues.filter(k => k.p === p).length < L.max && pool[p].length).sort((a, b) => res.dom[b].filter(Boolean).length - res.dom[a].filter(Boolean).length);
        if (!open.length || !take(open[0])) break;
        res = solve(P, clues, null, L.str);
      }
      if (!res.solved) continue;
      for (const k of shuffle([...clues], R)) { if (clues.filter(x => x.p === k.p).length < 2) continue; const less = clues.filter(x => x !== k); if (solve(P, less, null, L.str).solved) clues = less; }
      P.clues = clues.sort((a, b) => a.p - b.p); P.tries = tries; P.str = L.str; P.lv = lv; P.seed = seed;
      return P;
    }
  }
  // Nächster logischer Schritt, ausgehend von den richtig platzierten Personen
  function hint(P, place) {
    const dom = P.sol.map((c, p) => place[p] === c ? P.obj.map((_, i) => i === c) : P.obj.map(o => o == null));
    let out = null;
    solve(P, P.clues, dom, 2, (p, c, why) => { if (p === P.n - 1) return false; out = {p, c, why}; return true; });
    return out;
  }
  return {make, solve, hint, unary, binary, LV, rng};
})();
if (typeof module !== "undefined") module.exports = Engine;
if (typeof importScripts === "function") onmessage = e => postMessage(Engine.make(e.data.lv, e.data.seed));
