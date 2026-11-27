/* Chapitres 11–12 — outils communs : gridworlds génériques (4×4 épisodique de S&B ex. 4.1, 5×5 de S&B ex. 3.8,
   grilles avec précipice pour Monte Carlo), balayages d'évaluation et d'itération de la valeur, amélioration gloutonne,
   évaluation exacte (système linéaire sur les états non terminaux), dessin d'une grille quelconque.
   S'appuie sur ML.rl (js/rl/r0-common.js). */
(function (ML) {
  'use strict';
  const M = ML.math, C = M.C, R = ML.rl;
  const DIRS = R.DIRS; // 0 ↑, 1 ↓, 2 →, 3 ←

  // ------------------------------------------------------------ construction d'une grille
  // o : { key, rows, cols, step (récompense par pas), goals: {i: bonus}, pits: {i: bonus}, walls: [i], slip, start, gamma }
  // Entrer dans un but / un trou termine l'épisode (état terminal absorbant, valeur 0) et rapporte step + bonus.
  // slip : avec probabilité slip, la direction est tirée uniformément parmi les 4 (glissade).
  const gridEnv = o => {
    const rows = o.rows, cols = o.cols, n = rows * cols, goals = o.goals || {}, pits = o.pits || {}, walls = new Set(o.walls || []);
    const term = M.range(n).map(i => i in goals || i in pits), step = o.step ?? -1, slip = o.slip || 0;
    const move = (i, d) => {
      const r = Math.floor(i / cols) + DIRS[d][0], c = i % cols + DIRS[d][1], j = r * cols + c;
      return r < 0 || r >= rows || c < 0 || c >= cols || walls.has(j) ? i : j;
    };
    const T = M.range(n).map(i => DIRS.map((_, a) => {
      if (term[i] || walls.has(i)) return [[i, 0, 1]];
      const out = new Map();
      DIRS.forEach((__, d) => {
        const pr = (d === a ? 1 - slip : 0) + slip / 4; if (pr <= 0) return;
        const j = move(i, d), r = step + (j in goals ? goals[j] : 0) + (j in pits ? pits[j] : 0), k = j + '|' + r;
        out.set(k, [j, r, (out.has(k) ? out.get(k)[2] : 0) + pr]);
      });
      return [...out.values()];
    }));
    const live = M.range(n).filter(i => !term[i] && !walls.has(i));
    const d0 = M.zeros(n); if (o.start != null) d0[o.start] = 1; else live.forEach(i => { d0[i] = 1 / live.length; });
    return Object.assign({ rows, cols, term, walls, live, lab: o.lab || {}, goals, pits, start: o.start, gamma: o.gamma ?? 1, tele: [] },
      { key: o.key, name: o.name, m: { S: M.range(n).map(String), A: ['↑', '↓', '→', '←'], acts: M.range(n).map(() => [0, 1, 2, 3]), T, d0 } });
  };
  // S&B ex. 4.1 : 4×4, coins (0,0) et (3,3) terminaux, −1 par pas, γ = 1
  const grid44 = () => gridEnv({ key: 'g44', name: '4×4 épisodique (S&B ex. 4.1)', rows: 4, cols: 4, step: -1, goals: { 0: 0, 15: 0 }, gamma: 1 });
  // S&B ex. 3.8 : 5×5 continue, A → A' (+10), B → B' (+5), bord −1 (celui du chapitre 10)
  const grid55 = () => {
    const n = 25, m = R.grid();
    return { key: 'g55', name: '5×5 continue (S&B ex. 3.8)', rows: 5, cols: 5, term: M.zeros(n).map(() => false), walls: new Set(), live: M.range(n), m, gamma: 0.9,
      lab: { [R.GA]: 'A', [R.GA2]: "A'", [R.GB]: 'B', [R.GB2]: "B'" }, tele: [[R.GA, R.GA2, C.yellow], [R.GB, R.GB2, C.gold]], goals: {}, pits: {} };
  };

  // ------------------------------------------------------------ calculs
  const qsa = (env, V, g, s, a) => { let q = 0; for (const [s2, r, p] of env.m.T[s][a]) q += p * (r + g * V[s2]); return q; };
  const qAll = (env, V, g) => env.m.S.map((_, s) => [0, 1, 2, 3].map(a => qsa(env, V, g, s, a)));
  // un balayage d'évaluation (in-place : on lit les valeurs déjà mises à jour)
  const evalSweep = (env, pi, V, g, inplace) => {
    const W = inplace ? V : V.slice(); let delta = 0;
    for (const s of env.live) {
      let v = 0; for (const a of env.m.acts[s]) if (pi[s][a]) v += pi[s][a] * qsa(env, inplace ? W : V, g, s, a);
      delta = Math.max(delta, Math.abs(v - V[s])); W[s] = v;
    }
    return { V: W, delta };
  };
  const viSweep = (env, V, g, inplace) => {
    const W = inplace ? V : V.slice(); let delta = 0;
    for (const s of env.live) {
      let v = -Infinity; for (const a of env.m.acts[s]) v = Math.max(v, qsa(env, inplace ? W : V, g, s, a));
      delta = Math.max(delta, Math.abs(v - V[s])); W[s] = v;
    }
    return { V: W, delta };
  };
  // v_π exact : (I − γ P_NN) v_N = r_N sur les états non terminaux N ; null si la politique est impropre (γ = 1, singulier)
  const exactV = (env, pi, g) => {
    const N = env.live, idx = new Map(N.map((s, k) => [s, k])), n = N.length;
    const A = M.mat(n, n, (i, j) => (i === j ? 1 : 0)), b = M.zeros(n);
    N.forEach((s, i) => env.m.acts[s].forEach(a => {
      if (!pi[s][a]) return;
      env.m.T[s][a].forEach(([s2, r, p]) => { b[i] += pi[s][a] * p * r; if (idx.has(s2)) A[i][idx.get(s2)] -= g * pi[s][a] * p; });
    }));
    const x = M.solve(A, b); if (!x || x.some(v => !isFinite(v) || Math.abs(v) > 1e7)) return null;
    const V = M.zeros(env.m.S.length); N.forEach((s, i) => { V[s] = x[i]; }); return V;
  };
  const vstar = (env, g, tol = 1e-10) => { let V = M.zeros(env.m.S.length); for (let k = 0; k < 20000; k++) { const r = viSweep(env, V, g, false); V = r.V; if (r.delta < tol) break; } return V; };
  // action gloutonne ; en cas d'égalité, on garde l'action précédente si elle est parmi les meilleures (départage cohérent)
  const greedyAct = (env, V, g, s, prev) => {
    const q = [0, 1, 2, 3].map(a => qsa(env, V, g, s, a)), mx = Math.max(...q), best = [0, 1, 2, 3].filter(a => q[a] >= mx - 1e-9);
    return prev != null && best.includes(prev) ? prev : best[0];
  };
  const greedyAll = (env, V, g, tol = 1e-9) => env.m.S.map((_, s) => { const q = [0, 1, 2, 3].map(a => qsa(env, V, g, s, a)), mx = Math.max(...q), b = [0, 1, 2, 3].filter(a => q[a] >= mx - tol); return [0, 1, 2, 3].map(a => (b.includes(a) ? 1 / b.length : 0)); });
  const detPi = acts => acts.map(a => [0, 1, 2, 3].map(b => (b === a ? 1 : 0)));
  const unifPi = env => env.m.S.map(() => [0.25, 0.25, 0.25, 0.25]);
  const supDist = (u, v, env) => Math.max(0, ...env.live.map(s => Math.abs(u[s] - v[s])));

  // ------------------------------------------------------------ dessin
  // repère : la case (r, c) occupe [c, c+1] × [rows−1−r, rows−r]
  const cellXY = (env, i) => [i % env.cols, env.rows - 1 - Math.floor(i / env.cols)];
  const cellAt = (env, x, y) => (x >= 0 && x < env.cols && y >= 0 && y < env.rows ? env.cols * (env.rows - 1 - Math.floor(y)) + Math.floor(x) : null);
  const lims = env => ({ xlim: [-0.05, env.cols + 0.05], ylim: [-0.05, env.rows + 0.05], equal: true, grid: false, axes: false, pad: [6, 6, 6, 6] });
  // o : { v, pi, q, sel, nums, scale, dec, path, arrowColor, hl: {i: couleur} }
  const fx = (x, d) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d);
  const draw = (p, env, o = {}) => {
    const n = env.m.S.length, sc = o.scale || Math.max(1e-9, ...env.live.map(s => Math.abs(o.v ? o.v[s] : 0))), dec = o.dec ?? 1;
    const fs = Math.max(8, Math.min(13, 0.3 * p.scaleX));
    for (let i = 0; i < n; i++) {
      const [x, y] = cellXY(env, i);
      if (env.walls.has(i)) { p.rect(x, y, x + 1, y + 1, { color: '#000', width: 1, fill: '#555', fillAlpha: 1 }); continue; }
      if (env.term[i]) {
        const pit = i in env.pits, fill = pit ? '#5a1d1d' : env.goals[i] > 0 ? '#1d4a2a' : '#2b2b2b';
        p.rect(x, y, x + 1, y + 1, { color: '#000', width: 1, fill, fillAlpha: 1 });
        p.text(x + 0.5, y + 0.5, pit ? `${env.pits[i] > 0 ? '+' : ''}${env.pits[i]}` : env.goals[i] ? `+${env.goals[i]}` : 'fin', { size: fs, color: pit ? C.red : env.goals[i] > 0 ? C.green : '#999' });
        continue;
      }
      if (o.q) {
        const cx = x + 0.5, cy = y + 0.5, tri = [[[x, y + 1], [x + 1, y + 1]], [[x + 1, y], [x, y]], [[x + 1, y + 1], [x + 1, y]], [[x, y], [x, y + 1]]];
        tri.forEach((e, a) => { const c = R.valColor(o.q[i][a], o.qscale || sc); p.poly([[cx, cy], e[0], e[1]], { color: '#000', width: 0.6, fill: `rgb(${c.join(',')})`, fillAlpha: 1 }); });
        if (o.nums !== false) [[0, 0.32], [0, -0.32], [0.3, 0], [-0.3, 0]].forEach(([dx, dy], a) => p.text(cx + dx, cy + dy, fx(o.q[i][a], dec), { size: fs * 0.72, color: '#eee' }));
      } else {
        const c = o.v ? R.valColor(o.v[i], sc) : [20, 20, 20];
        p.rect(x, y, x + 1, y + 1, { color: '#000', width: 1, fill: `rgb(${c.join(',')})`, fillAlpha: 1 });
        if (o.v && o.nums !== false) p.text(x + 0.5, y + (o.pi ? 0.19 : 0.5), fx(o.v[i], dec), { size: fs, color: '#fff' });
      }
      if (o.pi) DIRS.forEach(([dr, dc], a) => {
        const w = o.pi[i][a]; if (w <= 1e-9) return;
        const L = o.q ? 0.36 : 0.1 + 0.18 * Math.min(1, w), cx = x + 0.5, cy = y + (o.q ? 0.5 : 0.64);
        p.arrow(cx, cy, cx + dc * L, cy - dr * L, { color: o.arrowColor || '#fff', width: 1.7, head: 6, alpha: o.q ? 0.95 : 0.4 + 0.6 * w });
      });
    }
    for (let k = 0; k <= env.cols; k++) p.seg(k, 0, k, env.rows, { color: '#2c2c2c', width: 2 });
    for (let k = 0; k <= env.rows; k++) p.seg(0, k, env.cols, k, { color: '#2c2c2c', width: 2 });
    Object.entries(env.lab).forEach(([i, t]) => { const [x, y] = cellXY(env, +i); p.text(x + 0.1, y + 0.86, t, { size: 11, color: C.yellow, align: 'left' }); });
    if (env.start != null && !o.noStart) { const [x, y] = cellXY(env, env.start); p.text(x + 0.1, y + 0.12, 'départ', { size: 9.5, color: '#bbb', align: 'left' }); }
    env.tele.forEach(([a, b, col]) => { const A = cellXY(env, a), B = cellXY(env, b); R.curve(p, [A[0] + 0.62, A[1] + 0.35], [B[0] + 0.62, B[1] + 0.75], -0.14, { color: col, width: 1.4, alpha: 0.55, dash: [4, 3] }, 0, 0); });
    if (o.path && o.path.length > 1) p.polyline(o.path.map(i => { const [x, y] = cellXY(env, i); return [x + 0.5, y + 0.5]; }), { color: o.pathColor || C.green, width: 2, alpha: 0.85 });
    if (o.hl) Object.entries(o.hl).forEach(([i, col]) => { const [x, y] = cellXY(env, +i); p.rect(x + 0.05, y + 0.05, x + 0.95, y + 0.95, { color: col, width: 2.5 }); });
    if (o.sel != null) { const [x, y] = cellXY(env, o.sel); p.rect(x + 0.03, y + 0.03, x + 0.97, y + 0.97, { color: C.yellow, width: 3 }); }
  };
  // courbes en échelle log10 : tickFmt pour l'axe y
  const logFmt = (v, ax) => (ax === 'y' ? (Math.abs(v - Math.round(v)) < 1e-6 ? (Math.round(v) >= -2 && Math.round(v) <= 3 ? String(+(10 ** Math.round(v)).toPrecision(1)) : '1e' + Math.round(v)) : '') : String(Math.round(v)));
  const lg = x => Math.log10(Math.max(1e-14, x));
  const cellName = (env, i) => `(${Math.floor(i / env.cols) + 1},${i % env.cols + 1})`;

  ML.dp = { gridEnv, grid44, grid55, qsa, qAll, evalSweep, viSweep, exactV, vstar, greedyAct, greedyAll, detPi, unifPi, supDist, cellXY, cellAt, lims, draw, logFmt, lg, cellName };
})(window.ML);
