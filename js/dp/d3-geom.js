/* Chapitre 11 — géométrie des opérateurs de Bellman sur le robot recycleur (contraction en norme ∞)
   et le problème du parieur (S&B ex. 4.3) résolu par itération de la valeur. */
(function (ML) {
  'use strict';
  const M = ML.math, C = M.C, ui = ML.ui, R = ML.rl;
  const f2 = v => M.fmt(v, 2), f3 = v => M.fmt(v, 3);

  // ------------------------------------------------------------------ dp-contract
  ML.scene('dp-contract', host => {
    const W = ML.widget(host, {
      title: 'Les opérateurs de Bellman sont des contractions : $\\|Tu-Tv\\|_\\infty\\le\\gamma\\|u-v\\|_\\infty$ (robot recycleur, plan $(v(\\text{high}),v(\\text{low}))$)', tag: '2D',
      views: [{ name: 'p', label: 'itérés $v_0, v_1 = Tv_0, v_2, \\dots$ ; carrés : boules $\\|v-v^\\star\\|_\\infty\\le\\rho$ autour du point fixe ; $v_0$ se déplace à la souris', style: 'flex:1 1 62%;height:460px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#f4d345"></i>$v_*$ (point fixe de $T_*$)</span><span class="key"><i style="background:#fff"></i>$v_\\pi$ des 6 politiques déterministes</span><span class="key"><i style="background:#58c4dd"></i>itérés $v_k$</span><span class="key"><i style="background:#fc6255"></i>boule de rayon $\\|v_k-v^\\star\\|_\\infty$, puis $\\gamma$ fois plus petite</span><span class="key"><i style="background:#83c167"></i>itération de la politique : $v_{\\pi_0}, v_{\\pi_1},\\dots$</span>',
    });
    const st = { gam: 0.8, mode: 'vi', pol: 4, v0: [0, 0], k: 0, path: [], m: R.robot() };
    const P = new ML.Plot2D(W.views.p, { xlim: [-2, 12], ylim: [-2, 12], equal: true, xlabel: 'v(\\text{high})', ylabel: 'v(\\text{low})' });
    const Tpi = (v, pi) => { const q = R.qOf(st.m, v, st.gam); return st.m.S.map((_, s) => M.sum(st.m.acts[s].map(a => pi[s][a] * q[s][a]))); };
    const fixed = () => (st.mode === 'eval' ? R.evalPi(st.m, R.detPi(st.m, R.ROBOT_DET[st.pol]), st.gam) : R.vstar(st.m, st.gam));
    const Tmap = v => (st.mode === 'eval' ? Tpi(v, R.detPi(st.m, R.ROBOT_DET[st.pol])) : R.bellman(st.m, v, st.gam));
    const piPath = () => { // itération de la politique depuis la politique choisie
      let c = R.ROBOT_DET[st.pol].slice(); const out = [];
      for (let it = 0; it < 10; it++) {
        const v = R.evalPi(st.m, R.detPi(st.m, c), st.gam); out.push({ v, c: c.slice() });
        const q = R.qOf(st.m, v, st.gam), c2 = st.m.S.map((_, s) => { const g = R.greedy(st.m, q, s); return g.includes(c[s]) ? c[s] : g[0]; });
        if (c2.every((a, s) => a === c[s])) break; c = c2;
      }
      return out;
    };
    const recompute = () => {
      st.path = [st.v0.slice()]; for (let k = 0; k < st.k; k++) st.path.push(Tmap(st.path[k]));
      const det = R.ROBOT_DET.map(c => R.evalPi(st.m, R.detPi(st.m, c), st.gam)), pts = [...det, ...st.path, R.vstar(st.m, st.gam)];
      const xs = pts.map(v => v[0]), ys = pts.map(v => v[1]), lo = Math.min(...xs, ...ys, 0) - 1, hi = Math.max(...xs, ...ys) + 1;
      P.setLimits([lo, hi], [lo, hi]); upd();
    };
    P.addDraggable({ get: () => st.v0, set: (x, y) => { st.v0 = [x, y]; recompute(); }, r: 16 });
    P.onDraw = p => {
      const fx = fixed(), vs = R.vstar(st.m, st.gam);
      R.ROBOT_DET.forEach((c, k) => { const v = R.evalPi(st.m, R.detPi(st.m, c), st.gam); p.point(v[0], v[1], { shape: 'square', color: st.mode === 'eval' && k === st.pol ? C.red : '#fff', r: 4.5, stroke: '#000' }); p.tex('d' + k, v[0], v[1], R.detName(c), { color: '#ccc', size: 12, dx: 12, dy: -10, anchor: 'left' }); });
      if (st.mode === 'pi') {
        const pp = piPath(); p.polyline(pp.map(x => x.v), { color: C.green, width: 2.5 });
        pp.forEach((x, i) => { p.point(x.v[0], x.v[1], { color: C.green, r: 6 }); p.tex('pp' + i, x.v[0], x.v[1], `v_{\\pi_${i}}`, { color: C.green, size: 13, dx: -16, dy: 14 }); });
      } else {
        const k = st.path.length - 1, rho = Math.max(...st.path[k].map((x, i) => Math.abs(x - fx[i])));
        [rho, st.gam * rho].forEach((r, j) => p.rect(fx[0] - r, fx[1] - r, fx[0] + r, fx[1] + r, { color: C.red, width: j ? 1.2 : 2, dash: j ? [5, 4] : [], fill: C.red, fillAlpha: j ? 0.03 : 0.07 }));
        p.polyline(st.path, { color: C.blue, width: 1.6, alpha: 0.8 });
        st.path.forEach((v, i) => p.point(v[0], v[1], { color: i === 0 ? '#fff' : C.blue, r: i === 0 ? 7 : 4.5, stroke: i === 0 ? '#000' : null }));
        p.tex('v0', st.v0[0], st.v0[1], 'v_0', { color: '#fff', size: 14, dx: -14, dy: 14 });
        if (st.mode === 'eval') p.point(fx[0], fx[1], { color: C.red, r: 6, shape: 'diamond' });
      }
      p.point(vs[0], vs[1], { color: C.yellow, r: 7, glow: true }); p.tex('vs', vs[0], vs[1], 'v_*', { color: C.yellow, size: 15, dx: 16, dy: 14 });
    };
    const c = W.controls;
    ui.select(c, { label: 'ce qu\'on itère', value: st.mode, options: [['vi', 'itération de la valeur : v ← T_* v (max)'], ['eval', 'évaluation : v ← T_π v (π fixée)'], ['pi', 'itération de la politique (points v_π successifs)']], onChange: v => { st.mode = v; recompute(); } });
    ui.select(c, { label: 'politique évaluée, ou politique de départ', value: String(st.pol), options: R.ROBOT_DET.map((cc, k) => [String(k), `π_${['s', 'w', 'r'][cc[0]]}${['s', 'w', 'r'][cc[1]]} : high → ${R.AN[cc[0]].replace(/\\text\{|\}/g, '')}, low → ${R.AN[cc[1]].replace(/\\text\{|\}/g, '')}`]), onChange: v => { st.pol = +v; recompute(); } });
    ui.slider(c, { label: 'facteur $\\gamma$', min: 0.3, max: 0.95, step: 0.05, value: st.gam, onInput: v => { st.gam = v; recompute(); } });
    ui.player(c, { speed: 1.5, step: () => { st.k++; recompute(); return st.k < 60; }, reset: () => { st.k = 0; recompute(); } });
    const ro = ui.readout(c);
    function upd() {
      if (st.mode === 'pi') {
        const pp = piPath();
        ro.set(`Itération de la politique depuis $${R.detName(R.ROBOT_DET[st.pol])}$ : ${pp.map((x, i) => `$${R.detName(x.c)}$ → $(${f2(x.v[0])},\\ ${f2(x.v[1])})$`).join(' ; ')}<br>Terminé en <b>${pp.length - 1}</b> amélioration(s).<br><span class="c-dim">Chaque point domine le précédent dans les deux coordonnées (théorème d'amélioration) : le chemin vert monte et va vers la droite, jusqu'à $v_*$. Il n'y a que 6 politiques déterministes : au plus 5 améliorations.</span>`);
      } else {
        const fx = fixed(), errs = st.path.map(v => Math.max(...v.map((x, i) => Math.abs(x - fx[i])))), k = errs.length - 1;
        const ratio = k ? errs[k] / Math.max(1e-12, errs[k - 1]) : null;
        ro.set(`$k = ${k}$ · $v_k = (${f2(st.path[k][0])},\\ ${f2(st.path[k][1])})$ · point fixe $${st.mode === 'eval' ? 'v_\\pi' : 'v_*'} = (${f2(fx[0])},\\ ${f2(fx[1])})$<br>$\\|v_k-v^\\star\\|_\\infty = ${f3(errs[k])}$${ratio != null ? ` ; rapport au pas précédent ${f3(ratio)} $\\le\\gamma = ${f2(st.gam)}$` : ''}<br><span class="c-dim">Déplace $v_0$ : quel que soit le départ, les itérés entrent dans des carrés de plus en plus petits (facteur $\\gamma$) autour du même point. C'est l'argument du point fixe de Banach : existence, unicité et convergence d'un coup. Le carré est la boule de la norme $\\|\\cdot\\|_\\infty$, celle où l'opérateur contracte.</span>`);
      }
      P.request();
    }
    recompute();
  });

  // ------------------------------------------------------------------ dp-gambler
  ML.scene('dp-gambler', host => {
    const W = ML.widget(host, {
      title: 'Le problème du parieur (S&B ex. 4.3) : itération de la valeur sur 99 états', tag: 'MDP',
      views: [{ name: 'v', label: 'estimations de la valeur $v_k(s)$ = probabilité de gagner depuis le capital $s$ (balayages 1, 2, 3 en gris, $k$ courant en bleu)', style: 'flex:1 1 100%;height:260px' },
        { name: 'p', label: 'politique gloutonne : mise $a$ en fonction du capital (jaune : plus petite mise optimale ; points gris : autres mises à égalité)', style: 'flex:1 1 100%;height:230px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#58c4dd"></i>$v_k$</span><span class="key"><i style="background:#888"></i>premiers balayages</span><span class="key"><i style="background:#f4d345"></i>mise gloutonne</span>',
    });
    const st = { ph: 0.4, V: null, k: 0, first: [], delta: null, hover: null };
    const P = new ML.Plot2D(W.views.v, { xlim: [0, 100], ylim: [-0.05, 1.05], gridStep: [25, 0.25], xlabel: 's' });
    const Q = new ML.Plot2D(W.views.p, { xlim: [0, 100], ylim: [0, 52], gridStep: [25, 10], xlabel: 's' });
    const qOf = (V, s, a) => st.ph * V[s + a] + (1 - st.ph) * V[s - a];
    const reset = () => { st.V = M.zeros(101); st.V[100] = 1; st.k = 0; st.first = []; st.delta = null; upd(); };
    const sweep = () => {
      let d = 0;
      for (let s = 1; s < 100; s++) { let b = 0; for (let a = 1; a <= Math.min(s, 100 - s); a++) b = Math.max(b, qOf(st.V, s, a)); d = Math.max(d, Math.abs(b - st.V[s])); st.V[s] = b; }
      st.k++; st.delta = d; if (st.k <= 3) st.first.push(st.V.slice()); if (!st.quiet) upd(); return d > 1e-12 && st.k < 2000;
    };
    const stakes = s => { const q = []; for (let a = 1; a <= Math.min(s, 100 - s); a++) q.push(qOf(st.V, s, a)); const mx = Math.max(...q); return q.map((v, i) => (v >= mx - 1e-9 ? i + 1 : null)).filter(Boolean); };
    P.onDraw = p => {
      st.first.forEach((V, i) => p.polyline(M.range(101).map(s => [s, V[s]]), { color: '#888', width: 1.2, alpha: 0.5 + 0.15 * i }));
      p.polyline(M.range(101).map(s => [s, st.V[s]]), { color: C.blue, width: 2.5 });
      if (st.hover != null) p.vline(st.hover, { color: C.yellow, width: 1, dash: [3, 3] });
    };
    Q.onDraw = p => {
      for (let s = 1; s < 100; s++) { const A = stakes(s); A.slice(1).forEach(a => p.point(s, a, { color: '#777', r: 1.6 })); p.rect(s - 0.4, 0, s + 0.4, A[0], { color: C.yellow, width: 0, fill: C.yellow, fillAlpha: 0.75, stroke: false }); }
      if (st.hover != null) p.vline(st.hover, { color: C.yellow, width: 1, dash: [3, 3] });
    };
    const hov = x => { st.hover = x == null ? null : M.clamp(Math.round(x), 1, 99); upd(); };
    P.onMove = hov; Q.onMove = hov;
    const c = W.controls;
    ui.slider(c, { label: 'probabilité $p_h$ que la pièce tombe sur face', min: 0.1, max: 0.6, step: 0.05, value: st.ph, onInput: v => { st.ph = v; reset(); } });
    ui.player(c, { speed: 2, step: sweep, reset });
    ui.buttons(c, [{ label: 'jusqu\'à $\\Delta\\lt10^{-10}$', onClick: () => { st.quiet = true; let n = 0; while (n++ < 3000 && sweep() && st.delta >= 1e-10); st.quiet = false; upd(); } }]);
    const ro = ui.readout(c);
    function upd() {
      const s = st.hover ?? 50, A = stakes(s);
      ro.set(`Balayage $k = ${st.k}$${st.delta != null ? ` · $\\Delta_k = ${M.fmt(st.delta, 3)}$` : ''}<br>Capital $s = ${s}$ : $v_k(s) = ${f3(st.V[s])}$ ; mise(s) gloutonne(s) : ${A.slice(0, 8).join(', ')}${A.length > 8 ? '…' : ''}<br><span class="c-dim">États : le capital $s\\in\\{1,\\dots,99\\}$ ; actions : la mise $a\\in\\{1,\\dots,\\min(s,100-s)\\}$ ; avec probabilité $p_h$ on gagne $a$, sinon on le perd. Récompense +1 seulement en atteignant 100, $\\gamma = 1$ : $v_*(s)$ est la probabilité de gagner. Avec $p_h\\lt\\frac12$, le jeu est défavorable : mieux vaut peu de paris, gros (tout miser à 50). Avec $p_h\\gt\\frac12$, miser 1 à chaque fois est optimal. Plusieurs mises sont souvent à égalité : la politique optimale n'est pas unique, $v_*$ l'est.</span> <span class="c-dim">Survole les courbes pour choisir $s$.</span>`);
      P.request(); Q.request();
    }
    reset();
  });
})(window.ML);
