/* Chapitre 12 — §6 : échantillonnage préférentiel (une loi p, une loi q, les poids p/q) et Monte Carlo hors politique :
   IS ordinaire contre IS pondéré sur l'exemple de variance infinie de S&B (ex. 5.5). */
(function (ML) {
  'use strict';
  const M = ML.math, C = M.C, ui = ML.ui;
  const f2 = v => M.fmt(v, 2), f3 = v => M.fmt(v, 3);
  const erf = x => { const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
  const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
  const lgFmt = (v, ax) => (ax === 'x' ? (Math.abs(v - Math.round(v)) < 1e-6 ? String(10 ** Math.round(v)) : '') : String(+v.toPrecision(3)));

  // ------------------------------------------------------------------ mc-is
  ML.scene('mc-is', host => {
    const W = ML.widget(host, {
      title: 'Échantillonnage préférentiel : $\\E_{X\\sim p}[f(X)] = \\E_{X\\sim q}[f(X)\\,w(X)]$, $w = p/q$ (slides 17–18)', tag: '1D',
      views: [{ name: 'd', label: 'densités $p$ (cible, blanc) et $q$ (on tire selon $q$, bleu) ; traits verts : échantillons, hauteur ∝ poids $w(x_i)$', style: 'flex:1 1 48%;height:330px' },
        { name: 'e', label: 'estimations au fil de $N$ (log) : $\\hat I_N$ ordinaire (bleu), version normalisée (vert), vraie valeur $I$ (blanc)', style: 'flex:1 1 48%;height:330px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#fff"></i>$p$ et $I$</span><span class="key"><i style="background:#58c4dd"></i>$q$ et $\\hat I_N = \\frac1N\\sum f(x_i)w(x_i)$</span><span class="key"><i style="background:#83c167"></i>$\\sum f(x_i)w(x_i)/\\sum w(x_i)$ et poids</span><span class="key"><i style="background:#f0ac5f"></i>$f(x)$</span>',
    });
    const st = { mp: 0, sp: 1, mq: 1, sq: 1.5, f: 'x', N: 1000, seed: 1, xs: [], runs: [] };
    const pdf = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
    const F = { x: { name: 'f(x) = x', f: x => x, I: () => st.mp }, x2: { name: 'f(x) = x²', f: x => x * x, I: () => st.mp ** 2 + st.sp ** 2 }, tail: { name: 'f(x) = 1{x > 2} (queue)', f: x => (x > 2 ? 1 : 0), I: () => 1 - Phi((2 - st.mp) / st.sp) } };
    const D1 = new ML.Plot2D(W.views.d, { xlim: [-5, 6], ylim: [-0.05, 0.9] });
    const E = new ML.Plot2D(W.views.e, { xlim: [0, 3], ylim: [-1, 1], xlabel: 'N', tickFmt: lgFmt, axisY: -1e9 });
    const run = () => {
      const R = M.rng(st.seed * 101), f = F[st.f].f, w = x => pdf(x, st.mp, st.sp) / pdf(x, st.mq, st.sq);
      st.runs = M.range(8).map(k => {
        let s1 = 0, sw = 0; const xs = [], o = new Float64Array(st.N), nrm = new Float64Array(st.N);
        for (let n = 0; n < st.N; n++) { const x = R.normal(st.mq, st.sq), wx = w(x); s1 += f(x) * wx; sw += wx; o[n] = s1 / (n + 1); nrm[n] = sw > 0 ? s1 / sw : 0; if (k === 0) xs.push([x, wx]); }
        return { o, nrm, xs, sw };
      });
      upd();
    };
    const theo = () => { // variance de f(X)w(X) sous q, par quadrature (ou ∞)
      if (st.sq * st.sq <= st.sp * st.sp / 2) return Infinity;
      const f = F[st.f].f, I = F[st.f].I(); let s = 0; const a = -25, b = 25, n = 6000, h = (b - a) / n;
      for (let i = 0; i <= n; i++) { const x = a + i * h, p = pdf(x, st.mp, st.sp), q = pdf(x, st.mq, st.sq); if (q > 0) s += (i === 0 || i === n ? 0.5 : 1) * f(x) ** 2 * p * p / q; }
      return Math.max(0, s * h - I * I);
    };
    D1.onDraw = p => {
      const xs = st.runs[0].xs, wmax = Math.max(1e-9, ...xs.map(x => x[1]));
      xs.slice(0, 400).forEach(([x, w]) => p.seg(x, 0, x, 0.5 * w / wmax, { color: C.green, width: 1.2, alpha: 0.55 }));
      p.fn(x => pdf(x, st.mq, st.sq), { color: C.blue, width: 2.5 });
      p.fn(x => pdf(x, st.mp, st.sp), { color: '#fff', width: 2.5 });
      const f = F[st.f].f, sc = st.f === 'tail' ? 0.3 : st.f === 'x' ? 0.06 : 0.02;
      p.fn(x => 0.45 + sc * f(x), { color: C.gold, width: 1.5, dash: [5, 4] });
    };
    E.onDraw = p => {
      const I = F[st.f].I(), N = st.N, pts = (arr) => { const out = []; for (let n = 1; n <= N; n = Math.max(n + 1, Math.floor(n * 1.04))) out.push([Math.log10(n), arr[n - 1]]); out.push([Math.log10(N), arr[N - 1]]); return out; };
      st.runs.forEach((r, k) => { p.polyline(pts(r.o), { color: C.blue, width: k ? 1 : 2, alpha: k ? 0.35 : 1 }); });
      p.polyline(pts(st.runs[0].nrm), { color: C.green, width: 2 });
      p.hline(I, { color: '#fff', width: 1.5 });
    };
    const c = W.controls;
    ui.select(c, { label: 'fonction $f$', value: st.f, options: Object.entries(F).map(([k, v]) => [k, v.name]), onChange: v => { st.f = v; run(); } });
    ui.slider(c, { label: 'cible $p$ : moyenne', min: -2, max: 3, step: 0.1, value: st.mp, digits: 1, onInput: v => { st.mp = v; run(); } });
    ui.slider(c, { label: 'cible $p$ : écart-type', min: 0.3, max: 2, step: 0.05, value: st.sp, onInput: v => { st.sp = v; run(); } });
    ui.slider(c, { label: 'proposition $q$ : moyenne', min: -2, max: 4, step: 0.1, value: st.mq, digits: 1, onInput: v => { st.mq = v; run(); } });
    ui.slider(c, { label: 'proposition $q$ : écart-type', min: 0.3, max: 3, step: 0.05, value: st.sq, onInput: v => { st.sq = v; run(); } });
    ui.slider(c, { label: 'nombre d\'échantillons $N$', min: 1, max: 4, step: 0.1, value: Math.log10(st.N), fmt: v => String(Math.round(10 ** v)), onInput: v => { st.N = Math.round(10 ** v); run(); } });
    ui.buttons(c, [{ label: '🎲', primary: true, onClick: () => { st.seed++; run(); } }]);
    const ro = ui.readout(c);
    function upd() {
      const I = F[st.f].I(), r = st.runs[0], est = r.o[st.N - 1], nrm = r.nrm[st.N - 1], v = theo();
      const ws = r.xs.map(x => x[1]), ess = M.sum(ws) ** 2 / Math.max(1e-300, M.sum(ws.map(w => w * w)));
      const all = st.runs.flatMap(rr => [rr.o[st.N - 1], rr.nrm[st.N - 1]]), lo = Math.min(I, ...all), hi = Math.max(I, ...all), d = Math.max(0.2, hi - lo);
      E.setLimits([0, Math.log10(st.N)], [lo - 0.3 * d, hi + 0.3 * d]);
      ro.set(`$I = \\E_p[f] = ${f3(I)}$ · $\\hat I_N = ${f3(est)}$ · normalisé : ${f3(nrm)}<br>$\\mathrm{Var}_q[f(X)w(X)] = $ ${isFinite(v) ? f3(v) + ` ; écart-type de $\\hat I_N$ : $\\sqrt{\\mathrm{Var}/N} = ${f3(Math.sqrt(v / st.N))}$` : '<b class="c-red">infinie</b> (ici $\\sigma_q^2\\le\\sigma_p^2/2$ : les queues de $q$ sont trop fines)'}<br>Taille d'échantillon effective $(\\sum w)^2/\\sum w^2 = ${f2(ess)}$ sur $N = ${st.N}$<br><span class="c-dim">Couverture : $q$ gaussienne couvre toujours le support de $p$. Mais si $q$ met peu de masse là où $p$ en met, quelques poids énormes dominent la somme : l'estimateur reste sans biais, sa variance explose. Rends $q$ plus étroite que $p$ ou décale-la pour le voir.</span>`);
      D1.request(); E.request();
    }
    run();
  });

  // ------------------------------------------------------------------ mc-offpolicy
  ML.scene('mc-offpolicy', host => {
    const W = ML.widget(host, {
      title: 'Hors politique : IS ordinaire contre IS pondéré sur un MDP à un état (S&B ex. 5.5, « variance infinie ») (slides 19–23)', tag: 'MDP',
      views: [{ name: 'e', label: 'estimations de $v_\\pi(s) = 1$ au fil des épisodes (échelle log) : 10 exécutions indépendantes', style: 'flex:1 1 100%;height:320px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#58c4dd"></i>IS ordinaire $\\frac1N\\sum\\rho_iG_i$</span><span class="key"><i style="background:#83c167"></i>IS pondéré $\\sum\\rho_iG_i/\\sum\\rho_i$</span><span class="key"><i style="background:#fff"></i>$v_\\pi(s) = 1$</span>',
    });
    const st = { bl: 0.5, N: 1e5, seed: 1, runs: [] };
    const P = new ML.Plot2D(W.views.e, { xlim: [0, 5], ylim: [0, 3], xlabel: '\\text{épisodes}', tickFmt: lgFmt, axisY: -1e9 });
    const run = () => {
      const R = M.rng(st.seed * 977), bl = st.bl, N = st.N, cps = []; for (let x = 0; x <= Math.log10(N) + 1e-9; x += 0.025) cps.push(Math.round(10 ** x));
      st.runs = M.range(10).map(() => {
        let so = 0, sw = 0, ci = 0; const o = [], w = [];
        for (let n = 1; n <= N; n++) {
          // un épisode sous b : à gauche (prob. bl) on revient en s (0,9, récompense 0) ou on termine (0,1, récompense +1) ; à droite on termine (0)
          let rho = 1, G = 0;
          for (;;) { if (R.u() >= bl) { rho = 0; break; } rho /= bl; if (R.u() < 0.1) { G = 1; break; } }
          so += rho * G; sw += rho;
          while (ci < cps.length && cps[ci] === n) { o.push([Math.log10(n), so / n]); w.push([Math.log10(n), sw > 0 ? so / sw : 0]); ci++; }
          while (ci < cps.length && cps[ci] < n) ci++;
        }
        return { o, w, fo: so / N, fw: sw > 0 ? so / sw : 0 };
      });
      upd();
    };
    P.onDraw = p => {
      st.runs.forEach((r, k) => p.polyline(r.o.map(([x, y]) => [x, Math.min(y, 3.2)]), { color: C.blue, width: k ? 1 : 2, alpha: k ? 0.45 : 1 }));
      p.hline(1, { color: '#fff', width: 1.5, dash: [6, 4] });
      st.runs.forEach((r, k) => p.polyline(r.w, { color: C.green, width: k ? 1.2 : 2.5, alpha: k ? 0.6 : 1 }));
    };
    const c = W.controls;
    ui.slider(c, { label: 'comportement : $b(\\text{gauche}\\mid s)$', min: 0.5, max: 0.99, step: 0.01, value: st.bl, onInput: v => { st.bl = v; run(); } });
    ui.slider(c, { label: 'nombre d\'épisodes', min: 2, max: 5.5, step: 0.5, value: Math.log10(st.N), fmt: v => String(Math.round(10 ** v)), onInput: v => { st.N = Math.round(10 ** v); P.setLimits([0, v], null); run(); } });
    ui.buttons(c, [{ label: '🎲', primary: true, onClick: () => { st.seed++; run(); } }]);
    const ro = ui.readout(c);
    function upd() {
      const r = 0.9 / st.bl, m2 = r < 1 ? (0.1 / 0.9) * r / (1 - r) : Infinity;
      const fo = st.runs.map(x => x.fo), fw = st.runs.map(x => x.fw);
      ro.set(`Après ${st.N.toLocaleString('fr-FR')} épisodes : IS ordinaire de ${f2(Math.min(...fo))} à ${f2(Math.max(...fo))} ; IS pondéré de ${f3(Math.min(...fw))} à ${f3(Math.max(...fw))}<br>Second moment $\\E_b[(\\rho G)^2] = \\frac{0{,}1}{0{,}9}\\sum_{k\\ge1}\\big(\\frac{0{,}9}{b}\\big)^k = $ ${isFinite(m2) ? f2(m2) + ' (fini)' : '<b class="c-red">∞</b>'} : la variance de l'IS ordinaire est ${isFinite(m2) ? 'finie' : 'infinie'} (finie seulement si $b(\\text{gauche})\\gt0{,}9$).<br><span class="c-dim">Le MDP : un état $s$ ; « droite » termine (récompense 0) ; « gauche » revient en $s$ avec probabilité 0,9 ou termine avec +1. La cible $\\pi$ va toujours à gauche, donc $v_\\pi(s) = 1$. Un épisode qui finit à droite a $\\rho = 0$ ; sinon $\\rho = (1/b)^k$ pour $k$ pas à gauche. Tous les retours non nuls valent 1 : l'IS pondéré vaut exactement 1 dès le premier épisode utile (biaisé en théorie, mais ici sans erreur). L'IS ordinaire est sans biais mais ne se stabilise jamais quand $b\\le0{,}9$ : de rares épisodes très longs ont des poids gigantesques. Mise à jour incrémentale de l'IS pondéré : $C_N = C_{N-1}+W_N$, $V_N = V_{N-1}+\\frac{W_N}{C_N}(G_N-V_{N-1})$.</span>`);
      P.request();
    }
    run();
  });
})(window.ML);
