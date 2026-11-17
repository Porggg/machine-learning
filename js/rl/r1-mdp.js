/* Chapitre 10 — §1–3 : la boucle agent–environnement sur le robot recycleur, le noyau p(s', r | s, a) et les quantités qu'on en déduit */
(function (ML) {
  'use strict';
  const M = ML.math, C = M.C, ui = ML.ui, R = ML.rl;
  const f2 = v => M.fmt(v, 2), f3 = v => M.fmt(v, 3);
  const SN = ['high', 'low'], AN = ['search', 'wait', 'recharge'];
  const GLIM = { xlim: [-4.4, 4.4], ylim: [-2.45, 2.45], equal: true, grid: false, axes: false };
  const POLS = [
    ['sr', 'chercher en high, recharger en low', [[1, 0, 0], [0, 0, 1]]],
    ['ss', 'toujours chercher', [[1, 0, 0], [1, 0, 0]]],
    ['ww', 'toujours attendre', [[0, 1, 0], [0, 1, 0]]],
    ['unif', 'uniforme sur $\\mathcal A(s)$', [[0.5, 0.5, 0], [1 / 3, 1 / 3, 1 / 3]]],
    ['mix', 'stochastique : 70 % chercher en high ; en low 20 / 30 / 50', [[0.7, 0.3, 0], [0.2, 0.3, 0.5]]],
  ];

  // ------------------------------------------------------------------ rl-loop
  ML.scene('rl-loop', host => {
    const W = ML.widget(host, {
      title: 'La boucle d\'interaction : $S_0,\\ A_0,\\ R_1,\\ S_1,\\ A_1,\\ R_2,\\dots$ sur le robot recycleur (slides 3, 11)', tag: 'MDP',
      views: [{ name: 'g', label: 'le MDP : états (cercles), actions (points), transitions « probabilité, récompense »', cls: 'tall', style: 'flex:1 1 100%;height:330px' },
        { name: 't', label: 'la trajectoire : en <b style="color:#fc6255">rouge</b> ce que choisit la politique $\\pi$, en <b style="color:#58c4dd">bleu</b> ce que tire le noyau $p$', cls: 'short', style: 'flex:1 1 100%;height:150px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#f4d345"></i>état courant $S_t$</span><span class="key"><i style="background:#fc6255"></i>action $A_t\\sim\\pi(\\cdot\\mid S_t)$</span><span class="key"><i style="background:#58c4dd"></i>$(S_{t+1},R_{t+1})\\sim p(\\cdot,\\cdot\\mid S_t,A_t)$</span>',
    });
    const st = { pol: 'sr', g: 0.9, d0: 'high', seed: 1, R: null, s: 0, a: null, phase: 'act', t: 0, hist: [], G: 0, last: null };
    const m = R.robot();
    const P = new ML.Plot2D(W.views.g, GLIM);
    const Tp = new ML.Plot2D(W.views.t, { xlim: [0, 12], ylim: [-1.25, 1.1], grid: false, axes: false });
    const pi = () => POLS.find(q => q[0] === st.pol)[2];
    P.onDraw = p => R.drawRobot(p, m, { cur: st.s, hl: st.a != null ? { s: st.s, a: st.a, s2: st.last ? st.last[0] : undefined } : (st.last ? { s: st.last.s, a: st.last.a, s2: st.last[0] } : {}) });
    Tp.onDraw = p => {
      // jetons : S_0, puis (A_t, R_{t+1}, S_{t+1}) pour chaque pas ; on garde les 9 derniers
      const tok = [{ k: 'S_0', v: SN[st.hist.length ? st.hist[0].s : st.s], c: C.green }];
      st.hist.forEach((h, t) => { tok.push({ k: `A_{${t}}`, v: AN[h.a], c: C.red }); tok.push({ k: `R_{${t + 1}}`, v: (h.r >= 0 ? '+' : '') + h.r, c: C.blue }); tok.push({ k: `S_{${t + 1}}`, v: SN[h.s2], c: C.blue }); });
      if (st.a != null) tok.push({ k: `A_{${st.t}}`, v: AN[st.a], c: C.red });
      const show = tok.slice(-9), x0 = 0.3;
      show.forEach((q, i) => {
        const x = x0 + i * 1.3;
        p.rect(x, -0.35, x + 1.18, 0.45, { color: q.c, width: 2, fill: q.c, fillAlpha: 0.14 });
        p.text(x + 0.59, 0.05, q.v, { size: 13, color: '#fff' });
        p.tex('k' + i, x + 0.59, -0.75, q.k, { color: q.c, size: 13 });
      });
      if (tok.length > 9) p.text(0.12, 0.05, '…', { size: 16, color: '#aaa' });
    };
    const reset = () => {
      st.R = M.rng(st.seed); st.s = st.d0 === 'high' ? 0 : st.d0 === 'low' ? 1 : (st.R.u() < 0.5 ? 0 : 1);
      Object.assign(st, { a: null, phase: 'act', t: 0, hist: [], G: 0, last: null }); upd();
    };
    const step = () => {
      if (st.phase === 'act') { st.a = R.sampleA(m, pi(), st.s, st.R); st.last = null; st.phase = 'env'; }
      else {
        const tr = R.step(m, st.s, st.a, st.R);
        st.hist.push({ s: st.s, a: st.a, r: tr[1], s2: tr[0] }); st.G += st.g ** st.t * tr[1];
        st.last = Object.assign([tr[0]], { s: st.s, a: st.a }); st.s = tr[0]; st.a = null; st.t++; st.phase = 'act';
      }
      upd(); return st.t < 400;
    };
    const c = W.controls;
    ui.select(c, { label: 'politique $\\pi$', value: st.pol, options: POLS.map(q => [q[0], q[1].replace(/\$[^$]*\$/g, 'A(s)')]), onChange: v => { st.pol = v; reset(); } });
    ui.select(c, { label: 'loi initiale $d_0$', value: st.d0, options: [['high', 'S₀ = high'], ['low', 'S₀ = low'], ['half', 'high ou low à 50 %']], onChange: v => { st.d0 = v; reset(); } });
    ui.slider(c, { label: 'facteur $\\gamma$', min: 0, max: 0.99, step: 0.01, value: st.g, onInput: v => { st.g = v; st.G = M.sum(st.hist.map((h, k) => v ** k * h.r)); upd(); } });
    ui.player(c, { speed: 3, step, reset: () => { st.seed++; reset(); } });
    const ro = ui.readout(c);
    function upd() {
      const H = st.hist, n = H.length, pr = pi()[st.s];
      const now = st.phase === 'env'
        ? `La politique a tiré $A_{${st.t}} = \\text{${AN[st.a]}}$ selon $\\pi(\\cdot\\mid\\text{${SN[st.s]}}) = (${m.acts[st.s].map(a => f2(pr[a])).join(',\\ ')})$. Prochain demi-pas : l'<b>environnement</b> tire $(S_{${st.t + 1}},R_{${st.t + 1}})$.`
        : `État $S_{${st.t}} = \\text{${SN[st.s]}}$. Prochain demi-pas : l'<b>agent</b> choisit $A_{${st.t}}\\sim\\pi(\\cdot\\mid S_{${st.t}})$.`;
      const last = n ? `<br>Dernière transition : $(S_{${n - 1}},A_{${n - 1}}) = (\\text{${SN[H[n - 1].s]}},\\text{${AN[H[n - 1].a]}})\\ \\to\\ R_{${n}} = ${H[n - 1].r}$, $S_{${n}} = \\text{${SN[H[n - 1].s2]}}$` : '';
      ro.set(`${now}${last}<br>Retour partiel depuis $t = 0$ : $\\sum_{k\\lt ${n}}\\gamma^kR_{k+1}$ = <b>${f3(st.G)}</b> (${n} récompenses)<br><span class="c-dim">L'agent ne voit que l'état ; il ne choisit que l'action. Le noyau $p$ décide de la suite, et ne regarde que $(S_t,A_t)$ : c'est la propriété de Markov.</span>`);
      P.request(); Tp.request();
    }
    reset();
  });

  // ------------------------------------------------------------------ rl-kernel
  ML.scene('rl-kernel', host => {
    const W = ML.widget(host, {
      title: 'Le noyau $p(s\',r\\mid s,a)$ et ce qu\'on en déduit : $p(s\'\\mid s,a)$, $r(s,a)$, $r(s,a,s\')$ (slide 6)', tag: 'MDP',
      views: [{ name: 'g', label: 'robot recycleur : choisis une paire $(s,a)$', cls: 'tall', style: 'flex:1 1 100%;height:320px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#fc6255"></i>la paire $(s,a)$</span><span class="key"><i style="background:#58c4dd"></i>ses issues $(s\',r)$ avec leur probabilité</span>',
    });
    const st = { par: Object.assign({}, R.ROBOT0), sa: '1,0', mc: null, n: 0 };
    let m = R.robot(st.par);
    const P = new ML.Plot2D(W.views.g, GLIM);
    const sa = () => st.sa.split(',').map(Number);
    P.onDraw = p => { const [s, a] = sa(); R.drawRobot(p, m, { cur: s, hl: { s, a } }); };
    const rebuild = () => { m = R.robot(st.par); st.mc = null; st.n = 0; upd(); };
    const c = W.controls;
    ui.select(c, { label: 'paire $(s,a)$', value: st.sa, options: [['0,0', '(high, search)'], ['0,1', '(high, wait)'], ['1,0', '(low, search)'], ['1,1', '(low, wait)'], ['1,2', '(low, recharge)']], onChange: v => { st.sa = v; st.mc = null; st.n = 0; upd(); } });
    ui.slider(c, { label: '$\\alpha$ = P(rester high en cherchant)', min: 0, max: 1, step: 0.05, value: st.par.alpha, onInput: v => { st.par.alpha = v; rebuild(); } });
    ui.slider(c, { label: '$\\beta$ = P(rester low en cherchant)', min: 0, max: 1, step: 0.05, value: st.par.beta, onInput: v => { st.par.beta = v; rebuild(); } });
    ui.slider(c, { label: '$r_{\\text{search}}$', min: 0, max: 5, step: 0.5, value: st.par.rs, digits: 1, onInput: v => { st.par.rs = v; rebuild(); } });
    ui.slider(c, { label: '$r_{\\text{wait}}$', min: 0, max: 5, step: 0.5, value: st.par.rw, digits: 1, onInput: v => { st.par.rw = v; rebuild(); } });
    const RNG = M.rng(7);
    const draw = n => { const [s, a] = sa(); if (!st.mc) st.mc = { cnt: [0, 0], sr: 0, srs: [0, 0] }; for (let i = 0; i < n; i++) { const [s2, r] = R.step(m, s, a, RNG); st.mc.cnt[s2]++; st.mc.sr += r; st.mc.srs[s2] += r; } st.n += n; upd(); };
    ui.buttons(c, [{ label: 'tirer 1 transition', onClick: () => draw(1) }, { label: '+100', onClick: () => draw(100) }, { label: '+1000', primary: true, onClick: () => draw(1000) }, { label: '↺', onClick: () => { st.mc = null; st.n = 0; upd(); } }]);
    const ro = ui.readout(c);
    function upd() {
      const [s, a] = sa(), T = m.T[s][a], ps = R.pNext(m, s, a), r = R.rSA(m, s, a);
      const lines = T.map(([s2, rr, p]) => `$p(\\text{${SN[s2]}},${rr}\\mid\\text{${SN[s]}},\\text{${AN[a]}}) = ${f2(p)}$`).join(' · ');
      const marg = [0, 1].map(s2 => `$p(\\text{${SN[s2]}}\\mid\\cdot) = ${f2(ps[s2])}$`).join(', ');
      const rsas = [0, 1].map(s2 => { const v = R.rSAS(m, s, a, s2); return v == null ? `$r(\\cdot,\\text{${SN[s2]}})$ non défini ($p = 0$)` : `$r(\\cdot,\\text{${SN[s2]}}) = ${f2(v)}$`; }).join(', ');
      const mc = st.n ? `<br><b>Simulation</b> (${st.n} tirages de $(S_{t+1},R_{t+1})$ sachant $(S_t,A_t) = (s,a)$) : fréquences ${[0, 1].map(s2 => `${SN[s2]} ${f3(st.mc.cnt[s2] / st.n)}`).join(', ')} ; récompense moyenne <b>${f3(st.mc.sr / st.n)}</b>${[0, 1].map(s2 => (st.mc.cnt[s2] ? ` ; moyenne quand $S_{t+1} = \\text{${SN[s2]}}$ : ${f3(st.mc.srs[s2] / st.mc.cnt[s2])}` : '')).join('')}` : '';
      ro.set(`<b>Le noyau</b> : ${lines}<br><b>Transition</b> (on somme sur $r$) : ${marg}<br><b>Récompense espérée</b> $r(s,a) = \\sum_r r\\sum_{s'}p(s',r\\mid s,a)$ = <b>${f3(r)}</b><br><b>Sachant l'état suivant</b> : ${rsas}${mc}<br><span class="c-dim">${s === 1 && a === 0 ? 'Pour (low, search), la récompense dépend de l\'état d\'arrivée (le robot à plat est secouru : −3). $r(s,a)$ est la moyenne des deux $r(s,a,s\')$ pondérée par $p(s\'\\mid s,a)$.' : 'Les fréquences et la moyenne simulées convergent vers $p(s\'\\mid s,a)$ et $r(s,a)$ : ce sont des espérances conditionnelles.'}</span>`);
      P.request();
    }
    upd();
  });
})(window.ML);
