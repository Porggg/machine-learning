/* Chapitre 10 — outils communs : MDP finis (noyau p(s', r | s, a)), évaluation exacte d'une politique, q à partir de v,
   opérateur d'optimalité de Bellman, le robot recycleur (Sutton & Barto ex. 3.7) et le gridworld 5×5 (ex. 3.8). */
(function (ML) {
  'use strict';
  const M = ML.math, C = M.C;

  // Un MDP fini : S (noms des états), A (noms des actions), acts[s] (actions disponibles en s, indices dans A),
  // T[s][a] = liste de transitions [s', r, p] (seulement si a ∈ A(s)), d0 (loi initiale).
  const pNext = (m, s, a) => { const v = M.zeros(m.S.length); m.T[s][a].forEach(([s2, , p]) => { v[s2] += p; }); return v; };
  const rSA = (m, s, a) => M.sum(m.T[s][a].map(([, r, p]) => r * p));
  const rSAS = (m, s, a, s2) => { const tr = m.T[s][a].filter(t => t[0] === s2), ps = M.sum(tr.map(t => t[2])); return ps > 0 ? M.sum(tr.map(t => t[1] * t[2])) / ps : null; };
  // politique : pi[s][a] (probabilité, 0 si a ∉ A(s))
  const Ppi = (m, pi) => m.S.map((_, s) => { const row = M.zeros(m.S.length); m.acts[s].forEach(a => { if (pi[s][a]) pNext(m, s, a).forEach((p, s2) => { row[s2] += pi[s][a] * p; }); }); return row; });
  const rPi = (m, pi) => m.S.map((_, s) => M.sum(m.acts[s].map(a => (pi[s][a] ? pi[s][a] * rSA(m, s, a) : 0))));
  // v_π exact : (I − γ P_π) v = r_π  (inversible pour γ < 1)
  const evalPi = (m, pi, g) => { const P = Ppi(m, pi), n = m.S.length, A = M.mat(n, n, (i, j) => (i === j ? 1 : 0) - g * P[i][j]); return M.solve(A, rPi(m, pi)); };
  // q(s, a) = Σ_{s', r} p(s', r | s, a) [r + γ v(s')]
  const qOf = (m, v, g) => m.S.map((_, s) => m.A.map((_, a) => (m.T[s][a] ? M.sum(m.T[s][a].map(([s2, r, p]) => p * (r + g * v[s2]))) : null)));
  const bellman = (m, v, g) => qOf(m, v, g).map((q, s) => Math.max(...m.acts[s].map(a => q[a])));
  const vstar = (m, g, tol = 1e-11) => { let v = M.zeros(m.S.length); for (let k = 0; k < 20000; k++) { const w = bellman(m, v, g), d = Math.max(...w.map((x, i) => Math.abs(x - v[i]))); v = w; if (d < tol) break; } return v; };
  const greedy = (m, q, s, tol = 1e-9) => { const mx = Math.max(...m.acts[s].map(a => q[s][a])); return m.acts[s].filter(a => q[s][a] >= mx - tol); };
  const greedyPi = (m, q) => m.S.map((_, s) => { const G = greedy(m, q, s), row = M.zeros(m.A.length); G.forEach(a => { row[a] = 1 / G.length; }); return row; });
  const detPi = (m, choice) => m.S.map((_, s) => { const row = M.zeros(m.A.length); row[choice[s]] = 1; return row; });
  const unifPi = m => m.S.map((_, s) => { const row = M.zeros(m.A.length); m.acts[s].forEach(a => { row[a] = 1 / m.acts[s].length; }); return row; });
  const sampleA = (m, pi, s, R) => { let u = R.u(), last = m.acts[s][0]; for (const a of m.acts[s]) { if (!pi[s][a]) continue; last = a; u -= pi[s][a]; if (u < 0) return a; } return last; };
  const step = (m, s, a, R) => { let u = R.u(); const tr = m.T[s][a]; for (const t of tr) { u -= t[2]; if (u < 0) return t; } return tr[tr.length - 1]; };

  // ------------------------------------------------------------ robot recycleur (S&B ex. 3.7)
  // états 0 = high, 1 = low ; actions 0 = search, 1 = wait, 2 = recharge (seulement en low)
  const ROBOT0 = { alpha: 0.8, beta: 0.4, rs: 2, rw: 1, rescue: -3 };
  const robot = (q = ROBOT0) => ({
    S: ['high', 'low'], A: ['search', 'wait', 'recharge'], acts: [[0, 1], [0, 1, 2]], d0: [1, 0],
    T: [
      [[[0, q.rs, q.alpha], [1, q.rs, 1 - q.alpha]], [[0, q.rw, 1]], null],
      [[[1, q.rs, q.beta], [0, q.rescue, 1 - q.beta]], [[1, q.rw, 1]], [[0, 0, 1]]],
    ].map(row => row.map(tr => (tr ? tr.filter(t => t[2] > 0) : tr))),
  });
  const SN = ['\\text{high}', '\\text{low}'], AN = ['\\text{search}', '\\text{wait}', '\\text{recharge}'];
  // les 6 politiques déterministes : [action en high, action en low]
  const ROBOT_DET = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]];
  const AL = ['s', 'w', 'r'];
  const detName = c => `\\pi_{${AL[c[0]]}${AL[c[1]]}}`;

  // dessin du graphe du robot (à la Sutton & Barto, fig. 3.3) dans un Plot2D [-4.4, 4.4] × [-2.5, 2.5]
  const POS = { s: [[-2.3, 0], [2.3, 0]], n: { '0,0': [-0.55, 1.6], '0,1': [-3.7, -1.55], '1,0': [0.55, -1.6], '1,1': [3.7, 1.55], '1,2': [0, 0] } };
  const RS = 0.55;
  const bez = (a, c, b, t) => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
  const curve = (p, a, b, bend, s, rA, rB) => {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = [b[0] - a[0], b[1] - a[1]], c = [mid[0] - bend * d[1], mid[1] + bend * d[0]];
    const pts = M.linspace(0, 1, 80).map(t => bez(a, c, b, t)).filter(q => Math.hypot(q[0] - a[0], q[1] - a[1]) > rA && Math.hypot(q[0] - b[0], q[1] - b[1]) > rB);
    if (pts.length < 3) return bez(a, c, b, 0.5);
    p.polyline(pts, s);
    if (s.head !== false) { const q1 = pts[pts.length - 1], q0 = pts[Math.max(0, pts.length - 6)]; p.arrow(q0[0], q0[1], q1[0], q1[1], { color: s.color, width: s.width, head: 10, alpha: s.alpha }); }
    return bez(a, c, b, 0.5);
  };
  // hl = { s, a, s2 } : mise en évidence ; lab : 'pr' (p et r) | 'none'
  const drawRobot = (p, m, o = {}) => {
    const hl = o.hl || {}, lab = o.lab ?? 'pr';
    const BEND = { '0,0>0': -0.35, '0,0>1': 0.25, '0,1>0': 0.45, '1,0>1': -0.35, '1,0>0': 0.25, '1,1>1': 0.45, '1,2>0': 0 };
    m.S.forEach((_, s) => m.acts[s].forEach(a => {
      const key = s + ',' + a, nd = POS.n[key], st = POS.s[s], on = hl.s === s && hl.a === a, dim = hl.s != null && !on;
      const col = on ? C.red : '#9aa4ad';
      curve(p, st, nd, key === '1,2' ? 0 : 0.12 * (a === 1 ? -1 : 1), { color: col, width: on ? 3 : 1.6, alpha: dim ? 0.35 : 1, head: false }, RS, 0);
      p.point(nd[0], nd[1], { color: on ? C.red : '#e6e6e6', r: on ? 7 : 5.5, stroke: '#000' });
      const off = key === '1,2' ? [0, 0.32] : [nd[0] < 0 ? -0.1 : 0.1, nd[1] > 0 ? 0.3 : -0.3];
      p.tex('an' + key, nd[0] + off[0], nd[1] + off[1], AN[a], { color: on ? C.red : '#bbb', size: 12, alpha: dim ? 0.45 : 1 });
      m.T[s][a].forEach(([s2, r, pr], j) => {
        const ek = key + '>' + s2, onE = on && (hl.s2 == null || hl.s2 === s2), colE = onE ? C.blue : '#6f8592';
        const mid = curve(p, nd, POS.s[s2], BEND[ek] ?? 0.2, { color: colE, width: onE ? 2.8 : 1.4, alpha: dim ? 0.3 : 1 }, 0.08, RS + 0.04);
        if (lab === 'pr') p.tex('el' + ek + j, mid[0], mid[1], `${M.fmt(pr, 2).replace(/\.?0+$/, '')},\\ ${r > 0 ? '+' : ''}${r}`, { color: onE ? C.blue : '#9fb3bf', size: 11.5, alpha: dim ? 0.4 : 1, dy: -10 });
      });
    }));
    m.S.forEach((_, s) => {
      const [x, y] = POS.s[s], on = o.cur === s;
      p.circle(x, y, RS, { color: on ? C.yellow : '#ddd', width: on ? 3.5 : 2, fillArea: on ? C.yellow : '#222', fillAlpha: on ? 0.25 : 0.6 });
      p.tex('sn' + s, x, y, SN[s], { color: on ? C.yellow : '#fff', size: 15 });
    });
  };

  // ------------------------------------------------------------ gridworld 5×5 (S&B ex. 3.8)
  // état i = 5·ligne + colonne (ligne 0 en haut) ; actions 0 ↑, 1 ↓, 2 →, 3 ← ; sortir de la grille : rester, −1 ;
  // depuis A = (0,1) : vers A' = (4,1), +10 ; depuis B = (0,3) : vers B' = (2,3), +5.
  const GA = 1, GA2 = 21, GB = 3, GB2 = 13;
  const DIRS = [[-1, 0], [1, 0], [0, 1], [0, -1]], ARR = ['↑', '↓', '→', '←'], ATEX = ['\\uparrow', '\\downarrow', '\\rightarrow', '\\leftarrow'];
  const grid = () => {
    const S = M.range(25).map(i => `(${Math.floor(i / 5)},${i % 5})`), T = [];
    for (let i = 0; i < 25; i++) {
      const r0 = Math.floor(i / 5), c0 = i % 5;
      T.push(DIRS.map(([dr, dc]) => {
        if (i === GA) return [[GA2, 10, 1]];
        if (i === GB) return [[GB2, 5, 1]];
        const r = r0 + dr, c = c0 + dc;
        return r < 0 || r > 4 || c < 0 || c > 4 ? [[i, -1, 1]] : [[5 * r + c, 0, 1]];
      }));
    }
    return { S, A: ['↑', '↓', '→', '←'], acts: M.range(25).map(() => [0, 1, 2, 3]), T, d0: M.zeros(25).map((_, i) => (i === 12 ? 1 : 0)) };
  };
  const cell = i => [i % 5, 4 - Math.floor(i / 5)]; // coin bas-gauche de la case dans [0,5]²
  const valColor = (v, sc) => M.divRgb(M.clamp(v / sc, -1, 1)).map(x => Math.round(x * 0.55));
  // dessin : valeurs (couleur + nombre), flèches de politique, cases spéciales
  const drawGrid = (p, o) => {
    const sc = o.scale || Math.max(1e-9, ...o.v.map(Math.abs));
    for (let i = 0; i < 25; i++) {
      const [x, y] = cell(i);
      if (o.q) { // 4 triangles par case, couleur = q(s, a)
        const cx = x + 0.5, cy = y + 0.5, tri = [[[x, y + 1], [x + 1, y + 1]], [[x + 1, y], [x, y]], [[x + 1, y + 1], [x + 1, y]], [[x, y], [x, y + 1]]];
        tri.forEach((e, a) => { const c = valColor(o.q[i][a], sc); p.poly([[cx, cy], e[0], e[1]], { color: '#000', width: 0.6, fill: `rgb(${c.join(',')})`, fillAlpha: 1 }); });
        if (o.pi) tri.forEach((e, a) => { if (o.pi[i][a] > 1e-9) { const sh = q2 => [cx + 0.86 * (q2[0] - cx), cy + 0.86 * (q2[1] - cy)]; p.poly([[cx, cy], sh(e[0]), sh(e[1])], { color: '#fff', width: 2, fill: '#fff', fillAlpha: 0.12 }); } });
        if (o.nums !== false) [[0, 0.3], [0, -0.3], [0.3, 0], [-0.3, 0]].forEach(([dx, dy], a) => p.text(cx + dx, cy + dy, o.q[i][a].toFixed(1), { size: 9.5, color: '#eee' }));
      } else {
        const c = valColor(o.v[i], sc);
        p.rect(x, y, x + 1, y + 1, { color: '#000', width: 1, fill: `rgb(${c.join(',')})`, fillAlpha: 1 });
        if (o.nums !== false) p.text(x + 0.5, y + (o.pi ? 0.22 : 0.5), o.v[i].toFixed(1), { size: 13, color: '#fff' });
      }
      if (o.pi && !o.q) DIRS.forEach(([dr, dc], a) => { const w = o.pi[i][a]; if (w > 1e-9) { const L = 0.1 + 0.26 * w, cx = x + 0.5, cy = y + (o.q ? 0.5 : 0.58); p.arrow(cx, cy, cx + dc * L, cy - dr * L, { color: o.arrowColor || '#fff', width: 1.6, head: 6, alpha: 0.9 }); } });
    }
    for (let k = 0; k <= 5; k++) { p.seg(k, 0, k, 5, { color: '#000', width: 2 }); p.seg(0, k, 5, k, { color: '#000', width: 2 }); }
    if (o.special !== false) {
      [[GA, 'A'], [GA2, "A'"], [GB, 'B'], [GB2, "B'"]].forEach(([i, n]) => { const [x, y] = cell(i); p.text(x + 0.12, y + 0.86, n, { size: 11, color: C.yellow, align: 'left' }); });
      const a = cell(GA), a2 = cell(GA2), b = cell(GB), b2 = cell(GB2);
      curve(p, [a[0] + 0.62, a[1] + 0.35], [a2[0] + 0.62, a2[1] + 0.75], -0.12, { color: C.yellow, width: 1.4, alpha: 0.55, dash: [4, 3] }, 0, 0);
      curve(p, [b[0] + 0.62, b[1] + 0.35], [b2[0] + 0.62, b2[1] + 0.75], -0.25, { color: C.gold, width: 1.4, alpha: 0.55, dash: [4, 3] }, 0, 0);
    }
    if (o.sel != null) { const [x, y] = cell(o.sel); p.rect(x + 0.03, y + 0.03, x + 0.97, y + 0.97, { color: C.yellow, width: 3 }); }
  };
  const cellAt = (x, y) => (x >= 0 && x < 5 && y >= 0 && y < 5 ? 5 * (4 - Math.floor(y)) + Math.floor(x) : null);

  ML.rl = { pNext, rSA, rSAS, Ppi, rPi, evalPi, qOf, bellman, vstar, greedy, greedyPi, detPi, unifPi, sampleA, step,
    ROBOT0, robot, SN, AN, ROBOT_DET, detName, drawRobot, curve,
    GA, GA2, GB, GB2, DIRS, ARR, ATEX, grid, cell, cellAt, drawGrid, valColor };
})(window.ML);
