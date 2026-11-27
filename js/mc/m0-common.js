/* Chapitre 12 — outils communs : épisodes sur une grille (ML.dp.gridEnv), grille « falaise », blackjack de S&B (ex. 5.1),
   argmax avec départage aléatoire, politiques ε-gloutonnes. S'appuie sur ML.dp (js/dp/d0-common.js). */
(function (ML) {
  'use strict';
  const M = ML.math, D = ML.dp;

  // ------------------------------------------------------------ grilles
  // falaise 4×7 : départ en bas à gauche, but en bas à droite, cinq cases de précipice entre les deux (−100 en plus du −1)
  const cliff = (slip = 0) => D.gridEnv({ key: 'cliff', name: 'falaise 4×7', rows: 4, cols: 7, step: -1, start: 21, slip, goals: { 27: 0 }, pits: { 22: -100, 23: -100, 24: -100, 25: -100, 26: -100 }, lab: { 27: 'but' }, gamma: 1 });
  // tirage d'une transition (s', r) selon p(·, · | s, a)
  const stepEnv = (env, s, a, R) => { let u = R.u(); const tr = env.m.T[s][a]; for (const t of tr) { u -= t[2]; if (u < 0) return t; } return tr[tr.length - 1]; };
  // un épisode : act(s) renvoie une action ; s0, a0 optionnels (départ exploratoire) ; maxT coupe les épisodes trop longs
  // renvoie { S: [S_0..S_{T-1}], A: [A_0..A_{T-1}], Rw: [R_1..R_T], cut }
  const episode = (env, act, R, o = {}) => {
    const S = [], A = [], Rw = []; let s = o.s0 ?? (env.start ?? env.live[R.int(env.live.length)]), a = o.a0 ?? act(s), cut = false;
    for (let t = 0; ; t++) {
      if (t >= (o.maxT || 300)) { cut = true; break; }
      const [s2, r] = stepEnv(env, s, a, R); S.push(s); A.push(a); Rw.push(r);
      if (env.term[s2]) break;
      s = s2; a = act(s);
    }
    return { S, A, Rw, cut };
  };
  // argmax avec départage aléatoire
  const argmaxR = (q, R) => { const mx = Math.max(...q), b = []; q.forEach((v, i) => { if (v >= mx - 1e-12) b.push(i); }); return b.length === 1 ? b[0] : b[R.int(b.length)]; };
  const epsPolicy = (q, eps, aStar) => q.map((_, a) => (a === aStar ? 1 - eps + eps / q.length : eps / q.length));
  const sample = (probs, R) => { let u = R.u(); for (let i = 0; i < probs.length; i++) { u -= probs[i]; if (u < 0) return i; } return probs.length - 1; };

  // ------------------------------------------------------------ blackjack (S&B ex. 5.1)
  // paquet infini : 1 (as) … 9, et 10 avec probabilité 4/13 ; le joueur tire tant que sa somme < 12 (sans décision),
  // le croupier tire jusqu'à 17. État (as utilisable, somme du joueur 12–21, carte visible du croupier 1–10).
  const card = R => Math.min(10, 1 + R.int(13));
  const handVal = cards => { let s = M.sum(cards), ua = false; if (cards.includes(1) && s + 10 <= 21) { s += 10; ua = true; } return [s, ua]; };
  // stickAt : le joueur reste à partir de cette somme ; renvoie { states: [[ua, sum, dealer]], r }
  const bjEpisode = (R, stickAt = 20, init = null) => {
    let pc = init ? init.cards.slice() : [card(R), card(R)];
    const dc = [init ? init.dealer : card(R), card(R)];
    while (handVal(pc)[0] < 12) pc.push(card(R));
    const states = [];
    // naturel (21 avec deux cartes)
    if (pc.length === 2 && handVal(pc)[0] === 21) { states.push([1, 21, dc[0]]); return { states, r: handVal(dc)[0] === 21 ? 0 : 1 }; }
    for (;;) {
      const [s, ua] = handVal(pc); if (s > 21) return { states, r: -1 };
      states.push([ua ? 1 : 0, s, dc[0]]);
      if (s >= stickAt) break;
      pc.push(card(R));
    }
    while (handVal(dc)[0] < 17) dc.push(card(R));
    const ps = handVal(pc)[0], ds = handVal(dc)[0];
    return { states, r: ds > 21 || ps > ds ? 1 : ps === ds ? 0 : -1 };
  };

  ML.mc = { cliff, stepEnv, episode, argmaxR, epsPolicy, sample, card, handVal, bjEpisode };
})(window.ML);
