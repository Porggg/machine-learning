/* Chapitre 11 — §4–5 : itération de la politique (évaluation tronquée par θ, amélioration gloutonne, policy-stable)
   et itération de la valeur (erreur ‖v_k − v_*‖, critère d'arrêt, comparaison du nombre de balayages). */
(function (ML) {
  'use strict';
  const M = ML.math, C = M.C, ui = ML.ui, D = ML.dp, R = ML.rl;
  const f2 = v => M.fmt(v, 2), f3 = v => M.fmt(v, 3);
  const ENVS = {
    g44: D.grid44, g55: D.grid55,
    slip: () => D.gridEnv({ key: 'slip', name: '6×6 glissant', rows: 6, cols: 6, step: -1, goals: { 5: 10 }, pits: { 17: -10, 23: -10 }, walls: [13, 19, 25], slip: 0.2, start: 30, gamma: 0.95 }),
  };
  const ENV_OPTS = [['g44', '4×4 épisodique, −1 par pas (S&B ex. 4.1)'], ['g55', '5×5 continue, A/B (S&B ex. 3.8)'], ['slip', '6×6 glissant : but +10, trous −10, murs, glissade 20 %']];
  const GAM0 = { g44: 1, g55: 0.9, slip: 0.95 };

  // itération de la politique complète (pour les comparaisons) : renvoie { iters, sweeps }
  const runPI = (env, g, theta) => {
    let acts = env.m.S.map(() => null), pi = D.unifPi(env), V = M.zeros(env.m.S.length), sweeps = 0, iters = 0;
    for (; iters < 200; iters++) {
      for (let k = 0; k < 5000; k++) { const r = D.evalSweep(env, pi, V, g, true); V = r.V; sweeps++; if (r.delta < theta) break; }
      const a2 = env.m.S.map((_, s) => D.greedyAct(env, V, g, s, acts[s]));
      if (a2.every((a, s) => a === acts[s])) break;
      acts = a2; pi = D.detPi(acts);
    }
    return { iters, sweeps };
  };
  const runVI = (env, g, theta, inplace) => { let V = M.zeros(env.m.S.length), k = 0; for (; k < 20000; k++) { const r = D.viSweep(env, V, g, inplace); V = r.V; if (r.delta < theta) break; } return k + 1; };

  // ------------------------------------------------------------------ dp-pi
  ML.scene('dp-pi', host => {
    const W = ML.widget(host, {
      title: 'Itération de la politique : $\\pi_0\\xrightarrow{E}v_{\\pi_0}\\xrightarrow{I}\\pi_1\\xrightarrow{E}v_{\\pi_1}\\cdots\\xrightarrow{I}\\pi_*$ (slides 12–13)', tag: 'MDP',
      views: [{ name: 'g', label: '$V(s)$ et $\\pi$ courante ; en vert : cases dont l\'action vient de changer', style: 'flex:1 1 52%;height:400px' },
        { name: 'h', label: 'valeur moyenne $\\frac1{|\\mathcal S|}\\sum_sV(s)$ à la fin de chaque évaluation (elle ne baisse jamais)', style: 'flex:1 1 44%;height:400px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#58c4dd"></i>phase E : balayages d\'évaluation</span><span class="key"><i style="background:#fc6255"></i>phase I : amélioration gloutonne</span><span class="key"><i style="background:#83c167"></i>actions modifiées</span>',
    });
    const st = { env: 'g44', gam: 1, theta: 1e-3, init: 'unif', env_: null, acts: null, pi: null, V: null, phase: 'E', it: 0, sw: 0, swTot: 0, hist: [], chg: [], done: false };
    const P = new ML.Plot2D(W.views.g, D.lims(D.grid44()));
    const H = new ML.Plot2D(W.views.h, { xlim: [-0.5, 6.5], ylim: [-20, 0], xlabel: '\\text{itération } k', axisY: -1e9 });
    const reset = () => {
      const env = st.env_ = ENVS[st.env](), L = D.lims(env); P.setLimits(L.xlim, L.ylim);
      st.acts = st.init === 'unif' ? env.m.S.map(() => null) : env.m.S.map(() => (st.init === 'up' ? 0 : 3));
      st.pi = st.init === 'unif' ? D.unifPi(env) : D.detPi(st.acts);
      st.V = M.zeros(env.m.S.length); Object.assign(st, { phase: 'E', it: 0, sw: 0, swTot: 0, hist: [], chg: [], done: false, lastD: null }); upd();
    };
    const step = () => {
      const env = st.env_;
      if (st.done) return false;
      if (st.phase === 'E') {
        const r = D.evalSweep(env, st.pi, st.V, st.gam, true); st.V = r.V; st.sw++; st.swTot++; st.lastD = r.delta; st.chg = [];
        if (r.delta < st.theta || st.sw >= 3000) { st.hist.push({ it: st.it, sw: st.sw, mean: M.mean(env.live.map(s => st.V[s])), stuck: st.sw >= 3000 }); st.phase = 'I'; }
      } else {
        const a2 = env.m.S.map((_, s) => (env.live.includes(s) ? D.greedyAct(env, st.V, st.gam, s, st.acts[s]) : 0));
        st.chg = env.live.filter(s => a2[s] !== st.acts[s]);
        if (!st.chg.length) { st.done = true; if (!st.quiet) upd(); return false; }
        st.acts = a2; st.pi = D.detPi(a2); st.it++; st.sw = 0; st.phase = 'E';
      }
      if (!st.quiet) upd(); return true;
    };
    P.onDraw = p => { const hl = {}; st.chg.forEach(s => { hl[s] = C.green; }); D.draw(p, st.env_, { v: st.V, pi: st.pi, hl, dec: 1 }); };
    H.onDraw = p => {
      const h = st.hist; if (!h.length) return;
      p.polyline(h.map(x => [x.it, x.mean]), { color: C.blue, width: 2 });
      h.forEach(x => { p.point(x.it, x.mean, { color: C.blue, r: 5 }); p.text(x.it, x.mean, x.sw + ' bal.', { size: 10.5, color: '#bbb', dy: -14 }); });
    };
    const c = W.controls;
    ui.select(c, { label: 'environnement', value: st.env, options: ENV_OPTS, onChange: v => { st.env = v; gS.set(GAM0[v], true); } });
    const gS = ui.slider(c, { label: 'facteur $\\gamma$', min: 0.5, max: 1, step: 0.01, value: st.gam, onInput: v => { st.gam = v; reset(); } });
    ui.slider(c, { label: 'seuil $\\theta$ de l\'évaluation', min: -6, max: 1, step: 0.5, value: Math.log10(st.theta), fmt: v => '1e' + v, onInput: v => { st.theta = 10 ** v; reset(); } });
    ui.select(c, { label: 'politique initiale $\\pi_0$', value: st.init, options: [['unif', 'uniforme (S&B)'], ['up', 'toujours ↑'], ['left', 'toujours ←']], onChange: v => { st.init = v; reset(); } });
    ui.player(c, { speed: 6, step, reset });
    const run = cond => { st.quiet = true; let n = 0; while (!st.done && cond() && n++ < 50000) step(); st.quiet = false; upd(); };
    ui.buttons(c, [{ label: 'phase suivante', onClick: () => { const ph = st.phase; run(() => st.phase === ph); } }, { label: 'jusqu\'au bout', onClick: () => run(() => true) }]);
    const ro = ui.readout(c);
    function upd() {
      const h = st.hist, mx = Math.max(6.5, st.it + 1.5), means = h.map(x => x.mean);
      if (means.length) { const lo = Math.min(...means), hi = Math.max(...means), d = Math.max(1, hi - lo); H.setLimits([-0.5, mx], [lo - 0.25 * d, hi + 0.3 * d]); } else H.setLimits([-0.5, mx], null);
      const chain = h.map((x, k) => `\\pi_{${x.it}}\\xrightarrow[${x.sw}]{E}v_{\\pi_{${x.it}}}` + (k < h.length - 1 || st.phase === 'E' && !st.done ? '\\xrightarrow{I}' : '')).join('');
      const tail = st.done ? '\\ \\text{stable}' : st.phase === 'E' && h.length === st.it ? `\\pi_{${st.it}}\\cdots` : '';
      const warn = h.some(x => x.stuck) ? '<br><b class="c-gold">Évaluation interrompue après 3000 balayages</b> : la politique est impropre ($\\gamma = 1$ et un état ne termine jamais). Prends $\\gamma\\lt1$ ou $\\pi_0$ uniforme.' : '';
      const IIt = st.env_.live.length;
      ro.set(`${st.done ? '<b class="c-green">policy-stable</b> : aucune action ne change, $\\pi$ est optimale.' : st.phase === 'E' ? `<b class="c-blue">Phase E</b> (évaluation de $\\pi_{${st.it}}$) : balayage ${st.sw}${st.lastD != null && st.sw ? `, $\\Delta = ${f3(st.lastD)}$ (arrêt si $\\lt\\theta = ${M.fmt(st.theta, 1)}$)` : ''}` : `<b class="c-red">Phase I</b> : $\\pi_{${st.it + 1}}(s) = \\argmax_aq(s,a)$ avec $V\\approx v_{\\pi_{${st.it}}}$`}<br>$${chain}${tail}$<br>Total : ${st.it} amélioration(s), ${st.swTot} balayages de ${IIt} états.${st.chg.length ? ` Dernière amélioration : ${st.chg.length} action(s) changée(s).` : ''}${warn}<br><span class="c-dim">Le nombre de politiques déterministes est fini ($4^{${IIt}}$ ici) et chaque amélioration est stricte tant que $\\pi$ n'est pas optimale : l'algorithme s'arrête en peu d'itérations. L'évaluation repart du $V$ précédent, d'où des évaluations de plus en plus courtes.</span>`);
      P.request(); H.request();
    }
    reset();
  });

  // ------------------------------------------------------------------ dp-vi
  ML.scene('dp-vi', host => {
    const W = ML.widget(host, {
      title: 'Itération de la valeur : $v_{k+1}(s) = \\max_a\\sum_{s\',r}p(s\',r\\mid s,a)[r+\\gamma v_k(s\')]$, puis politique gloutonne (slides 16–18)', tag: 'MDP',
      views: [{ name: 'g', label: '$v_k(s)$ et politique gloutonne vis-à-vis de $v_k$ ; clique sur une case', style: 'flex:1 1 50%;height:400px' },
        { name: 'e', label: 'échelle log : $\\|v_k-v_*\\|_\\infty$ (vert), $\\Delta_k$ (bleu), borne $\\gamma\\Delta_k/(1-\\gamma)$ (rouge)', style: 'flex:1 1 46%;height:400px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#83c167"></i>erreur vraie</span><span class="key"><i style="background:#58c4dd"></i>$\\Delta_k$</span><span class="key"><i style="background:#fc6255"></i>borne garantie (synchrone, $\\gamma\\lt1$)</span><span class="key"><i style="background:#f4d345"></i>pente $\\gamma^k$</span>',
    });
    const st = { env: 'g55', gam: 0.9, inplace: false, sel: 12, env_: null, V: null, k: 0, hist: [], vs: null, cmp: null };
    const P = new ML.Plot2D(W.views.g, D.lims(D.grid55()));
    const E = new ML.Plot2D(W.views.e, { xlim: [0, 30], ylim: [-6, 2], gridStep: [10, 1], tickFmt: D.logFmt, xlabel: 'k', axisY: -1e9 });
    const isOpt = V => { const env = st.env_, a = env.m.S.map((_, s) => D.greedyAct(env, V, st.gam, s)), v = D.exactV(env, D.detPi(a), st.gam); return !!v && D.supDist(v, st.vs, env) < 1e-6; };
    const reset = () => {
      const env = st.env_ = ENVS[st.env](), L = D.lims(env); P.setLimits(L.xlim, L.ylim);
      if (!env.live.includes(st.sel)) st.sel = env.live[0];
      st.vs = D.vstar(env, st.gam); st.V = M.zeros(env.m.S.length); st.k = 0;
      st.hist = [{ d: null, e: D.supDist(st.V, st.vs, env), opt: isOpt(st.V) }];
      const th = 1e-4; st.cmp = { vi: runVI(env, st.gam, th, st.inplace), pi: runPI(env, st.gam, th) };
      upd();
    };
    const step = () => {
      const r = D.viSweep(st.env_, st.V, st.gam, st.inplace); st.V = r.V; st.k++;
      st.hist.push({ d: r.delta, e: D.supDist(st.V, st.vs, st.env_), opt: isOpt(st.V) }); upd();
      return r.delta > 1e-10 && st.k < 5000;
    };
    P.onDraw = p => D.draw(p, st.env_, { v: st.V, pi: D.greedyAll(st.env_, st.V, st.gam), sel: st.sel, dec: 1, scale: Math.max(1e-9, ...st.vs.map(Math.abs)) });
    E.onDraw = p => {
      const h = st.hist, e0 = D.lg(h[0].e);
      if (st.gam < 1) p.fn(k => e0 + k * Math.log10(st.gam), { color: C.yellow, width: 1.3, dash: [6, 4] }, [0, E.vx[1]]);
      p.polyline(h.map((x, k) => [k, D.lg(x.e)]), { color: C.green, width: 2.4 });
      p.polyline(h.map((x, k) => (x.d != null ? [k, D.lg(x.d)] : null)), { color: C.blue, width: 2 });
      if (st.gam < 1 && !st.inplace) p.polyline(h.map((x, k) => (x.d != null ? [k, D.lg(st.gam * x.d / (1 - st.gam))] : null)), { color: C.red, width: 1.5, dash: [4, 3] });
      const k0 = h.findIndex(x => x.opt); if (k0 >= 0) { p.vline(k0, { color: '#fff', width: 1, dash: [3, 3], alpha: 0.6 }); p.tex('kopt', k0, E.vy[0] + 0.45, '\\pi_k\\ \\text{optimale}', { color: '#ddd', size: 11, anchor: 'left', dx: 4 }); }
    };
    P.onClick = (x, y) => { const i = D.cellAt(st.env_, x, y); if (i != null && st.env_.live.includes(i)) { st.sel = i; upd(); } };
    const c = W.controls;
    ui.select(c, { label: 'environnement', value: st.env, options: ENV_OPTS, onChange: v => { st.env = v; gS.set(GAM0[v], true); } });
    const gS = ui.slider(c, { label: 'facteur $\\gamma$', min: 0.5, max: 1, step: 0.01, value: st.gam, onInput: v => { st.gam = v; reset(); } });
    ui.check(c, { label: 'sur place (in-place, slide 18)', value: st.inplace, onChange: v => { st.inplace = v; reset(); } });
    ui.player(c, { speed: 4, step, reset });
    ui.buttons(c, [{ label: 'jusqu\'à $\\Delta\\lt10^{-4}$', onClick: () => { let n = 0; while (n++ < 20000 && (st.k === 0 || st.hist[st.hist.length - 1].d >= 1e-4)) { const r = D.viSweep(st.env_, st.V, st.gam, st.inplace); st.V = r.V; st.k++; st.hist.push({ d: r.delta, e: D.supDist(st.V, st.vs, st.env_), opt: isOpt(st.V) }); } upd(); } }]);
    const ro = ui.readout(c);
    function upd() {
      const env = st.env_, s = st.sel, h = st.hist[st.hist.length - 1], q = [0, 1, 2, 3].map(a => D.qsa(env, st.V, st.gam, s, a)), mx = Math.max(...q);
      E.o.gridStep = [st.k <= 60 ? 10 : st.k <= 300 ? 50 : 200, 1]; E.setLimits([0, Math.max(30, st.k + 2)], [Math.min(-6, Math.floor(D.lg(h.e)) - 1), Math.max(2, Math.ceil(D.lg(st.hist[0].e)) + 1)]);
      const rows = [0, 1, 2, 3].map(a => `<span style="${q[a] >= mx - 1e-9 ? 'color:#83c167;font-weight:600' : ''}">$${R.ATEX[a]}$ : ${f2(q[a])}</span>`).join(' · ');
      const k0 = st.hist.findIndex(x => x.opt), bound = st.gam < 1 && h.d != null && !st.inplace ? `<br>Garantie : $\\|v_k-v_*\\|_\\infty\\le\\frac{\\gamma\\Delta_k}{1-\\gamma} = ${f3(st.gam * h.d / (1 - st.gam))}$ (vraie erreur ${f3(h.e)})` : '';
      ro.set(`Itération $k = ${st.k}$${h.d != null ? ` · $\\Delta_k = ${f3(h.d)}$` : ''} · $\\|v_k-v_*\\|_\\infty = ${f3(h.e)}$${bound}<br>Case ${D.cellName(env, s)} : $\\sum_{s',r}p\\,[r+\\gamma v_k(s')]$ par action : ${rows}<br>$\\Rightarrow v_{k+1}(s) = \\max = ${f2(mx)}$ ; $v_*(s) = ${f2(st.vs[s])}$<br>${k0 >= 0 ? `La politique gloutonne est optimale dès $k = ${k0}$.` : 'Politique gloutonne pas encore optimale.'}<br>Pour $\\theta = 10^{-4}$ : itération de la valeur ${st.cmp.vi} balayages ; itération de la politique ${st.cmp.pi.iters} améliorations et ${st.cmp.pi.sweeps} balayages d'évaluation.<br><span class="c-dim">Chaque balayage est un pas d'évaluation sous la politique gloutonne du moment : le max remplace la moyenne sous $\\pi$. L'erreur est multipliée par au plus $\\gamma$ à chaque itération (droite jaune).</span>`);
      P.request(); E.request();
    }
    reset();
  });
})(window.ML);
