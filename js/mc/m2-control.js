/* Chapitre 12 — §4–6 : contrôle Monte Carlo sur la falaise (départs exploratoires, ε-soft, hors politique)
   et la preuve d'amélioration ε-gloutonne vue sur des barres. */
(function (ML) {
  'use strict';
  const M = ML.math, C = M.C, ui = ML.ui, D = ML.dp, MC = ML.mc, RL = ML.rl;
  const f2 = v => M.fmt(v, 2), f3 = v => M.fmt(v, 3);

  // ------------------------------------------------------------------ mc-control
  ML.scene('mc-control', host => {
    const W = ML.widget(host, {
      title: 'Contrôle Monte Carlo sur la falaise : départs exploratoires, politique $\\varepsilon$-soft, ou hors politique (slides 10, 14, 25)', tag: 'MDP',
      views: [{ name: 'g', label: 'couleur : $\\max_aQ(s,a)$ ; flèches : $\\argmax_aQ$ ; jaune : chemin glouton depuis le départ ; vert : dernier épisode', style: 'flex:1 1 50%;height:330px' },
        { name: 'c', label: 'au fil des épisodes : retour des épisodes (moyenne glissante) et valeur exacte depuis le départ', style: 'flex:1 1 46%;height:330px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#58c4dd"></i>retour moyen des 50 derniers épisodes (politique qui agit, départs variés)</span><span class="key"><i style="background:#f4d345"></i>$v$ exacte de la politique gloutonne</span><span class="key"><i style="background:#83c167"></i>$v$ exacte de la politique $\\varepsilon$-gloutonne</span><span class="key"><i style="background:#fff"></i>$v_*(\\text{départ})$</span><span class="key"><i style="background:#5cd0b3"></i>meilleure politique $\\varepsilon$-soft</span>',
    });
    let env = MC.cliff();
    const nS = env.m.S.length, s0 = env.start;
    const st = { slip: 0, meth: 'eps', eps: 0.1, rstart: true, q0: -150, R: M.rng(11), Q: null, N: null, Cw: null, pi: null, nEp: 0, rets: [], curve: [], last: null, lastUsed: 0 };
    const greedyFirst = q => { const mx = Math.max(...q); return q.findIndex(v => v >= mx - 1e-12); };
    const softOpt = eps => { // optimum parmi les politiques ε-soft : V(s) = (1−ε) max_a q + ε moyenne_a q
      let V = M.zeros(nS);
      for (let k = 0; k < 3000; k++) { let d = 0; const W2 = V.slice(); for (const s of env.live) { const q = [0, 1, 2, 3].map(a => D.qsa(env, V, 1, s, a)), v = (1 - eps) * Math.max(...q) + eps * M.mean(q); d = Math.max(d, Math.abs(v - V[s])); W2[s] = v; } V = W2; if (d < 1e-9) break; }
      return V[s0];
    };
    let vStar = D.vstar(env, 1)[s0];
    let vSoft = softOpt(st.eps);
    const reset = () => {
      st.Q = M.mat(nS, 4, st.q0); st.N = M.mat(nS, 4, 0); st.Cw = M.mat(nS, 4, 0); st.pi = env.m.S.map(() => st.R.int(4)); st.aStar = env.m.S.map(() => st.R.int(4));
      st.nEp = 0; st.rets = []; st.curve = []; st.last = null; st.lastUsed = 0; vSoft = softOpt(st.eps); measure(); upd();
    };
    const tgtPi = () => D.detPi(env.m.S.map((_, s) => greedyFirst(st.Q[s])));
    const epsPi = () => env.m.S.map((_, s) => MC.epsPolicy(st.Q[s], st.eps, greedyFirst(st.Q[s])));
    const measure = () => {
      const vg = D.exactV(env, tgtPi(), 1), ve = st.meth !== 'es' ? D.exactV(env, epsPi(), 1) : null;
      st.curve.push({ n: st.nEp, g: vg ? vg[s0] : null, e: ve ? ve[s0] : null });
    };
    const one = () => {
      const R = st.R, Q = st.Q, eps = st.eps;
      let ep;
      if (st.meth === 'es') {
        const sS = env.live[R.int(env.live.length)], aS = R.int(4);
        ep = MC.episode(env, s => st.pi[s], R, { s0: sS, a0: aS, maxT: 200 });
      } else {
        const bprob = [], start = st.rstart ? env.live[R.int(env.live.length)] : s0;
        ep = MC.episode(env, s => { const pr = MC.epsPolicy(Q[s], eps, st.meth === 'off' ? greedyFirst(Q[s]) : st.aStar[s]); const a = MC.sample(pr, R); bprob.push(pr[a]); return a; }, R, { s0: start, maxT: 500 });
        // la première action est tirée avant l'appel du pas 0 : bprob est aligné sur A_0, A_1, …
        ep.b = bprob;
      }
      const T = ep.S.length; let G = 0;
      if (st.meth === 'off') {
        let Wt = 1; st.lastUsed = 0;
        for (let t = T - 1; t >= 0; t--) {
          G = G + ep.Rw[t]; const s = ep.S[t], a = ep.A[t];
          st.Cw[s][a] += Wt; Q[s][a] += Wt / st.Cw[s][a] * (G - Q[s][a]); st.lastUsed++;
          if (a !== greedyFirst(Q[s])) break;
          Wt /= ep.b[t];
        }
      } else {
        const firstT = new Map(); ep.S.forEach((s, t) => { const k = s * 4 + ep.A[t]; if (!firstT.has(k)) firstT.set(k, t); });
        for (let t = T - 1; t >= 0; t--) {
          G = G + ep.Rw[t]; const s = ep.S[t], a = ep.A[t];
          if (firstT.get(s * 4 + a) !== t) continue;
          st.N[s][a]++; Q[s][a] += (G - Q[s][a]) / st.N[s][a];
          if (st.meth === 'es') st.pi[s] = MC.argmaxR(Q[s], R); else st.aStar[s] = MC.argmaxR(Q[s], R);
        }
      }
      st.nEp++; st.rets.push(M.sum(ep.Rw)); st.last = ep;
      if (st.nEp % 25 === 0) measure();
    };
    const many = n => { for (let k = 0; k < n; k++) one(); upd(); };
    const greedyPath = () => { const path = [s0]; let s = s0; for (let k = 0; k < 40; k++) { const a = greedyFirst(st.Q[s]), [s2] = env.m.T[s][a].reduce((x, y) => (y[2] > x[2] ? y : x)); path.push(s2); if (env.term[s2] || s2 === s) break; s = s2; } return path; };
    const P = new ML.Plot2D(W.views.g, D.lims(env));
    const Cv = new ML.Plot2D(W.views.c, { xlim: [0, 500], ylim: [-60, 0], xlabel: '\\text{épisodes}', axisY: -1e9 });
    P.onDraw = p => {
      const v = st.Q.map(q => Math.max(...q));
      D.draw(p, env, { v, pi: D.detPi(env.m.S.map((_, s) => greedyFirst(st.Q[s]))), scale: 25, dec: 1, path: st.last ? [...st.last.S] : null, pathColor: C.green });
      const gp = greedyPath(); p.polyline(gp.map(i => { const [x, y] = D.cellXY(env, i); return [x + 0.5 + 0.08, y + 0.5 + 0.08]; }), { color: C.yellow, width: 3, alpha: 0.9 });
    };
    Cv.onDraw = p => {
      p.hline(vStar, { color: '#fff', width: 1.2, dash: [6, 4] });
      if (st.meth !== 'es') p.hline(vSoft, { color: C.teal, width: 1.2, dash: [6, 4] });
      const r = st.rets, ma = []; let s = 0; for (let i = 0; i < r.length; i++) { s += r[i]; if (i >= 50) s -= r[i - 50]; if (i % Math.max(1, Math.floor(r.length / 400)) === 0 || i === r.length - 1) ma.push([i + 1, s / Math.min(i + 1, 50)]); }
      p.polyline(ma, { color: C.blue, width: 1.8 });
      p.polyline(st.curve.map(x => (x.g == null ? null : [x.n, x.g])), { color: C.yellow, width: 2.2 });
      p.polyline(st.curve.map(x => (x.e == null ? null : [x.n, x.e])), { color: C.green, width: 2.2 });
    };
    const c = W.controls;
    ui.select(c, { label: 'environnement', value: '0', options: [['0', 'falaise déterministe'], ['0.02', 'falaise glissante : 2 % de pas au hasard']], onChange: v => { st.slip = +v; env = MC.cliff(st.slip); vStar = D.vstar(env, 1)[s0]; reset(); } });
    ui.select(c, { label: 'méthode', value: st.meth, options: [['es', 'MC ES : départs exploratoires, π gloutonne (slide 10)'], ['eps', 'on-policy, ε-soft, sans départs exploratoires (slide 14)'], ['off', 'off-policy : b ε-soft, cible π gloutonne, IS pondéré (slide 25)']], onChange: v => { st.meth = v; reset(); } });
    ui.slider(c, { label: '$\\varepsilon$ (exploration)', min: 0.01, max: 0.5, step: 0.01, value: st.eps, onInput: v => { st.eps = v; reset(); } });
    ui.check(c, { label: 'état de départ tiré au hasard (loi initiale uniforme ; sinon toujours la case départ)', value: st.rstart, onChange: v => { st.rstart = v; reset(); } });
    ui.select(c, { label: 'initialisation $Q_0(s,a)$', value: String(st.q0), options: [['-150', '−150 (pessimiste)'], ['0', '0']], onChange: v => { st.q0 = +v; reset(); } });
    ui.player(c, { speed: 6, step: () => { many(20); return st.nEp < 200000; }, reset });
    ui.buttons(c, [{ label: '+1 épisode', onClick: () => many(1) }, { label: '+1 000', primary: true, onClick: () => many(1000) }, { label: '+10 000', onClick: () => many(10000) }]);
    const ro = ui.readout(c);
    function upd() {
      Cv.setLimits([0, Math.max(500, st.nEp * 1.05)], [-60, 0]);
      const last = st.curve[st.curve.length - 1], gp = greedyPath(), reached = env.term[gp[gp.length - 1]] && !(gp[gp.length - 1] in env.pits);
      const meth = { es: 'Chaque épisode part d\'une paire $(S_0,A_0)$ tirée au hasard puis suit $\\pi$ gloutonne : toutes les paires sont visitées sans que $\\pi$ explore.', eps: `La politique qui agit est $\\varepsilon$-gloutonne : elle apprend la meilleure politique <b>qui explore</b>. Près du précipice, un pas au hasard coûte cher : elle préfère souvent un chemin plus long, loin du bord (optimum $\\varepsilon$-soft : ${f2(vSoft)}).${st.rstart ? '' : ' <b>Départ fixe</b> : les cases loin du départ ne sont presque jamais visitées, et la politique peut rester bloquée sur « sauter tout de suite dans le précipice », car tout le reste semble pire avec les moyennes accumulées.'}`, off: `On agit avec $b$ $\\varepsilon$-gloutonne mais on apprend la politique gloutonne $\\pi$${last && last.g == null ? '. <b class="c-gold">Ici la cible tourne en rond quelque part</b> : une paire qui boucle (se cogner au mur) a reçu une bonne estimation quand elle était exploratoire ; devenue gloutonne, elle n\'apparaît plus jamais dans une fin d\'épisode entièrement gloutonne (il faut une action exploratoire pour sortir de la boucle), donc elle n\'est plus corrigée. C\'est une vraie faiblesse de la méthode sur un environnement déterministe ; essaie la falaise glissante, où le hasard fait sortir des boucles.' : ' : le chemin jaune tend vers le bord du précipice (optimal, mais risqué pour une politique qui explore).'} Seule la fin des épisodes sert (sortie anticipée dès que $A_t\\ne\\pi(S_t)$) : dernier épisode, ${st.lastUsed} pas utilisés sur ${st.last ? st.last.S.length : 0}.${st.q0 === 0 ? ' <b>Avec $Q_0 = 0$</b>, une paire jamais mise à jour paraît la meilleure (tous les vrais retours sont négatifs) : si c\'est « se cogner au mur », la cible tourne en rond, et la sortie anticipée empêche cette paire d\'être jamais corrigée.' : ' $Q_0 = -150$ : une paire jamais essayée ne paraît pas meilleure que les autres.'}` }[st.meth];
      ro.set(`${st.nEp.toLocaleString('fr-FR')} épisodes${st.last ? ` · dernier : ${st.last.S.length} pas, retour ${M.sum(st.last.Rw)}${st.last.cut ? ' (coupé à la limite de longueur)' : ''}` : ''}<br>Politique gloutonne depuis le départ : ${reached ? `atteint le but en ${gp.length - 1} pas` : 'n\'atteint pas encore le but'} ; valeur exacte ${last && last.g != null ? f2(last.g) : '−∞ (dans au moins une case, la politique gloutonne tourne en rond et l\'épisode ne finit jamais)'}${st.meth !== 'es' && last && last.e != null ? ` ; politique $\\varepsilon$-gloutonne : ${f2(last.e)}` : ''}<br>$v_*(\\text{départ}) = ${f2(vStar)}$${st.slip ? '' : ' (longer le bord, 8 pas)'}<br><span class="c-dim">${meth} Les moyennes de retours sont mises à jour sur place : $Q\\leftarrow Q+\\frac1N(G-Q)$ est la moyenne de la liste Returns, sans la stocker.</span>`);
      P.request(); Cv.request();
    }
    reset();
  });

  // ------------------------------------------------------------------ mc-soft
  ML.scene('mc-soft', host => {
    const W = ML.widget(host, {
      title: 'Pourquoi l\'amélioration $\\varepsilon$-gloutonne marche : $\\sum_a\\pi\'(a\\mid s)q_\\pi(s,a)\\ge v_\\pi(s)$ (slide 13)', tag: '1D',
      views: [{ name: 'b', label: 'pour chaque action : $\\pi(a\\mid s)$ (bleu), $\\eta(a\\mid s)$ (violet), $\\pi\'(a\\mid s)$ (jaune) ; au-dessus : $q_\\pi(s,a)$', style: 'flex:1 1 100%;height:280px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#58c4dd"></i>$\\pi$ : une politique $\\varepsilon$-soft quelconque</span><span class="key"><i style="background:#9a72ac"></i>$\\eta = (\\pi-\\varepsilon/|\\mathcal A|)/(1-\\varepsilon)$</span><span class="key"><i style="background:#f4d345"></i>$\\pi\'$ : $\\varepsilon$-gloutonne</span><span class="key"><i style="background:#888"></i>plancher $\\varepsilon/|\\mathcal A|$</span>',
    });
    const st = { eps: 0.2, seed: 2, q: null, eta: null };
    const gen = () => { const R = M.rng(st.seed * 31); st.q = M.range(4).map(() => R.int(11) - 3); const w = M.range(4).map(() => -Math.log(R.u() + 1e-9)), s = M.sum(w); st.eta = w.map(x => x / s); upd(); };
    const P = new ML.Plot2D(W.views.b, { xlim: [-0.6, 3.6], ylim: [0, 1.15], gridStep: [1, 0.25], tickFmt: (v, ax) => (ax === 'x' ? (Math.abs(v - Math.round(v)) < 1e-6 && v >= 0 && v <= 3 ? 'a' + (Math.round(v) + 1) : '') : String(+v.toFixed(2))) });
    const pols = () => {
      const n = 4, e = st.eps, pi = st.eta.map(x => e / n + (1 - e) * x), best = st.q.indexOf(Math.max(...st.q)), pi2 = st.q.map((_, a) => (a === best ? 1 - e + e / n : e / n));
      return { pi, pi2, best };
    };
    P.onDraw = p => {
      const { pi, pi2, best } = pols(), w = 0.22;
      p.hline(st.eps / 4, { color: '#888', width: 1, dash: [4, 4] });
      [0, 1, 2, 3].forEach(a => {
        p.rect(a - 1.5 * w, 0, a - 0.5 * w, pi[a], { color: C.blue, width: 1, fill: C.blue, fillAlpha: 0.7 });
        p.rect(a - 0.5 * w, 0, a + 0.5 * w, st.eta[a], { color: C.purple, width: 1, fill: C.purple, fillAlpha: 0.6 });
        p.rect(a + 0.5 * w, 0, a + 1.5 * w, pi2[a], { color: C.yellow, width: 1, fill: C.yellow, fillAlpha: 0.7 });
        p.tex('q' + a, a, 1.08, `q = ${st.q[a]}`, { color: a === best ? C.yellow : '#ddd', size: 13 });
      });
    };
    const c = W.controls;
    ui.slider(c, { label: '$\\varepsilon$', min: 0, max: 1, step: 0.05, value: st.eps, onInput: v => { st.eps = v; upd(); } });
    ui.buttons(c, [{ label: '🎲 autres $q_\\pi$ et $\\pi$', primary: true, onClick: () => { st.seed++; gen(); } }]);
    const ro = ui.readout(c);
    function upd() {
      const { pi, pi2 } = pols(), e = st.eps, n = 4, sq = M.sum(st.q), mx = Math.max(...st.q);
      const lhs = M.sum(pi2.map((p, a) => p * st.q[a])), mid = e / n * sq + (1 - e) * M.sum(st.eta.map((x, a) => x * st.q[a])), v = M.sum(pi.map((p, a) => p * st.q[a]));
      ro.set(`$\\sum_a\\pi'(a\\mid s)q_\\pi(s,a) = \\frac{\\varepsilon}{|\\mathcal A|}\\sum_aq_\\pi+(1-\\varepsilon)\\max_aq_\\pi = ${f2(e / n)}\\times${sq}+${f2(1 - e)}\\times${mx} = <b>${f3(lhs)}</b>$<br>$\\ge\\frac{\\varepsilon}{|\\mathcal A|}\\sum_aq_\\pi+(1-\\varepsilon)\\sum_a\\eta(a\\mid s)q_\\pi(s,a) = ${f3(mid)}$<br>$= \\sum_a\\pi(a\\mid s)q_\\pi(s,a) = v_\\pi(s) = <b>${f3(v)}</b>$ ✓<br><span class="c-dim">Toute politique $\\varepsilon$-soft s'écrit « plancher $\\varepsilon/|\\mathcal A|$ + $(1-\\varepsilon)\\times$ une loi $\\eta$ ». L'$\\varepsilon$-gloutonne garde le même plancher et met tout le reste sur la meilleure action : le maximum bat n'importe quelle moyenne pondérée par $\\eta$. Avec $\\varepsilon = 0$, on retrouve l'amélioration gloutonne ; avec $\\varepsilon = 1$, les deux politiques sont uniformes et l'inégalité est une égalité.</span>`);
      P.request();
    }
    gen();
  });
})(window.ML);
