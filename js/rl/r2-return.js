/* Chapitre 10 — §4 : le retour actualisé G_t, le rôle de γ, la récurrence G_t = R_{t+1} + γ G_{t+1} et la borne R_max / (1 − γ) */
(function (ML) {
  'use strict';
  const M = ML.math, C = M.C, ui = ML.ui;
  const f3 = v => M.fmt(v, 3);
  const N = 40;
  const SEQ = {
    const: ['+1 à chaque pas', () => M.range(N).map(() => 1)],
    late: ['0, puis +10 au pas 12 seulement', () => M.range(N).map(k => (k === 11 ? 10 : 0))],
    goal: ['−1 par pas jusqu\'au but (pas 8), puis 0', () => M.range(N).map(k => (k < 8 ? -1 : 0))],
    alt: ['alternance +1, −1', () => M.range(N).map(k => (k % 2 ? -1 : 1))],
    rand: ['aléatoire dans [−1, 1]', s => { const R = M.rng(s); return M.range(N).map(() => +(2 * R.u() - 1).toFixed(2)); }],
    tempt: ['+1 tout de suite puis 0, ou… (voir 2ᵉ suite)', () => M.range(N).map(k => (k === 0 ? 1 : 0))],
  };
  const ALT = () => M.range(N).map(k => (k === 0 ? 0 : 0.3)); // suite concurrente : 0 puis +0,3 à chaque pas

  ML.scene('rl-return', host => {
    const W = ML.widget(host, {
      title: 'Le retour $G_t = \\sum_{k\\ge0}\\gamma^kR_{t+k+1}$ : poids $\\gamma^k$, sommes partielles et borne $R_{\\max}/(1-\\gamma)$ (slides 12–13)', tag: '1D',
      views: [{ name: 'b', label: 'récompenses $R_{t+k+1}$ (barres claires) et contributions $\\gamma^kR_{t+k+1}$ (barres pleines) ; courbe : $\\gamma^k$', cls: 'short', style: 'flex:1 1 100%;height:220px' },
        { name: 's', label: 'sommes partielles $\\sum_{j\\lt n}\\gamma^jR_{t+j+1}$ : elles convergent vers $G_t$', cls: 'short', style: 'flex:1 1 100%;height:220px' }],
      controls: true,
      foot: '<span class="key"><i style="background:#f4d345"></i>$\\gamma^k$</span><span class="key"><i style="background:#58c4dd"></i>$\\gamma^kR_{t+k+1}$</span><span class="key"><i style="background:#83c167"></i>somme partielle</span><span class="key"><i style="background:#fc6255"></i>$\\pm R_{\\max}/(1-\\gamma)$</span><span class="key"><i style="background:#d147bd"></i>2ᵉ suite (comparaison)</span>',
    });
    const st = { seq: 'const', g: 0.9, seed: 1, r: SEQ.const[1](), fin: false, T: 10 };
    const B = new ML.Plot2D(W.views.b, { xlim: [-0.8, N], ylim: [-1.3, 1.3], xlabel: 'k' });
    const S = new ML.Plot2D(W.views.s, { xlim: [-0.8, N], ylim: [-1, 11], xlabel: 'n' });
    const disc = (k, g) => (st.fin && k >= st.T ? 0 : g ** k);
    const partial = (r, g) => { const out = [0]; r.forEach((x, k) => out.push(out[k] + disc(k, g) * x)); return out; };
    B.onDraw = p => {
      p.hline(0, { color: '#666', width: 1 });
      st.r.forEach((x, k) => {
        p.rect(k - 0.38, 0, k + 0.38, x, { color: '#777', width: 1, fill: '#888', fillAlpha: 0.25 });
        const w = disc(k, st.g) * x; if (Math.abs(w) > 1e-9) p.rect(k - 0.38, 0, k + 0.38, w, { color: C.blue, width: 1, fill: C.blue, fillAlpha: 0.75 });
      });
      const sc = Math.max(1, ...st.r.map(Math.abs));
      p.polyline(M.range(N).map(k => [k, sc * disc(k, st.g)]), { color: C.yellow, width: 2 });
      if (st.fin) p.vline(st.T - 0.5, { color: C.gold, width: 1.5, dash: [5, 4] });
      if (st.seq === 'tempt') ALT().forEach((x, k) => p.point(k, disc(k, st.g) * x, { color: C.pink, r: 3 }));
    };
    S.onDraw = p => {
      const ps = partial(st.r, st.g), Rm = Math.max(...st.r.map(Math.abs)), bd = st.g < 1 ? Rm / (1 - st.g) : null;
      p.hline(0, { color: '#666', width: 1 });
      if (bd != null && !st.fin) { p.hline(bd, { color: C.red, width: 1.5, dash: [6, 4] }); p.hline(-bd, { color: C.red, width: 1.5, dash: [6, 4] }); }
      p.polyline(ps.map((v, n) => [n, v]), { color: C.green, width: 2.5 });
      ps.forEach((v, n) => p.point(n, v, { color: C.green, r: 2.5 }));
      if (st.seq === 'tempt') p.polyline(partial(ALT(), st.g).map((v, n) => [n, v]), { color: C.pink, width: 2 });
      p.hline(ps[N], { color: C.green, width: 1, dash: [3, 4], alpha: 0.7 });
    };
    const c = W.controls;
    ui.select(c, { label: 'récompenses $R_{t+1},R_{t+2},\\dots$', value: st.seq, options: Object.entries(SEQ).map(([k, v]) => [k, v[0]]), onChange: v => { st.seq = v; st.r = SEQ[v][1](st.seed); upd(); } });
    const gS = ui.slider(c, { label: 'facteur d\'actualisation $\\gamma$', min: 0, max: 1, step: 0.01, value: st.g, onInput: v => { st.g = v; upd(); } });
    ui.buttons(c, [{ label: '$\\gamma = 0$', onClick: () => { st.g = 0; gS.set(0); upd(); } }, { label: '$\\gamma = 0{,}5$', onClick: () => { st.g = 0.5; gS.set(0.5); upd(); } }, { label: '$\\gamma = 0{,}9$', onClick: () => { st.g = 0.9; gS.set(0.9); upd(); } }, { label: '$\\gamma = 0{,}99$', onClick: () => { st.g = 0.99; gS.set(0.99); upd(); } }]);
    ui.check(c, { label: 'horizon fini $T$ ($G_t$ s\'arrête après $T$ récompenses)', value: st.fin, onChange: v => { st.fin = v; upd(); } });
    ui.slider(c, { label: 'horizon $T$', min: 1, max: 30, step: 1, value: st.T, digits: 0, onInput: v => { st.T = Math.round(v); upd(); } });
    ui.buttons(c, [{ label: 'autre suite aléatoire', onClick: () => { st.seed++; if (st.seq === 'rand') { st.r = SEQ.rand[1](st.seed); upd(); } } }]);
    const ro = ui.readout(c);
    function upd() {
      const ps = partial(st.r, st.g), G0 = ps[N], Rm = Math.max(...st.r.map(Math.abs));
      const L = st.fin ? Math.max(0, st.T - 1) : N - 1, G1 = M.sum(M.range(L).map(k => st.g ** k * st.r[k + 1])); // G_{t+1} : la même suite décalée d'un pas
      const sc = Math.max(1, ...st.r.map(Math.abs));
      B.setLimits(null, [Math.min(-0.3, ...st.r) * 1.15 - 0.1, Math.max(sc, ...st.r) * 1.15 + 0.1]);
      const bd = st.g < 1 && !st.fin ? Rm / (1 - st.g) : null, ext = [...ps, bd ?? 0, -(bd ?? 0)];
      S.setLimits(null, [Math.min(...ext, -0.5) * 1.1 - 0.2, Math.max(...ext, 0.5) * 1.1 + 0.2]);
      const fin = st.fin ? `Horizon fini $T = ${st.T}$ : $G_t = \\sum_{k\\lt T}\\gamma^kR_{t+k+1}$, et $\\gamma = 1$ est permis.` : (st.g >= 1 ? '<b class="c-red">$\\gamma = 1$ sur un horizon infini</b> : la somme peut diverger (ici, seuls les 40 premiers termes sont tracés). Il faut $\\gamma\\lt1$, ou un horizon fini.' : `Borne : $|G_t|\\le R_{\\max}/(1-\\gamma) = ${f3(Rm)}/${f3(1 - st.g)} = ${f3(Rm / (1 - st.g))}$ · horizon effectif $1/(1-\\gamma) = ${f3(1 / (1 - st.g))}$ pas.`);
      const tempt = st.seq === 'tempt' ? `<br>Comparaison avec la suite rose (0, puis +0,3 à chaque pas) : $G^{\\text{rose}} = ${f3(partial(ALT(), st.g)[N])}$ ${partial(ALT(), st.g)[N] > G0 ? '&gt;' : '≤'} $G = ${f3(G0)}$. ${partial(ALT(), st.g)[N] > G0 ? 'Avec ce $\\gamma$, l\'agent préfère attendre.' : 'Avec ce $\\gamma$, l\'agent préfère le +1 immédiat (myope).'}` : '';
      ro.set(`$G_t\\approx\\sum_{k\\lt ${N}}\\gamma^kR_{t+k+1}$ = <b>${f3(G0)}</b>${!st.fin && st.g < 1 ? ` (termes négligés : au plus $\\gamma^{${N}}R_{\\max}/(1-\\gamma) = ${f3(st.g ** N * Rm / (1 - st.g))}$)` : ''}<br>Récurrence : $R_{t+1}+\\gamma G_{t+1} = ${f3(st.r[0])}+${f3(st.g)}\\times${f3(G1)} = ${f3(st.r[0] + st.g * G1)}$ $= G_t$ ${st.fin ? '(horizon fini : $G_{t+1}$ a un terme de moins que $G_t$)' : ''}<br>${fin}${tempt}<br><span class="c-dim">$\\gamma = 0$ : seule $R_{t+1}$ compte. $\\gamma$ proche de 1 : les récompenses lointaines comptent presque autant que les proches.</span>`);
      B.request(); S.request();
    }
    upd();
  });
})(window.ML);
