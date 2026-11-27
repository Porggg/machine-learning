/* Chapitre 12 — §2–3 : la moyenne empirique (loi des grands nombres), un épisode et ses retours calculés à rebours
   (première visite / toutes les visites), le blackjack de S&B (prédiction Monte Carlo, surfaces 3D). */
(function (ML) {
  'use strict';
  const M = ML.math, C = M.C, ui = ML.ui, D = ML.dp, MC = ML.mc, RL = ML.rl;
  const f2 = v => M.fmt(v, 2), f3 = v => M.fmt(v, 3);

  // ------------------------------------------------------------------ mc-lln
  ML.scene('mc-lln', host => {
    const W = ML.widget(host, {
      title: 'Monte Carlo : $\\E[X]\\approx\\frac1n\\sum_{i=1}^nx_i$, et l\'erreur en $\\sigma/\\sqrt n$ (slide 5)', tag: '1D',
      views: [{ name: 'p', label: 'moyennes empiriques $\\bar x_n$ de 20 suites indépendantes (abscisse : $n$, échelle log) ; bande $\\mu\\pm2\\sigma/\\sqrt n$', style: 'flex:1 1 100%;height:330px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#fff"></i>$\\E[X]$</span><span class="key"><i style="background:#58c4dd"></i>20 suites</span><span class="key"><i style="background:#f4d345"></i>une suite mise en avant</span><span class="key"><i style="background:#fc6255"></i>$\\mu\\pm2\\sigma/\\sqrt n$</span>',
    });
    const g44 = D.grid44();
    const retG = R => { const ep = MC.episode(g44, () => R.int(4), R, { s0: 1, maxT: 2000 }); return M.sum(ep.Rw); };
    const DIST = {
      die: { name: 'un dé équilibré (1 à 6)', mu: 3.5, sd: Math.sqrt(35 / 12), draw: R => 1 + R.int(6) },
      bern: { name: 'Bernoulli(0,3)', mu: 0.3, sd: Math.sqrt(0.21), draw: R => (R.u() < 0.3 ? 1 : 0) },
      ret: { name: 'retour G depuis la case (1,2) de la grille 4×4, politique uniforme', mu: -14, sd: null, draw: retG },
      cauchy: { name: 'Cauchy (pas d\'espérance !)', mu: 0, sd: null, draw: R => Math.tan(Math.PI * (R.u() - 0.5)) },
    };
    // écart-type du retour estimé une fois
    { const R = M.rng(99), xs = M.range(20000).map(() => retG(R)), m = M.mean(xs); DIST.ret.sd = Math.sqrt(M.mean(xs.map(x => (x - m) ** 2))); }
    const st = { d: 'die', N: 3000, seed: 1, runs: [] };
    const P = new ML.Plot2D(W.views.p, { xlim: [0, 3.5], ylim: [0, 7], xlabel: '\\log_{10}n', tickFmt: (v, ax) => (ax === 'x' ? (Math.abs(v - Math.round(v)) < 1e-6 ? String(10 ** Math.round(v)) : '') : String(+v.toPrecision(4))) });
    const run = () => {
      const R = M.rng(st.seed * 7919), d = DIST[st.d];
      st.runs = M.range(20).map(() => { let s = 0; const out = new Float64Array(st.N); for (let n = 0; n < st.N; n++) { s += d.draw(R); out[n] = s / (n + 1); } return out; });
      const d0 = DIST[st.d], lastVals = st.runs.map(r => r[st.N - 1]);
      let lo, hi;
      if (st.d === 'cauchy') { lo = -6; hi = 6; } else { const w = d0.sd * 2.6; lo = d0.mu - w; hi = d0.mu + w; }
      P.setLimits([0, Math.log10(st.N)], [lo, hi]); upd(lastVals);
    };
    P.onDraw = p => {
      const d = DIST[st.d], N = st.N, pts = k => { const out = []; for (let n = 1; n <= N; n = Math.max(n + 1, Math.floor(n * 1.03))) out.push([Math.log10(n), st.runs[k][n - 1]]); out.push([Math.log10(N), st.runs[k][N - 1]]); return out; };
      if (d.sd) { p.fn(x => d.mu + 2 * d.sd / Math.sqrt(10 ** x), { color: C.red, width: 1.5, dash: [5, 4] }); p.fn(x => d.mu - 2 * d.sd / Math.sqrt(10 ** x), { color: C.red, width: 1.5, dash: [5, 4] }); }
      st.runs.forEach((_, k) => { if (k) p.polyline(pts(k), { color: C.blue, width: 1, alpha: 0.35 }); });
      p.polyline(pts(0), { color: C.yellow, width: 2.2 });
      p.hline(d.mu, { color: '#fff', width: 1.5 });
    };
    const c = W.controls;
    ui.select(c, { label: 'loi de $X$', value: st.d, options: Object.entries(DIST).map(([k, d]) => [k, d.name]), onChange: v => { st.d = v; run(); } });
    ui.slider(c, { label: 'nombre de tirages $n$', min: 2, max: 4.3, step: 0.1, value: Math.log10(st.N), fmt: v => String(Math.round(10 ** v)), onInput: v => { st.N = Math.round(10 ** v); run(); } });
    ui.buttons(c, [{ label: '🎲 nouveaux tirages', primary: true, onClick: () => { st.seed++; run(); } }]);
    const ro = ui.readout(c);
    function upd(last) {
      const d = DIST[st.d], m = M.mean(last), sdr = Math.sqrt(M.mean(last.map(x => (x - m) ** 2)));
      ro.set(`$n = ${st.N}$ · moyenne de la suite jaune : $${f3(st.runs[0][st.N - 1])}$ ; $\\E[X] = ${f2(d.mu)}$<br>Dispersion des 20 moyennes finales : écart-type ${f3(sdr)}${d.sd ? ` ; théorie $\\sigma/\\sqrt n = ${f3(d.sd / Math.sqrt(st.N))}$ ($\\sigma = ${f3(d.sd)}$)` : ''}<br><span class="c-dim">${st.d === 'cauchy' ? 'La loi de Cauchy n\'a pas d\'espérance : la moyenne de $n$ tirages a encore une loi de Cauchy, aussi dispersée qu\'un seul tirage. Les hypothèses de la loi des grands nombres (espérance finie, variance bornée sur la slide) ne sont pas un détail.' : st.d === 'ret' ? 'Chaque tirage est le retour d\'un épisode complet : c\'est exactement ce que moyenne Monte Carlo pour estimer $v_\\pi(s)$ (ici $v_\\pi = -14$, valeur exacte du chapitre 11). Les retours sont très dispersés, d\'où beaucoup d\'épisodes nécessaires.' : 'Multiplier $n$ par 100 divise l\'erreur par 10 seulement : la précision de Monte Carlo coûte cher, mais elle ne dépend ni de la dimension, ni d\'un modèle.'}</span>`);
      P.request();
    }
    run();
  });

  // ------------------------------------------------------------------ mc-episode
  ML.scene('mc-episode', host => {
    const W = ML.widget(host, {
      title: 'Évaluation Monte Carlo de $q_\\pi$ : un épisode, les retours calculés à rebours, la règle de la première visite (slides 8 et 10)', tag: 'MDP',
      views: [{ name: 'g', label: 'estimations $Q(s,a)$ (4 triangles par case) ; trajet de l\'épisode ; clique sur une case', style: 'flex:1 1 46%;height:380px' },
        { name: 't', label: 'l\'épisode dans le temps : $R_{t+1}$ (barres) et $G_t = R_{t+1}+\\gamma G_{t+1}$ (points, calculés de droite à gauche)', style: 'flex:1 1 50%;height:380px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#83c167"></i>première visite de $(S_t,A_t)$ : $G_t$ ajouté à Returns</span><span class="key"><i style="background:#888"></i>visite répétée : ignorée (première visite)</span><span class="key"><i style="background:#f4d345"></i>pas courant $t$</span>',
    });
    const env = D.grid44();
    const st = { gam: 1, every: false, sel: 6, R: M.rng(3), ep: null, t: -1, G: 0, Gs: [], first: [], sum: null, cnt: null, nEp: 0, qpi: null };
    const reset = () => {
      st.sum = env.m.S.map(() => [0, 0, 0, 0]); st.cnt = env.m.S.map(() => [0, 0, 0, 0]); st.nEp = 0; st.ep = null; st.t = -1;
      const v = D.exactV(env, D.unifPi(env), st.gam); st.qpi = D.qAll(env, v, st.gam); upd();
    };
    const newEp = () => {
      const ep = st.ep = MC.episode(env, () => st.R.int(4), st.R, { maxT: 1000 }), T = ep.S.length;
      st.t = T; st.G = 0; st.Gs = new Array(T).fill(null); st.Gfull = []; { let g = 0; for (let t = T - 1; t >= 0; t--) { g = st.gam * g + ep.Rw[t]; st.Gfull[t] = g; } }
      const seen = new Set(); st.first = ep.S.map((s, t) => { const k = s * 4 + ep.A[t]; const f = !seen.has(k); seen.add(k); return f; });
    };
    const back = () => { // un pas de la boucle « pour t = T−1, …, 0 »
      if (!st.ep || st.t <= 0) return false;
      st.t--; const t = st.t, ep = st.ep; st.G = st.gam * st.G + ep.Rw[t]; st.Gs[t] = st.G;
      if (st.every || st.first[t]) { st.sum[ep.S[t]][ep.A[t]] += st.G; st.cnt[ep.S[t]][ep.A[t]]++; }
      if (t === 0) st.nEp++;
      return t > 0;
    };
    const Q = () => st.sum.map((r, s) => r.map((x, a) => (st.cnt[s][a] ? x / st.cnt[s][a] : 0)));
    const P = new ML.Plot2D(W.views.g, D.lims(env));
    const TL = new ML.Plot2D(W.views.t, { xlim: [-0.5, 20], ylim: [-25, 2], xlabel: 't', axisY: -1e9 });
    P.onDraw = p => {
      const q = Q(), path = st.ep ? [...st.ep.S] : null;
      D.draw(p, env, { v: q.map(r => Math.max(...r)), q, sel: st.sel, nums: true, dec: 1, scale: 22, path, noStart: true });
      if (st.ep && st.t >= 0 && st.t < st.ep.S.length) { const [x, y] = D.cellXY(env, st.ep.S[st.t]); p.point(x + 0.5, y + 0.5, { color: C.yellow, r: 7, glow: true }); }
    };
    TL.onDraw = p => {
      if (!st.ep) return;
      const ep = st.ep;
      ep.Rw.forEach((r, t) => p.rect(t - 0.3, 0, t + 0.3, r, { color: '#888', width: 1, fill: '#888', fillAlpha: 0.35 }));
      p.polyline(st.Gs.map((g, t) => (g == null ? null : [t, g])), { color: C.green, width: 1.2, alpha: 0.5 });
      st.Gs.forEach((g, t) => { if (g != null) p.point(t, g, { color: st.every || st.first[t] ? C.green : '#888', r: 4 }); });
      if (st.t >= 0 && st.t < ep.S.length) p.vline(st.t, { color: C.yellow, width: 1.5, dash: [4, 3] });
    };
    P.onClick = (x, y) => { const i = D.cellAt(env, x, y); if (i != null && env.live.includes(i)) { st.sel = i; upd(); } };
    const c = W.controls;
    ui.slider(c, { label: 'facteur $\\gamma$', min: 0.8, max: 1, step: 0.01, value: st.gam, onInput: v => { st.gam = v; reset(); } });
    ui.check(c, { label: 'toutes les visites (<i>every-visit</i>) au lieu de la première', value: st.every, onChange: v => { st.every = v; reset(); } });
    ui.buttons(c, [{ label: 'nouvel épisode', primary: true, onClick: () => { newEp(); upd(); } }, { label: 'finir le calcul à rebours', onClick: () => { while (back()); upd(); } }]);
    ui.player(c, { speed: 4, step: () => { if (!st.ep || st.t <= 0) newEp(); const more = back(); upd(); return more; }, reset });
    ui.buttons(c, [{ label: '+100 épisodes', onClick: () => { for (let k = 0; k < 100; k++) { newEp(); while (back()); } upd(); } }, { label: '+2000', onClick: () => { for (let k = 0; k < 2000; k++) { newEp(); while (back()); } upd(); } }]);
    const ro = ui.readout(c);
    function upd() {
      const s = st.sel, q = Q(), ep = st.ep;
      if (ep) { const T = ep.S.length, lo = Math.min(-2, ...st.Gfull, ...ep.Rw), hi = Math.max(2, ...st.Gfull, ...ep.Rw); TL.setLimits([-0.5, Math.max(10, T - 0.5)], [lo - 0.1 * (hi - lo) - 0.5, hi + 0.1 * (hi - lo)]); }
      const rows = [0, 1, 2, 3].map(a => `$${RL.ATEX[a]}$ : $Q = ${st.cnt[s][a] ? f2(q[s][a]) : '—'}$ (N = ${st.cnt[s][a]}) · $q_\\pi = ${f2(st.qpi[s][a])}$`).join('<br>');
      const cur = ep && st.t >= 0 && st.t < ep.S.length ? `<br>Pas $t = ${st.t}$ : $G\\leftarrow\\gamma G+R_{t+1} = ${f2(st.G)}$ ; $(S_t,A_t) = (${D.cellName(env, ep.S[st.t])},\\ ${RL.ATEX[ep.A[st.t]]})$ ${st.every || st.first[st.t] ? '<b class="c-green">ajouté</b> à Returns' : '<span class="c-dim">déjà vu plus tôt dans l\'épisode : ignoré</span>'}` : '';
      ro.set(`${st.nEp} épisode(s) traité(s)${ep ? ` · épisode courant : $T = ${ep.S.length}$ pas` : ''}${cur}<br>Case ${D.cellName(env, s)} (politique uniforme) :<br>${rows}<br><span class="c-dim">Aucune connaissance de $p$ n'est utilisée : seulement des épisodes simulés. La boucle va de $t = T-1$ à 0 pour calculer tous les $G_t$ en un passage, mais la première visite se juge dans l'ordre chronologique : on n'ajoute $G_t$ que si $(S_t,A_t)$ n'apparaît pas avant $t$.</span>`);
      P.request(); TL.request();
    }
    reset();
  });

  // ------------------------------------------------------------------ mc-blackjack
  ML.scene('mc-blackjack', host => {
    const W = ML.widget(host, {
      title: 'Prédiction Monte Carlo au blackjack (S&B ex. 5.1) : $v_\\pi(s)$ estimé par la moyenne des gains', tag: '3D',
      views: [{ name: 'u', label: 'avec un as utilisable', style: 'flex:1 1 48%;height:380px' }, { name: 'n', label: 'sans as utilisable', style: 'flex:1 1 48%;height:380px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#58c4dd"></i>axe $x$ : carte visible du croupier (1 = as)</span><span class="key"><i style="background:#83c167"></i>axe $y$ : somme du joueur (12–21)</span><span class="key"><i style="background:#f4d345"></i>hauteur : gain moyen estimé (−1 à +1)</span>',
    });
    const st = { stick: 20, n: 0, sum: null, cnt: null, R: M.rng(5), busy: false };
    const mk = el => new ML.Scene3D(el, { range: { x: [1, 10], y: [12, 21], z: [-1, 1] }, size: [2, 2, 1.1], labels: { x: '\\text{croupier}', y: '\\text{joueur}', z: 'v' }, theta: -2.3, phi: 1.0, radius: 5.6, target: [0, 0, 0] });
    const S3 = [mk(W.views.u), mk(W.views.n)];
    const reset = () => { st.sum = [0, 1].map(() => M.mat(10, 10, 0)); st.cnt = [0, 1].map(() => M.mat(10, 10, 0)); st.n = 0; draw(); };
    const val = (ua, ps, d) => { const c = st.cnt[ua][ps - 12][d - 1]; return c ? st.sum[ua][ps - 12][d - 1] / c : 0; };
    const draw = () => {
      [1, 0].forEach((ua, k) => { const S = S3[k]; S.clear('s'); S.surface('s', (x, y) => val(ua, Math.round(y), Math.round(x)), { res: 9, cmin: -1, cmax: 1, opacity: 0.92, wireLines: 9 }); });
      upd();
    };
    const add = n => {
      for (let i = 0; i < n; i++) {
        const ep = MC.bjEpisode(st.R, st.stick); // pas de remise : chaque état n'apparaît qu'une fois par épisode (première visite = toutes les visites)
        ep.states.forEach(([ua, ps, d]) => { st.sum[ua][ps - 12][d - 1] += ep.r; st.cnt[ua][ps - 12][d - 1]++; });
      }
      st.n += n;
    };
    const run = total => { if (st.busy) return; st.busy = true; let left = total; const chunk = () => { const k = Math.min(left, 25000); add(k); left -= k; draw(); if (left > 0) setTimeout(chunk, 0); else st.busy = false; }; chunk(); };
    const c = W.controls;
    ui.select(c, { label: 'politique du joueur', value: String(st.stick), options: [['20', 'rester à 20 ou 21, sinon tirer (S&B)'], ['17', 'rester à partir de 17 (comme le croupier)']], onChange: v => { st.stick = +v; reset(); } });
    ui.buttons(c, [{ label: '+1 000', onClick: () => run(1000) }, { label: '+10 000', primary: true, onClick: () => run(10000) }, { label: '+500 000', onClick: () => run(500000) }, { label: '↺', onClick: reset }]);
    const ro = ui.readout(c);
    function upd() {
      const nU = M.sum(st.cnt[1].flat()), nN = M.sum(st.cnt[0].flat());
      ro.set(`${st.n.toLocaleString('fr-FR')} parties simulées · visites : ${nU.toLocaleString('fr-FR')} états avec as utilisable, ${nN.toLocaleString('fr-FR')} sans<br>Exemples : $\\hat v$(20, croupier 10, sans as) = ${f3(val(0, 20, 10))} ; $\\hat v$(13, croupier 2, sans as) = ${f3(val(0, 13, 2))} ; $\\hat v$(21, croupier 1, as) = ${f3(val(1, 21, 1))}<br><span class="c-dim">Pour calculer $v_\\pi$ par programmation dynamique, il faudrait toutes les probabilités $p(s',r\\mid s,a)$ du jeu, pénibles à écrire (elles dépendent de la main finale du croupier). Monte Carlo n'a besoin que de <b>simuler</b> des parties. Après 10 000 parties, la surface « as utilisable » reste bruitée : ces états sont rares. Le bond à 20–21 vient de la politique : on ne reste qu'à 20 ou 21.</span>`);
    }
    reset();
  });
})(window.ML);
