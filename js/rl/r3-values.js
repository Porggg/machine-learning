/* Chapitre 10 — §5–7 : v_π et q_π sur le gridworld (calcul exact et Monte Carlo), les politiques du robot dans le plan des valeurs,
   v_*, q_* et l'équation d'optimalité de Bellman (avec un aperçu de l'itération de la valeur). */
(function (ML) {
  'use strict';
  const M = ML.math, C = M.C, ui = ML.ui, R = ML.rl;
  const f2 = v => M.fmt(v, 2), f3 = v => M.fmt(v, 3);
  const GLIM = { xlim: [-0.05, 5.05], ylim: [-0.05, 5.05], equal: true, grid: false, axes: false, pad: [6, 6, 6, 6] };
  const cellName = i => `(${Math.floor(i / 5) + 1},${i % 5 + 1})`;
  const g = R.grid();
  const fixedPi = a => g.S.map(() => { const row = [0, 0, 0, 0]; row[a] = 1; return row; });

  // ------------------------------------------------------------------ rl-vpi
  ML.scene('rl-vpi', host => {
    const W = ML.widget(host, {
      title: 'Évaluer une politique : $v_\\pi(s) = \\E_\\pi[G_t\\mid S_t = s]$ et $q_\\pi(s,a)$ sur le gridworld (slides 14–16)', tag: 'MDP',
      views: [{ name: 'g', label: 'couleur et nombre : $v_\\pi(s)$ ; flèches : $\\pi(a\\mid s)$ ; clique sur une case', cls: 'tall', style: 'flex:1 1 52%' },
        { name: 'mc', label: 'Monte Carlo depuis la case choisie : moyenne des retours simulés', cls: 'tall', style: 'flex:1 1 42%' }],
      controls: true,
      foot: '<span class="key"><i style="background:#f4d345"></i>A → A\' : +10</span><span class="key"><i style="background:#f0ac5f"></i>B → B\' : +5</span><span class="key"><i style="background:#888"></i>sortir de la grille : −1 (on reste sur place)</span><span class="key"><i style="background:#83c167"></i>moyenne Monte Carlo</span><span class="key"><i style="background:#fff"></i>$v_\\pi(s)$ exact</span>',
    });
    const st = { pol: 'unif', gam: 0.9, sel: 0, edit: false, custom: M.range(25).map(() => -1), v: null, q: null, pi: null, mc: [], sum: 0, traj: null, seed: 1 };
    const piOf = () => {
      if (st.pol === 'unif') return R.unifPi(g);
      if (st.pol === 'up') return fixedPi(0);
      if (st.pol === 'right') return fixedPi(2);
      if (st.pol === 'opt') return R.greedyPi(g, R.qOf(g, R.vstar(g, st.gam), st.gam));
      return st.custom.map(a => (a < 0 ? [0.25, 0.25, 0.25, 0.25] : [0, 1, 2, 3].map(b => (b === a ? 1 : 0))));
    };
    const P = new ML.Plot2D(W.views.g, GLIM);
    const Q = new ML.Plot2D(W.views.mc, { xlim: [0, 50], ylim: [-1, 10], xlabel: '\\text{trajectoires}' });
    P.onDraw = p => {
      R.drawGrid(p, { v: st.v, pi: st.pi, sel: st.sel });
      if (st.traj) p.polyline(st.traj.map(i => { const [x, y] = R.cell(i); return [x + 0.5, y + 0.5]; }), { color: C.green, width: 1.6, alpha: 0.7 });
    };
    Q.onDraw = p => {
      const vs = st.v[st.sel];
      p.hline(vs, { color: '#fff', width: 1.5, dash: [6, 4] });
      if (st.mc.length) {
        const run = []; let s = 0; st.mc.forEach((x, k) => { s += x; run.push([k + 1, s / (k + 1)]); });
        st.mc.forEach((x, k) => p.point(k + 1, x, { color: C.blue, r: 1.8, alpha: 0.35 }));
        p.polyline(run, { color: C.green, width: 2.5 });
      }
    };
    P.onClick = (x, y) => {
      const i = R.cellAt(x, y); if (i == null) return;
      if (st.edit) { st.custom[i] = st.custom[i] === 3 ? -1 : st.custom[i] + 1; st.pol = 'custom'; selP.set('custom'); }
      st.sel = i; st.mc = []; st.traj = null; recompute();
    };
    const recompute = () => { st.pi = piOf(); st.v = R.evalPi(g, st.pi, st.gam); st.q = R.qOf(g, st.v, st.gam); upd(); };
    const H = () => Math.min(3000, Math.ceil(Math.log(1e-4) / Math.log(Math.max(st.gam, 0.01))));
    const RNG = M.rng(3);
    const simulate = n => {
      for (let j = 0; j < n; j++) {
        let s = st.sel, G = 0, d = 1; const path = [s];
        for (let k = 0; k < H(); k++) { const a = R.sampleA(g, st.pi, s, RNG), [s2, r] = R.step(g, s, a, RNG); G += d * r; d *= st.gam; s = s2; if (k < 40) path.push(s); }
        st.mc.push(G); st.traj = path;
      }
      upd();
    };
    const c = W.controls;
    const selP = ui.select(c, { label: 'politique $\\pi$', value: st.pol, options: [['unif', 'uniforme : 1/4 par direction'], ['up', 'toujours ↑'], ['right', 'toujours →'], ['opt', 'optimale π* (§6)'], ['custom', 'perso (clic pour modifier)']], onChange: v => { st.pol = v; st.mc = []; st.traj = null; recompute(); } });
    ui.slider(c, { label: 'facteur $\\gamma$', min: 0, max: 0.99, step: 0.01, value: st.gam, onInput: v => { st.gam = v; st.mc = []; st.traj = null; recompute(); } });
    ui.check(c, { label: 'clic = changer l\'action de la case (uniforme → ↑ → ↓ → → → ←)', value: false, onChange: v => { st.edit = v; } });
    ui.buttons(c, [{ label: '1 trajectoire', onClick: () => simulate(1) }, { label: '+20', primary: true, onClick: () => simulate(20) }, { label: '+200', onClick: () => simulate(200) }, { label: '↺', onClick: () => { st.mc = []; st.traj = null; upd(); } }]);
    const ro = ui.readout(c);
    function upd() {
      const s = st.sel, q = st.q[s], pr = st.pi[s], n = st.mc.length, mean = n ? M.mean(st.mc) : null;
      const sd = n > 1 ? Math.sqrt(M.sum(st.mc.map(x => (x - mean) ** 2)) / (n - 1)) : null;
      Q.setLimits([0, Math.max(50, n * 1.05)], [Math.min(st.v[s], ...(n ? st.mc : [st.v[s]])) - 1, Math.max(st.v[s], ...(n ? st.mc : [st.v[s]])) + 1]);
      const rows = [0, 1, 2, 3].map(a => `$${R.ATEX[a]}$ : $\\pi = ${f2(pr[a])}$, $q_\\pi = ${f2(q[a])}$`).join(' · ');
      ro.set(`Case $s = ${cellName(s)}$ : $v_\\pi(s)$ = <b>${f3(st.v[s])}</b><br>${rows}<br>$\\sum_a\\pi(a\\mid s)\\,q_\\pi(s,a) = ${f3(M.sum([0, 1, 2, 3].map(a => pr[a] * q[a])))}$ = $v_\\pi(s)$ ✓<br>${n ? `Monte Carlo : ${n} trajectoires de ${H()} pas, moyenne <b>${f3(mean)}</b>${sd != null ? ` ± ${f3(1.96 * sd / Math.sqrt(n))} (IC 95 %)` : ''}` : 'Monte Carlo : clique sur « +20 » pour simuler des retours depuis cette case.'}<br><span class="c-dim">$v_\\pi(s)$ est une moyenne : celle des retours de toutes les trajectoires qui partent de $s$ et suivent $\\pi$. Les nombres exacts viennent de l'équation de Bellman pour $v_\\pi$ (§5), un système linéaire.</span>`);
      P.request(); Q.request();
    }
    recompute();
  });

  // ------------------------------------------------------------------ rl-plane
  ML.scene('rl-plane', host => {
    const W = ML.widget(host, {
      title: 'Toutes les politiques du robot dans le plan $(v_\\pi(\\text{high}),\\ v_\\pi(\\text{low}))$ : une seule domine partout (slides 19–20)', tag: '2D',
      views: [{ name: 'p', label: 'chaque point est une politique ; carrés : les 6 politiques déterministes ; étoile : $v_*$', cls: 'tall', style: 'flex:1 1 60%' }],
      controls: true,
      foot: '<span class="key"><i style="background:#58c4dd"></i>politiques stochastiques tirées au hasard</span><span class="key"><i style="background:#fff"></i>politiques déterministes $\\pi_{xy}$ ($x$ en high, $y$ en low ; s = search, w = wait, r = recharge)</span><span class="key"><i style="background:#f4d345"></i>$v_*$ et le quadrant $\\{v\\le v_*\\}$</span><span class="key"><i style="background:#fc6255"></i>politique choisie et ce qu\'elle domine</span>',
    });
    const st = { par: Object.assign({}, R.ROBOT0), gam: 0.9, sel: 0, cloud: [], det: [], vs: null };
    const P = new ML.Plot2D(W.views.p, { xlim: [0, 20], ylim: [0, 20], xlabel: 'v(\\text{high})' });
    const RNG = M.rng(5), RAND = M.range(400).map(() => { const h = RNG.u(), l = [RNG.u(), RNG.u(), RNG.u()].map(x => -Math.log(x + 1e-12)), s = M.sum(l); return [[h, 1 - h, 0], l.map(x => x / s)]; });
    const compute = () => {
      const m = R.robot(st.par);
      st.det = R.ROBOT_DET.map(c => R.evalPi(m, R.detPi(m, c), st.gam));
      st.cloud = RAND.map(pi => R.evalPi(m, pi, st.gam));
      st.vs = R.vstar(m, st.gam);
      const all = [...st.det, ...st.cloud, st.vs], xs = all.map(v => v[0]), ys = all.map(v => v[1]);
      const pad = (a, b) => { const d = Math.max(0.5, b - a); return [a - 0.12 * d, b + 0.12 * d]; };
      P.setLimits(pad(Math.min(...xs), Math.max(...xs)), pad(Math.min(...ys), Math.max(...ys)));
      upd();
    };
    const dom = (a, b) => a[0] >= b[0] - 1e-9 && a[1] >= b[1] - 1e-9;
    P.onDraw = p => {
      const vs = st.vs, sel = st.det[st.sel];
      p.rect(P.vx[0], P.vy[0], vs[0], vs[1], { color: C.yellow, width: 0, fill: C.yellow, fillAlpha: 0.07, stroke: false });
      p.seg(vs[0], P.vy[0], vs[0], vs[1], { color: C.yellow, width: 1.3, dash: [5, 4] }); p.seg(P.vx[0], vs[1], vs[0], vs[1], { color: C.yellow, width: 1.3, dash: [5, 4] });
      p.rect(P.vx[0], P.vy[0], sel[0], sel[1], { color: C.red, width: 1, fill: C.red, fillAlpha: 0.08, alpha: 0.6, dash: [3, 3] });
      st.cloud.forEach(v => p.point(v[0], v[1], { color: C.blue, r: 2.2, alpha: 0.55 }));
      st.det.forEach((v, k) => {
        const on = k === st.sel;
        p.point(v[0], v[1], { shape: 'square', color: on ? C.red : '#fff', r: on ? 6.5 : 5, stroke: '#000' });
        p.tex('d' + k, v[0], v[1], R.detName(R.ROBOT_DET[k]), { color: on ? C.red : '#ddd', size: 13, dx: 14, dy: -12, anchor: 'left' });
      });
      p.point(vs[0], vs[1], { color: C.yellow, r: 7, glow: true });
      p.tex('vs', vs[0], vs[1], 'v_*', { color: C.yellow, size: 15, dx: -14, dy: -14 });
    };
    P.onClick = (x, y) => { let b = -1, bd = Infinity; st.det.forEach((v, k) => { const d = Math.hypot(P.sx(v[0]) - P.sx(x), P.sy(v[1]) - P.sy(y)); if (d < bd) { bd = d; b = k; } }); if (bd < 30) { st.sel = b; upd(); } };
    const c = W.controls;
    ui.slider(c, { label: '$\\alpha$ = P(rester high en cherchant)', min: 0, max: 1, step: 0.05, value: st.par.alpha, onInput: v => { st.par.alpha = v; compute(); } });
    ui.slider(c, { label: '$\\beta$ = P(rester low en cherchant)', min: 0, max: 1, step: 0.05, value: st.par.beta, onInput: v => { st.par.beta = v; compute(); } });
    ui.slider(c, { label: '$r_{\\text{search}}$', min: 0, max: 5, step: 0.5, value: st.par.rs, digits: 1, onInput: v => { st.par.rs = v; compute(); } });
    ui.slider(c, { label: '$r_{\\text{wait}}$', min: 0, max: 5, step: 0.5, value: st.par.rw, digits: 1, onInput: v => { st.par.rw = v; compute(); } });
    ui.slider(c, { label: 'facteur $\\gamma$', min: 0, max: 0.99, step: 0.01, value: st.gam, onInput: v => { st.gam = v; compute(); } });
    ui.select(c, { label: 'politique choisie (ou clic sur un carré)', value: '0', options: R.ROBOT_DET.map((cc, k) => [String(k), `π_${['s', 'w', 'r'][cc[0]]}${['s', 'w', 'r'][cc[1]]} : high → ${['search', 'wait', 'recharge'][cc[0]]}, low → ${['search', 'wait', 'recharge'][cc[1]]}`]), onChange: v => { st.sel = +v; upd(); } });
    const ro = ui.readout(c);
    function upd() {
      const sel = st.det[st.sel], nm = R.detName(R.ROBOT_DET[st.sel]);
      const opt = st.det.map((v, k) => (Math.abs(v[0] - st.vs[0]) < 1e-6 && Math.abs(v[1] - st.vs[1]) < 1e-6 ? R.detName(R.ROBOT_DET[k]) : null)).filter(Boolean);
      const rel = st.det.map((v, k) => {
        if (k === st.sel) return null;
        const n2 = R.detName(R.ROBOT_DET[k]), a = dom(sel, v), b = dom(v, sel);
        return `$${n2}$ : ${a && b ? 'égale' : a ? `$${nm}\\ge${n2}$` : b ? `$${n2}\\ge${nm}$` : '<b class="c-gold">incomparables</b>'}`;
      }).filter(Boolean).join(' · ');
      ro.set(`$${nm}$ : $v(\\text{high}) = ${f3(sel[0])}$, $v(\\text{low}) = ${f3(sel[1])}$<br>$v_* = (${f3(st.vs[0])},\\ ${f3(st.vs[1])})$ · optimale(s) : ${opt.map(x => `$${x}$`).join(', ')}<br>${rel}<br><span class="c-dim">Deux politiques peuvent être incomparables (chacune meilleure dans un état) : l'ordre $\\pi\\ge\\pi'$ n'est que partiel. Le théorème dit pourtant qu'un point domine <b>tous</b> les autres dans les deux coordonnées à la fois : tout le nuage est dans le quadrant jaune.</span>`);
      P.request();
    }
    compute();
  });

  // ------------------------------------------------------------------ rl-opt
  ML.scene('rl-opt', host => {
    const W = ML.widget(host, {
      title: '$v_*$, $q_*$ et la politique gloutonne ; l\'équation d\'optimalité de Bellman case par case (slides 19–23)', tag: 'MDP',
      views: [{ name: 'g', label: 'gridworld : clique sur une case pour voir sa mise à jour de Bellman', cls: 'tall', style: 'flex:1 1 60%' }],
      controls: true,
      foot: '<span class="key"><i style="background:#fff"></i>flèches : actions gloutonnes $\\argmax_aq_*(s,a)$</span><span class="key"><i style="background:#f4d345"></i>case choisie $s$</span>',
    });
    const st = { gam: 0.9, view: 'v', sel: 12, vs: null, qs: null, vi: false, vk: null, k: 0, hist: [] };
    const P = new ML.Plot2D(W.views.g, GLIM);
    const compute = () => { st.vs = R.vstar(g, st.gam); st.qs = R.qOf(g, st.vs, st.gam); resetVI(); };
    const resetVI = () => { st.vk = M.zeros(25); st.k = 0; st.hist = [Math.max(...st.vs.map(Math.abs))]; upd(); };
    const cur = () => (st.vi ? st.vk : st.vs);
    P.onDraw = p => {
      const v = cur(), q = R.qOf(g, v, st.gam), pi = R.greedyPi(g, q), sc = Math.max(1e-9, ...st.vs.map(Math.abs));
      if (st.view === 'q') R.drawGrid(p, { v, q, pi, sel: st.sel, scale: sc });
      else if (st.view === 'gap') { const vu = R.evalPi(g, R.unifPi(g), st.gam), d = st.vs.map((x, i) => x - vu[i]); R.drawGrid(p, { v: d, sel: st.sel }); }
      else R.drawGrid(p, { v, pi, sel: st.sel, scale: sc });
      if (st.view !== 'gap') { const s = st.sel, [x, y] = R.cell(s); R.DIRS.forEach(([dr, dc], a) => { const s2 = g.T[s][a][0][0]; if (s2 !== s) { const [x2, y2] = R.cell(s2); p.arrow(x + 0.5, y + 0.5, x2 + 0.5, y2 + 0.5, { color: C.yellow, width: 1.2, head: 7, alpha: 0.5, dash: [3, 3] }); } }); }
    };
    P.onClick = (x, y) => { const i = R.cellAt(x, y); if (i != null) { st.sel = i; upd(); } };
    const c = W.controls;
    ui.select(c, { label: 'affichage', value: st.view, options: [['v', 'v* (couleur, nombres) et π* (flèches)'], ['q', 'q*(s, a) : 4 triangles par case'], ['gap', 'v* − v_π pour π uniforme (toujours ≥ 0)']], onChange: v => { st.view = v; upd(); } });
    ui.slider(c, { label: 'facteur $\\gamma$', min: 0, max: 0.99, step: 0.01, value: st.gam, onInput: v => { st.gam = v; compute(); } });
    ui.title(c, 'Aperçu du cours suivant : itération de la valeur');
    ui.note(c, 'On part de $v_0 = 0$ et on applique le membre de droite de l\'équation de Bellman : $v_{k+1}(s) = \\max_a\\sum_{s\',r}p(s\',r\\mid s,a)[r+\\gamma v_k(s\')]$.');
    ui.check(c, { label: 'afficher $v_k$ au lieu de $v_*$', value: false, onChange: v => { st.vi = v; upd(); } });
    ui.player(c, { speed: 2, step: () => { st.vk = R.bellman(g, st.vk, st.gam); st.k++; st.hist.push(Math.max(...st.vk.map((x, i) => Math.abs(x - st.vs[i])))); upd(); return st.hist[st.hist.length - 1] > 1e-6 && st.k < 2000; }, reset: resetVI });
    const ro = ui.readout(c);
    function upd() {
      const v = cur(), q = R.qOf(g, v, st.gam), s = st.sel, mx = Math.max(...q[s]);
      const rows = [0, 1, 2, 3].map(a => { const [s2, r] = g.T[s][a][0], best = q[s][a] >= mx - 1e-9; return `<span style="${best ? 'color:#83c167;font-weight:600' : ''}">$${R.ATEX[a]}$ : $s' = ${cellName(s2)}$, $r = ${r}$, $r+\\gamma v(s') = ${r}+${f2(st.gam)}\\times${f2(v[s2])} = ${f2(q[s][a])}$</span>`; }).join('<br>');
      const vi = st.vi ? `<br>Itération $k = ${st.k}$ : $\\max_s|v_k(s)-v_*(s)| = ${f3(st.hist[st.hist.length - 1])}$${st.k ? ` (l'erreur est multipliée par au plus $\\gamma$ à chaque pas : rapport ${f3(st.hist[st.hist.length - 1] / st.hist[st.hist.length - 2])} ≤ ${f2(st.gam)})` : ''}` : '';
      ro.set(`Case $s = ${cellName(s)}$, ${st.vi ? `$v = v_{${st.k}}$` : '$v = v_*$'} :<br>${rows}<br>$\\max_a = ${f2(mx)}$ ${st.vi ? `et $v_{${st.k}}(s) = ${f2(v[s])}$` : `$= v_*(s) = ${f2(v[s])}$ ✓ (Bellman)`}${vi}<br><span class="c-dim">${st.view === 'gap' ? 'Partout $v_*(s)-v_\\pi(s)\\ge0$ : la politique optimale est meilleure que la politique uniforme dans <b>chaque</b> état à la fois.' : 'Le maximum porte sur l\'action, après la moyenne sur $(s\',r)$ : on choisit $a$, pas l\'issue. La politique gloutonne vis-à-vis de $q_*$ est optimale (slide 21).'}</span>`);
      P.request();
    }
    compute();
  });
})(window.ML);
