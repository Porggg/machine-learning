/* Chapitre 11 — §2–3 : évaluation itérative de la politique (S&B fig. 4.1) et théorème d'amélioration de la politique. */
(function (ML) {
  'use strict';
  const M = ML.math, C = M.C, ui = ML.ui, D = ML.dp, R = ML.rl;
  const f2 = v => M.fmt(v, 2), f3 = v => M.fmt(v, 3), pn = v => (v < 0 ? `(${f2(v)})` : f2(v));
  const ENVS = { g44: D.grid44, g55: D.grid55 };
  const ATEX = R.ATEX;

  // ------------------------------------------------------------------ dp-eval
  ML.scene('dp-eval', host => {
    const W = ML.widget(host, {
      title: 'Évaluation itérative de la politique : $v_{k+1}(s) = \\sum_a\\pi(a\\mid s)\\sum_{s\',r}p(s\',r\\mid s,a)\\,[r+\\gamma v_k(s\')]$ (slides 6–7 · S&B fig. 4.1)', tag: 'MDP',
      views: [{ name: 'v', label: '$v_k(s)$ : couleur et nombre ; clique sur une case', style: 'flex:1 1 48%;height:360px' },
        { name: 'g', label: 'politique gloutonne vis-à-vis de $v_k$ (flèches : actions à égalité)', style: 'flex:1 1 48%;height:360px' },
        { name: 'e', label: 'convergence, échelle log : $\\Delta_k = \\max_s|v_{k}(s)-v_{k-1}(s)|$ (bleu) et $\\|v_k-v_\\pi\\|_\\infty$ (vert)', style: 'flex:1 1 100%;height:210px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#58c4dd"></i>$\\Delta_k$ (ce que voit l\'algorithme)</span><span class="key"><i style="background:#83c167"></i>$\\|v_k-v_\\pi\\|_\\infty$ (erreur vraie, $v_\\pi$ calculé exactement)</span><span class="key"><i style="background:#f4d345"></i>pente $\\gamma^k$</span><span class="key"><i style="background:#2b2b2b"></i>état terminal (valeur 0)</span>',
    });
    const st = { env: 'g44', pol: 'unif', gam: 1, inplace: false, sel: 5, V: null, k: 0, hist: [], vpi: null, pi: null, vs: null, env_: null };
    const P = new ML.Plot2D(W.views.v, D.lims(D.grid44())), G = new ML.Plot2D(W.views.g, D.lims(D.grid44()));
    const E = new ML.Plot2D(W.views.e, { xlim: [0, 20], ylim: [-6, 2], gridStep: [5, 1], tickFmt: D.logFmt, xlabel: 'k', axisY: -1e9 });
    const piOf = env => {
      if (st.pol === 'unif') return D.unifPi(env);
      if (st.pol === 'up') return D.detPi(env.m.S.map(() => 0));
      if (st.pol === 'right') return D.detPi(env.m.S.map(() => 2));
      return D.greedyAll(env, D.vstar(env, st.gam), st.gam);
    };
    const setup = () => {
      const env = st.env_ = ENVS[st.env]();
      st.pi = piOf(env); st.vpi = D.exactV(env, st.pi, st.gam); st.vs = D.vstar(env, st.gam);
      st.V = M.zeros(env.m.S.length); st.k = 0; st.hist = [{ d: null, e: st.vpi ? D.supDist(st.V, st.vpi, env) : null, opt: isOpt(st.V) }];
      if (!env.live.includes(st.sel)) st.sel = env.live[0];
      P.setLimits(D.lims(env).xlim, D.lims(env).ylim); G.setLimits(D.lims(env).xlim, D.lims(env).ylim);
      upd();
    };
    // la politique gloutonne vis-à-vis de V est-elle optimale ? (on compare sa valeur exacte à v_*)
    const isOpt = V => {
      const env = st.env_, acts = env.m.S.map((_, s) => D.greedyAct(env, V, st.gam, s)), v = D.exactV(env, D.detPi(acts), st.gam);
      return !!v && D.supDist(v, st.vs, env) < 1e-6;
    };
    const sweep = () => {
      const r = D.evalSweep(st.env_, st.pi, st.V, st.gam, st.inplace); st.V = r.V; st.k++;
      st.hist.push({ d: r.delta, e: st.vpi ? D.supDist(st.V, st.vpi, st.env_) : null, opt: isOpt(st.V) });
      upd(); return r.delta > 1e-9 && st.k < 3000;
    };
    P.onDraw = p => D.draw(p, st.env_, { v: st.V, sel: st.sel, dec: Math.max(...st.V.map(Math.abs)) >= 100 ? 0 : 1, scale: st.vpi ? Math.max(1e-9, ...st.vpi.map(Math.abs)) : null });
    G.onDraw = p => D.draw(p, st.env_, { v: st.V, pi: D.greedyAll(st.env_, st.V, st.gam), nums: false, scale: st.vpi ? Math.max(1e-9, ...st.vpi.map(Math.abs)) : null });
    E.onDraw = p => {
      const h = st.hist;
      if (st.gam < 1 && h[0].e) { const e0 = D.lg(h[0].e); p.fn(k => e0 + k * Math.log10(st.gam), { color: C.yellow, width: 1.3, dash: [6, 4] }, [0, E.vx[1]]); }
      p.polyline(h.map((x, k) => (x.d != null ? [k, D.lg(x.d)] : null)), { color: C.blue, width: 2.2 });
      p.polyline(h.map((x, k) => (x.e != null ? [k, D.lg(x.e)] : null)), { color: C.green, width: 2.2 });
      const k0 = h.findIndex(x => x.opt); if (k0 >= 0) { p.vline(k0, { color: '#fff', width: 1, dash: [3, 3], alpha: 0.6 }); p.tex('kopt', k0, E.vy[0] + 0.45, '\\text{gloutonne optimale}', { color: '#ddd', size: 11, anchor: 'left', dx: 4 }); }
      p.hline(-4, { color: C.red, width: 1, dash: [2, 4], alpha: 0.6 });
    };
    P.onClick = (x, y) => { const i = D.cellAt(st.env_, x, y); if (i != null && st.env_.live.includes(i)) { st.sel = i; upd(); } };
    const c = W.controls;
    ui.select(c, { label: 'environnement', value: st.env, options: [['g44', '4×4 épisodique, −1 par pas (S&B ex. 4.1)'], ['g55', '5×5 continue, A/B (S&B ex. 3.8, chapitre 10)']], onChange: v => { st.env = v; gS.set(v === 'g44' ? 1 : 0.9, true); setup(); } });
    ui.select(c, { label: 'politique à évaluer', value: st.pol, options: [['unif', 'uniforme : 1/4 par direction'], ['up', 'toujours ↑'], ['right', 'toujours →'], ['opt', 'optimale (calculée à part)']], onChange: v => { st.pol = v; setup(); } });
    const gS = ui.slider(c, { label: 'facteur $\\gamma$', min: 0.5, max: 1, step: 0.01, value: st.gam, onInput: v => { st.gam = v; setup(); } });
    ui.check(c, { label: 'mise à jour <b>sur place</b> (un seul tableau, comme dans l\'algorithme de la slide 13)', value: st.inplace, onChange: v => { st.inplace = v; setup(); } });
    ui.player(c, { speed: 3, step: sweep, reset: setup });
    ui.buttons(c, [{ label: 'jusqu\'à $\\Delta\\lt10^{-4}$', onClick: () => { let n = 0; while (n++ < 5000 && (st.k === 0 || st.hist[st.hist.length - 1].d >= 1e-4)) { const r = D.evalSweep(st.env_, st.pi, st.V, st.gam, st.inplace); st.V = r.V; st.k++; st.hist.push({ d: r.delta, e: st.vpi ? D.supDist(st.V, st.vpi, st.env_) : null, opt: isOpt(st.V) }); } upd(); } }]);
    const ro = ui.readout(c);
    function upd() {
      const env = st.env_, s = st.sel, h = st.hist[st.hist.length - 1];
      E.o.gridStep = [st.k <= 40 ? 5 : st.k <= 200 ? 25 : 100, 1]; E.setLimits([0, Math.max(20, st.k + 2)], null);
      const terms = [0, 1, 2, 3].filter(a => st.pi[s][a] > 0).map(a => {
        const [s2, r] = env.m.T[s][a][0], q = D.qsa(env, st.V, st.gam, s, a);
        return `$${ATEX[a]}$ : $${f2(st.pi[s][a])}\\times[${r}+${f2(st.gam)}\\times${pn(st.V[s2])}]$ <span class="c-dim">(q = ${f2(q)})</span>`;
      }).join('<br>');
      const next = M.sum([0, 1, 2, 3].map(a => (st.pi[s][a] ? st.pi[s][a] * D.qsa(env, st.V, st.gam, s, a) : 0)));
      const warn = st.vpi ? '' : '<br><b class="c-gold">Politique impropre</b> avec $\\gamma = 1$ : certains états ne finissent jamais l\'épisode, leur valeur vaut $-\\infty$ et les $v_k$ décroissent sans fin. Prends $\\gamma\\lt1$ ou une autre politique.';
      ro.set(`Balayage $k = ${st.k}$${h.d != null ? ` · $\\Delta_k = ${f3(h.d)}$` : ''}${h.e != null ? ` · $\\|v_k-v_\\pi\\|_\\infty = ${f3(h.e)}$` : ''}<br>Case ${D.cellName(env, s)} : $v_k(s) = ${f3(st.V[s])}$${st.vpi ? `, $v_\\pi(s) = ${f3(st.vpi[s])}$` : ''}<br>Prochaine mise à jour${st.inplace ? ' (valeurs voisines déjà mises à jour si elles passent avant)' : ''} :<br>${terms}<br>somme $= ${f3(next)}$${warn}<br><span class="c-dim">${st.hist.some(x => x.opt) ? `La politique gloutonne devient optimale au balayage ${st.hist.findIndex(x => x.opt)}, bien avant que $v_k$ ait convergé : c'est l'idée de l'itération de la valeur (§5).` : 'Chaque balayage applique l\'équation de Bellman pour $v_\\pi$ comme une affectation. Le point fixe est $v_\\pi$.'}</span>`);
      P.request(); G.request(); E.request();
    }
    setup();
  });

  // ------------------------------------------------------------------ dp-improve
  ML.scene('dp-improve', host => {
    const W = ML.widget(host, {
      title: 'Théorème d\'amélioration : si $q_\\pi(s,\\pi\'(s))\\ge v_\\pi(s)$ pour tout $s$, alors $v_{\\pi\'}\\ge v_\\pi$ partout (slides 9–11)', tag: 'MDP',
      views: [{ name: 'q', label: '$q_\\pi(s,a)$ : 4 triangles par case ; flèches : $\\pi$ actuelle ; clique sur une case', style: 'flex:1 1 48%;height:400px' },
        { name: 'd', label: '$v_{\\pi\'}(s)-v_\\pi(s)$ (bleu : gain, rouge : perte) ; flèches : $\\pi\'$', style: 'flex:1 1 48%;height:400px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#58c4dd"></i>valeur élevée / gain</span><span class="key"><i style="background:#fc6255"></i>valeur basse / perte</span><span class="key"><i style="background:#f4d345"></i>case choisie</span><span class="key"><i style="background:#83c167"></i>cases où $\\pi\'\\ne\\pi$</span>',
    });
    const st = { env: 'g55', gam: 0.9, start: 'up', mode: 'greedy', act: 0, sel: 7, acts: null, pi: null, V: null, Q: null, pi2: null, acts2: null, V2: null, seed: 1, it: 0, env_: null };
    const P = new ML.Plot2D(W.views.q, D.lims(D.grid55())), Q = new ML.Plot2D(W.views.d, D.lims(D.grid55()));
    const newStart = () => {
      const env = st.env_, RNG = M.rng(st.seed);
      st.acts = env.m.S.map(() => (st.start === 'up' ? 0 : st.start === 'left' ? 3 : RNG.int(4)));
      st.it = 0; evalCur();
    };
    const evalCur = () => {
      const env = st.env_;
      st.pi = D.detPi(st.acts); st.V = D.exactV(env, st.pi, st.gam);
      if (!st.V) { st.Q = null; st.V2 = null; upd(); return; }
      st.Q = D.qAll(env, st.V, st.gam); propose();
    };
    const propose = () => {
      const env = st.env_;
      st.acts2 = st.mode === 'greedy' ? st.acts.map((a, s) => (env.live.includes(s) ? D.greedyAct(env, st.V, st.gam, s, a) : a)) : st.acts.map((a, s) => (s === st.sel ? st.act : a));
      st.pi2 = D.detPi(st.acts2); st.V2 = D.exactV(env, st.pi2, st.gam); upd();
    };
    const setup = () => { const env = st.env_ = ENVS[st.env](); const L = D.lims(env); P.setLimits(L.xlim, L.ylim); Q.setLimits(L.xlim, L.ylim); if (!env.live.includes(st.sel)) st.sel = env.live[0]; newStart(); };
    const changed = () => st.env_.live.filter(s => st.acts2[s] !== st.acts[s]);
    P.onDraw = p => {
      if (!st.Q) { D.draw(p, st.env_, { pi: st.pi, sel: st.sel }); return; }
      const hl = {}; changed().forEach(s => { hl[s] = C.green; });
      D.draw(p, st.env_, { v: st.V, q: st.Q, pi: st.pi, sel: st.sel, hl, nums: false });
    };
    Q.onDraw = p => {
      if (!st.V2) { D.draw(p, st.env_, { pi: st.pi2 }); return; }
      const d = st.V.map((v, s) => st.V2[s] - v), sc = Math.max(0.5, ...d.map(Math.abs));
      const hl = {}; changed().forEach(s => { hl[s] = C.green; });
      D.draw(p, st.env_, { v: d, pi: st.pi2, scale: sc, dec: 2, hl });
    };
    P.onClick = (x, y) => { const i = D.cellAt(st.env_, x, y); if (i != null && st.env_.live.includes(i)) { st.sel = i; if (st.mode === 'single') propose(); else upd(); } };
    const c = W.controls;
    ui.select(c, { label: 'environnement', value: st.env, options: [['g55', '5×5 continue (S&B ex. 3.8)'], ['g44', '4×4 épisodique (S&B ex. 4.1)']], onChange: v => { st.env = v; setup(); } });
    ui.slider(c, { label: 'facteur $\\gamma$', min: 0.5, max: 0.99, step: 0.01, value: st.gam, onInput: v => { st.gam = v; evalCur(); } });
    ui.select(c, { label: 'politique de départ (déterministe)', value: st.start, options: [['up', 'toujours ↑'], ['left', 'toujours ←'], ['rand', 'aléatoire (🎲)']], onChange: v => { st.start = v; newStart(); } });
    ui.select(c, { label: 'nouvelle politique $\\pi\'$', value: st.mode, options: [['greedy', 'gloutonne : π\'(s) = argmax_a q_π(s, a) partout'], ['single', 'π sauf dans la case choisie (action ci-dessous)']], onChange: v => { st.mode = v; propose(); } });
    ui.select(c, { label: 'action imposée dans la case choisie', value: '0', options: [['0', '↑'], ['1', '↓'], ['2', '→'], ['3', '←']], onChange: v => { st.act = +v; if (st.mode === 'single') propose(); } });
    ui.buttons(c, [{ label: '$\\pi\\leftarrow\\pi\'$ (un pas)', primary: true, onClick: () => { if (!st.V2) return; st.acts = st.acts2.slice(); st.it++; evalCur(); } }, { label: '🎲', onClick: () => { st.seed++; st.start = 'rand'; newStart(); } }, { label: '↺', onClick: newStart }]);
    const ro = ui.readout(c);
    function upd() {
      const env = st.env_, s = st.sel;
      if (!st.V) { ro.set('<b class="c-gold">Politique impropre</b> : avec cette politique, certains états ne finissent jamais l\'épisode ($\\gamma$ trop proche de 1 et récompenses −1). Change de politique de départ.'); P.request(); Q.request(); return; }
      const pre = env.live.map(x => st.Q[x][st.acts2[x]] - st.V[x]), preOk = pre.every(d => d >= -1e-9), minPre = Math.min(...pre);
      const d = st.V2 ? env.live.map(x => st.V2[x] - st.V[x]) : null, minD = d ? Math.min(...d) : null, nStrict = d ? d.filter(x => x > 1e-9).length : 0, ch = changed();
      const qs = [0, 1, 2, 3].map(a => `$${ATEX[a]}$ : ${f2(st.Q[s][a])}${a === st.acts[s] ? ' <span class="c-dim">(= $v_\\pi(s)$, action de $\\pi$)</span>' : ''}`).join(' · ');
      ro.set(`Itération ${st.it} · case ${D.cellName(env, s)} : $v_\\pi(s) = ${f2(st.V[s])}$<br>$q_\\pi(s,\\cdot)$ : ${qs}<br>$\\pi'$ diffère de $\\pi$ dans <b>${ch.length}</b> case(s).<br>Hypothèse $q_\\pi(s,\\pi'(s))\\ge v_\\pi(s)\\ \\forall s$ : ${preOk ? '<b class="c-green">vraie</b>' : `<b class="c-red">fausse</b> (min ${f2(minPre)})`}<br>${d ? `Conclusion : $\\min_s[v_{\\pi'}(s)-v_\\pi(s)] = ${f3(minD)}$ ${minD >= -1e-9 ? '≥ 0 ✓' : '< 0'} ; gain strict dans ${nStrict} case(s).` : 'π\' est impropre.'}<br><span class="c-dim">${ch.length === 0 && st.mode === 'greedy' ? 'π\' = π : la politique est <b>gloutonne vis-à-vis de sa propre valeur</b>, donc $v_\\pi$ vérifie l\'équation d\'optimalité : π est optimale.' : st.mode === 'greedy' ? 'La politique gloutonne vérifie l\'hypothèse par construction ($\\max_aq_\\pi\\ge q_\\pi(s,\\pi(s)) = v_\\pi(s)$). Le gain se propage : même les cases inchangées gagnent, car elles mènent vers des cases améliorées.' : 'Changer une seule case : si $q_\\pi(s,a)\\ge v_\\pi(s)$, toutes les cases gagnent (ou restent égales) ; sinon, la case choisie et celles qui y mènent perdent.'}</span>`);
      P.request(); Q.request();
    }
    setup();
  });
})(window.ML);
