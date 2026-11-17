/* Exercices — Chapitre 10 : RL, formulation MDP (noyau, politique, retour, v_π, q_π, optimalité, Bellman), format « sujet d'examen » */
(function (ML) {
  'use strict';
  const R = String.raw, M = ML.math;
  const MDP = R`<p class="hyp"><b>Cadre.</b> MDP fini $(\mathcal S,\mathcal A,\mathcal R,p,d_0)$, noyau $p(s',r\mid s,a)$, politique $\pi(a\mid s)$, facteur $0\le\gamma\lt1$, retour $G_t = \sum_{k\ge0}\gamma^kR_{t+k+1}$.</p>`;
  const pick = (r, a) => a[r.int(a.length)];

  // tirages partagés avec la version anglaise (en-ch10.js)
  const G = ML.EX.rl10 = {
    kernel: r => {
      const p1 = (1 + r.int(4)) / 10, p2 = (1 + r.int(3)) / 10, p3 = +(1 - p1 - p2).toFixed(1);
      const r1 = r.int(6) - 1, r2 = r1 + 1 + r.int(3), r3 = r.int(7) - 3;
      return { p1, p2, p3, r1, r2, r3, ps1: p1 + p2, ps2: p3, rsa: p1 * r1 + p2 * r2 + p3 * r3, rs1: (p1 * r1 + p2 * r2) / (p1 + p2) };
    },
    ret: r => {
      const Rw = [0, 1, 2, 3].map(() => r.int(8) - 2), g = pick(r, [0.5, 0.8, 0.9]);
      const G3 = Rw[3], G2 = Rw[2] + g * G3, G1 = Rw[1] + g * G2, G0 = Rw[0] + g * G1, Rm = Math.max(1, ...Rw.map(Math.abs));
      return { Rw, g, G2, G1, G0, Rm, bd: Rm / (1 - g) };
    },
    vq: r => {
      const q = r.shuffle(M.range(12)).slice(0, 3).map(x => x - 3), pi = r.shuffle([0.2, 0.3, 0.5]);
      const v = M.sum(q.map((x, i) => x * pi[i])), best = q.indexOf(Math.max(...q));
      return { q, pi, v, mx: q[best], best: best + 1 };
    },
    qv: r => {
      const p = (2 + r.int(7)) / 10, r1 = r.int(7) - 2, r2 = r.int(7) - 2, v1 = r.int(11), v2 = r.int(11), g = pick(r, [0.5, 0.9]);
      const rsa = p * r1 + (1 - p) * r2, ev = p * v1 + (1 - p) * v2;
      return { p, r1, r2, v1, v2, g, rsa, ev, q: rsa + g * ev };
    },
    cyc: r => {
      let a, b; do { a = r.int(8) - 2; b = r.int(8) - 2; } while (a === b);
      const g = pick(r, [0.5, 0.8, 0.9]), d = 1 - g * g;
      return { a, b, g, v1: (a + g * b) / d, v2: (b + g * a) / d };
    },
    one: r => {
      const rw = r.shuffle(M.range(9)).slice(0, 3).map(x => x - 2), g = pick(r, [0.5, 0.8, 0.9]);
      const vs = Math.max(...rw) / (1 - g), lo = Math.min(...rw);
      return { rw, g, vs, qlo: lo + g * vs, lo, vu: M.mean(rw) / (1 - g) };
    },
    robot: r => {
      for (;;) {
        const al = pick(r, [0.7, 0.8, 0.9]), be = pick(r, [0.2, 0.4, 0.6, 0.8]), rs = pick(r, [2, 3]), rw = 1, g = 0.9;
        let h = 0, l = 0;
        for (let k = 0; k < 3000; k++) {
          const h2 = Math.max(rs + g * (al * h + (1 - al) * l), rw + g * h);
          const l2 = Math.max(be * rs - 3 * (1 - be) + g * ((1 - be) * h + be * l), rw + g * l, g * h);
          h = h2; l = l2;
        }
        const H = +h.toFixed(2), L = +l.toFixed(2);
        const qs = be * rs - 3 * (1 - be) + g * ((1 - be) * H + be * L), qw = rw + g * L, qr = g * H, all = [qs, qw, qr].sort((x, y) => y - x);
        if (all[0] - all[1] < 0.15) continue;
        const best = qs >= qw && qs >= qr ? 'search' : qw >= qr ? 'wait' : 'recharge';
        return { al, be, rs, rw, g, H, L, qs, qw, qr, best };
      }
    },
  };

  ML.EX.add(
  { id: 'rl1', ch: 10, type: 'def', title: 'Définition d\'un MDP', src: 'Slide 4',
    text: R`<p class="hyp"><b>Cadre.</b> Un agent observe un état, choisit une action, puis reçoit une récompense et un nouvel état, à chaque pas de temps $t = 0,1,2,\dots$</p>
<p><b>Définition.</b> Un processus de décision markovien est un quintuplet $(\mathcal S,\mathcal A,\mathcal R,p,\blank{a})$, où $p:\mathcal S\times\mathcal A\to\Delta(\blank{b})$ est le noyau joint de transition et de récompense, et $d_0\in\Delta(\mathcal S)$ la loi de l'état initial. Pour chaque paire $(s,a)$ avec $a\in\mathcal A(s)$,
$$\sum_{s'\in\mathcal S}\sum_{r\in\mathcal R}p(s',r\mid s,a) = \blank{c}.$$
Le MDP est [[d]] si $\mathcal S$, $\mathcal A$ et $\mathcal R$ sont finis. Une tâche où l'interaction continue indéfiniment est dite [[e]] ; une tâche découpée en épisodes séparés est dite épisodique.</p>`,
    blanks: {
      a: { kind: 'expr', ans: ['d_0', 'd0', 'd_{0}'], tex: 'd_0' },
      b: { kind: 'expr', ans: [R`\mathcal S\times\mathcal R`, 'S x R', 'SxR', 'S×R', R`S\times R`, 'S*R'], tex: R`\mathcal S\times\mathcal R` },
      c: { kind: 'num', ans: 1, tol: 0 },
      d: { kind: 'word', ans: ['fini', 'finite'], tex: 'fini' },
      e: { kind: 'word', ans: ['continue', 'continuing', 'continuous'], tex: 'continue' },
    } },

  { id: 'rl2', ch: 10, type: 'def', title: 'La propriété de Markov', src: 'Slide 5',
    text: R`<p class="hyp"><b>Cadre.</b> Trajectoire $S_0,A_0,R_1,S_1,A_1,R_2,\dots$ et historique $H_t = (S_{0:t},A_{0:t},R_{1:t})$.</p>
<p><b>Définition.</b> La propriété de Markov s'écrit
$$\mathbb P\{S_{t+1} = s',R_{t+1} = r\mid\blank{a}\} = \mathbb P\{S_{t+1} = s',R_{t+1} = r\mid\blank{b}\}.$$
L'état et l'action présents suffisent à prédire la loi de l'état suivant et de la récompense. On suppose de plus le noyau [[c]] en temps : le même $p(s',r\mid s,a)$ s'applique à chaque pas.</p>`,
    blanks: {
      a: { kind: 'expr', ans: ['H_t', 'Ht', 'H_{t}'], tex: 'H_t' },
      b: { kind: 'expr', ans: ['S_t,A_t', 'S_t, A_t', 'St,At', 'A_t,S_t'], tex: 'S_t,A_t' },
      c: { kind: 'word', ans: ['homogene', 'homogène', 'homogeneous', 'time-homogeneous', 'stationnaire', 'stationary', 'invariant'], tex: 'homogène' },
    } },

  { id: 'rl3', ch: 10, type: 'deriv', title: 'Transitions et récompenses espérées à partir du noyau', src: 'Slide 6',
    text: MDP + R`<p class="claim"><b>Proposition.</b> $p(s'\mid s,a)$, $r(s,a)$ et $r(s,a,s')$ se calculent à partir de $p(s',r\mid s,a)$.</p>
<p><b>Preuve.</b></p>
$$\begin{aligned}
p(s'\mid s,a) &= \mathbb P\{S_{t+1} = s'\mid S_t = s,A_t = a\} = \sum_{r\in\mathcal R}\blank{a} &&\text{(i)}\\
r(s,a) &= \E[R_{t+1}\mid S_t = s,A_t = a] = \sum_{r\in\mathcal R}r\sum_{s'\in\mathcal S}\blank{b} &&\text{(ii)}\\
r(s,a,s') &= \E[R_{t+1}\mid S_t = s,A_t = a,S_{t+1} = s'] = \sum_{r\in\mathcal R}r\,\frac{p(s',r\mid s,a)}{\blank{c}} &&\text{(iii)}
\end{aligned}$$
<p>En (i), on marginalise la variable [[d]] : les événements $\{S_{t+1} = s',R_{t+1} = r\}$, $r\in\mathcal R$, sont disjoints. (iii) est la définition d'une probabilité conditionnelle, valable si $p(s'\mid s,a)>0$. Enfin, par l'espérance totale, $r(s,a) = \sum_{s'}\blank{e}\,r(s,a,s')$. $\square$</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`p(s',r\mid s,a)`, "p(s',r|s,a)", "p(s', r | s, a)"], tex: R`p(s',r\mid s,a)` },
      b: { kind: 'expr', ans: [R`p(s',r\mid s,a)`, "p(s',r|s,a)", "p(s', r | s, a)"], tex: R`p(s',r\mid s,a)` },
      c: { kind: 'expr', ans: [R`p(s'\mid s,a)`, "p(s'|s,a)", "p(s' | s, a)"], tex: R`p(s'\mid s,a)` },
      d: { kind: 'word', ans: ['r', 'recompense', 'récompense', 'la recompense', 'reward', 'the reward', 'R_{t+1}', 'R t+1'], tex: 'r (la récompense)' },
      e: { kind: 'expr', ans: [R`p(s'\mid s,a)`, "p(s'|s,a)", "p(s' | s, a)"], tex: R`p(s'\mid s,a)` },
    } },

  { id: 'rl4', ch: 10, type: 'calc', title: 'Lire un noyau', src: 'Slide 6',
    gen: r => {
      const g = G.kernel(r);
      return { text: R`<p class="hyp"><b>Données.</b> Depuis une paire $(s,a)$, les issues possibles $(s',r)$ sont : $(s_1,\ ${g.r1})$ avec probabilité $${g.p1}$, $(s_1,\ ${g.r2})$ avec probabilité $${g.p2}$, et $(s_2,\ ${g.r3})$ avec probabilité $${g.p3}$.</p>
<p><b>Calcul.</b>
$$p(s_1\mid s,a) = \blank{a},\qquad p(s_2\mid s,a) = \blank{b},\qquad r(s,a) = \blank{c},\qquad r(s,a,s_1) = \blank{d}.$$</p>`,
        blanks: { a: { kind: 'num', ans: g.ps1, tol: 0 }, b: { kind: 'num', ans: g.ps2, tol: 0 }, c: { kind: 'num', ans: g.rsa, tol: 0 }, d: { kind: 'num', ans: g.rs1 } } };
    } },

  { id: 'rl5', ch: 10, type: 'def', title: 'Politique stochastique, politique déterministe', src: 'Slide 11',
    text: R`<p class="hyp"><b>Cadre.</b> Un MDP fini ; dans la trajectoire $(S_0,A_0,R_1,S_1,\dots)$, le noyau $p$ fixe la loi des états et des récompenses.</p>
<p><b>Définition.</b> Une politique est une application $\pi:\mathcal S\to\blank{a}$ : $\pi(a\mid s)\ge0$ et $\sum_{a\in\mathcal A(s)}\pi(a\mid s) = \blank{b}$. Dans l'exemple de la slide, $\pi_1(a_1\mid s_3) = 0{,}2$ et $\pi_1(a_2\mid s_3) = 0{,}3$, donc $\pi_1(a_3\mid s_3) = \blank{c}$. Une politique [[d]] choisit une seule action par état et s'écrit $\pi:\mathcal S\to\mathcal A$. Dans la trajectoire, c'est la [[e]] qui fixe la loi des actions $A_t$.</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`\Delta(\mathcal A)`, 'Delta(A)', 'Δ(A)', R`\Delta(A)`], tex: R`\Delta(\mathcal A)` },
      b: { kind: 'num', ans: 1, tol: 0 },
      c: { kind: 'num', ans: 0.5, tol: 0 },
      d: { kind: 'word', ans: ['deterministe', 'déterministe', 'deterministic'], tex: 'déterministe' },
      e: { kind: 'word', ans: ['politique', 'la politique', 'policy', 'the policy', 'pi'], tex: 'politique' },
    } },

  { id: 'rl6', ch: 10, type: 'deriv', title: 'Récurrence et borne du retour', src: 'Slides 12–13',
    text: MDP + R`<p class="claim"><b>Proposition.</b> $G_t = R_{t+1}+\gamma G_{t+1}$, et si $|R_k|\le R_{\max}$ pour tout $k$, alors $|G_t|\le R_{\max}/(1-\gamma)$.</p>
<p><b>Preuve.</b></p>
$$\begin{aligned}
G_t &= R_{t+1}+\sum_{k\ge1}\gamma^kR_{t+k+1} = R_{t+1}+\gamma\sum_{j\ge0}\gamma^j\blank{a} = R_{t+1}+\gamma\,\blank{b} &&\text{(i)}\\
|G_t| &\le\sum_{k\ge0}\gamma^k|R_{t+k+1}|\le R_{\max}\sum_{k\ge0}\gamma^k = \blank{c} &&\text{(ii)}
\end{aligned}$$
<p>En (i), on a posé $j = k-1$. La première inégalité de (ii) est l'inégalité [[d]], la dernière égalité une série géométrique, qui converge car $\gamma\lt1$. Avec un horizon fini, on peut aussi prendre $\gamma = \blank{e}$. $\square$</p>`,
    blanks: {
      a: { kind: 'expr', ans: ['R_{t+j+2}', 'R_(t+j+2)', 'R_t+j+2'], tex: 'R_{t+j+2}' },
      b: { kind: 'expr', ans: ['G_{t+1}', 'G_(t+1)', 'G_t+1'], tex: 'G_{t+1}' },
      c: { kind: 'expr', ans: [R`\frac{R_{\max}}{1-\gamma}`, 'R_max/(1-gamma)', 'Rmax/(1-γ)', 'R_max/(1-γ)', R`R_{\max}/(1-\gamma)`], tex: R`\frac{R_{\max}}{1-\gamma}` },
      d: { kind: 'word', ans: ['triangulaire', 'triangle', 'inegalite triangulaire', 'triangle inequality'], tex: 'triangulaire' },
      e: { kind: 'num', ans: 1, tol: 0 },
    } },

  { id: 'rl7', ch: 10, type: 'calc', title: 'Calculer un retour à rebours', src: 'Slides 12–13',
    gen: r => {
      const g = G.ret(r);
      return { text: R`<p class="hyp"><b>Données.</b> Horizon fini $T = 4$, récompenses $R_1 = ${g.Rw[0]}$, $R_2 = ${g.Rw[1]}$, $R_3 = ${g.Rw[2]}$, $R_4 = ${g.Rw[3]}$, facteur $\gamma = ${g.g}$.</p>
<p><b>Calcul.</b> Avec $G_t = R_{t+1}+\gamma G_{t+1}$ et $G_3 = R_4$ :
$$G_2 = \blank{a},\qquad G_0 = \blank{b}.$$
Si la suite continuait indéfiniment avec $|R_k|\le R_{\max} := \max(|R_1|,\dots,|R_4|,1)$, la slide 13 donnerait $|G_0|\le\blank{c}$.</p>`,
        blanks: { a: { kind: 'num', ans: g.G2 }, b: { kind: 'num', ans: g.G0 }, c: { kind: 'num', ans: g.bd } } };
    } },

  { id: 'rl8', ch: 10, type: 'def', title: 'Fonctions de valeur d\'état et d\'action', src: 'Slides 14–15',
    text: MDP + R`<p><b>Définition.</b> La valeur d'un état sous $\pi$ et la valeur d'une action sont
$$v_\pi(s) := \E_\pi\big[\blank{a}\mid S_t = s\big],\qquad q_\pi(s,a) := \E_\pi\big[G_t\mid\blank{b}\big].$$
$\E_\pi$ moyenne sur le hasard de la [[c]] et sur celui de l'environnement. Dans une tâche épisodique, un état terminal a une valeur égale à $\blank{d}$. La fonction $q_\pi$ permet de comparer les [[e]] dans un même état.</p>`,
    blanks: {
      a: { kind: 'expr', ans: ['G_t', 'Gt', R`\sum_{k\ge0}\gamma^kR_{t+k+1}`, 'sum_k gamma^k R_{t+k+1}'], tex: 'G_t' },
      b: { kind: 'expr', ans: ['S_t=s,A_t=a', 'S_t = s, A_t = a', 'St=s,At=a', 'A_t=a,S_t=s'], tex: 'S_t = s,A_t = a' },
      c: { kind: 'word', ans: ['politique', 'la politique', 'policy', 'the policy', 'pi'], tex: 'politique' },
      d: { kind: 'num', ans: 0, tol: 0 },
      e: { kind: 'word', ans: ['actions', 'action', 'les actions'], tex: 'actions' },
    } },

  { id: 'rl9', ch: 10, type: 'deriv', title: '$v_\\pi$ est la moyenne des $q_\\pi$', src: 'Slide 16',
    text: MDP + R`<p class="claim"><b>Proposition.</b> $v_\pi(s) = \sum_{a\in\mathcal A(s)}\pi(a\mid s)\,q_\pi(s,a)$.</p>
<p><b>Preuve.</b></p>
$$\begin{aligned}
v_\pi(s) = \E_\pi[G_t\mid S_t = s] &= \sum_{a\in\mathcal A(s)}\blank{a}\ \E_\pi[G_t\mid S_t = s,A_t = a] &&\text{(i)}\\
&= \sum_{a\in\mathcal A(s)}\blank{b}\;\blank{c} &&\text{(ii)}
\end{aligned}$$
<p>(i) est la loi de l'espérance [[d]] (on conditionne par la valeur de $A_t$) ; (ii) utilise que l'action est tirée selon la politique, et la définition de $q_\pi$. $\square$</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`\mathbb P_\pi(A_t = a\mid S_t = s)`, 'P_pi(A_t=a|S_t=s)', 'P(A_t=a|S_t=s)', R`\mathbb P(A_t = a\mid S_t = s)`, R`\mathbb P_\pi\{A_t = a\mid S_t = s\}`, 'Pr(A_t=a|S_t=s)'], tex: R`\mathbb P_\pi\{A_t = a\mid S_t = s\}` },
      b: { kind: 'expr', ans: [R`\pi(a\mid s)`, 'pi(a|s)', 'π(a|s)'], tex: R`\pi(a\mid s)` },
      c: { kind: 'expr', ans: [R`q_\pi(s,a)`, 'q_pi(s,a)', 'qπ(s,a)', 'q_π(s,a)'], tex: R`q_\pi(s,a)` },
      d: { kind: 'word', ans: ['totale', 'total', 'esperance totale', 'total expectation', 'iteree', 'itérée', 'tower'], tex: 'totale' },
    } },

  { id: 'rl10', ch: 10, type: 'calc', title: 'Valeur d\'un état à partir des valeurs d\'action', src: 'Slide 16',
    gen: r => {
      const g = G.vq(r);
      return { text: R`<p class="hyp"><b>Données.</b> Dans un état $s$, trois actions : $q_\pi(s,a_1) = ${g.q[0]}$, $q_\pi(s,a_2) = ${g.q[1]}$, $q_\pi(s,a_3) = ${g.q[2]}$, et $\pi(\cdot\mid s) = (${g.pi.join(',\\ ')})$.</p>
<p><b>Calcul.</b> $v_\pi(s) = \blank{a}$. L'action gloutonne vis-à-vis de $q_\pi$ en $s$ est $a_{\blank{b}}$, de valeur $\max_aq_\pi(s,a) = \blank{c}$ : la jouer une fois, puis suivre $\pi$, rapporte en moyenne $\blank{d}$ de plus que suivre $\pi$ depuis $s$.</p>`,
        blanks: { a: { kind: 'num', ans: g.v, tol: 0 }, b: { kind: 'num', ans: g.best, tol: 0 }, c: { kind: 'num', ans: g.mx, tol: 0 }, d: { kind: 'num', ans: g.mx - g.v, tol: 0 } } };
    } },

  { id: 'rl11', ch: 10, type: 'deriv', title: '$q_\\pi$ à partir de $v_\\pi$ et du noyau', src: 'Slides 22–23 · S&B éq. 3.12',
    text: MDP + R`<p class="claim"><b>Proposition.</b> $q_\pi(s,a) = \sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v_\pi(s')\big]$.</p>
<p><b>Preuve.</b></p>
$$\begin{aligned}
q_\pi(s,a) &= \E_\pi\big[R_{t+1}+\gamma\,\blank{a}\ \big|\ S_t = s,A_t = a\big] &&\text{(i)}\\
&= \sum_{s',r}\blank{b}\Big(r+\gamma\,\E_\pi\big[G_{t+1}\mid S_{t+1} = s'\big]\Big) &&\text{(ii)}\\
&= \sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,\blank{c}\big] &&\text{(iii)}
\end{aligned}$$
<p>(i) vient de la récurrence du retour ; (ii) de l'espérance totale sur $(S_{t+1},R_{t+1})$ et de la propriété de [[d]] : sachant $S_{t+1}$, le passé n'apporte plus rien. Sous forme séparée : $q_\pi(s,a) = \blank{e}+\gamma\sum_{s'}p(s'\mid s,a)\,v_\pi(s')$. $\square$</p>`,
    blanks: {
      a: { kind: 'expr', ans: ['G_{t+1}', 'G_(t+1)', 'G_t+1'], tex: 'G_{t+1}' },
      b: { kind: 'expr', ans: [R`p(s',r\mid s,a)`, "p(s',r|s,a)", "p(s', r | s, a)"], tex: R`p(s',r\mid s,a)` },
      c: { kind: 'expr', ans: [R`v_\pi(s')`, "v_pi(s')", "vπ(s')", "v_π(s')"], tex: R`v_\pi(s')` },
      d: { kind: 'word', ans: ['markov', 'de markov', 'markovienne'], tex: 'Markov' },
      e: { kind: 'expr', ans: ['r(s,a)', 'r(s, a)'], tex: 'r(s,a)' },
    } },

  { id: 'rl12', ch: 10, type: 'calc', title: 'Une valeur d\'action à la main', src: 'Slide 23',
    gen: r => {
      const g = G.qv(r);
      return { text: R`<p class="hyp"><b>Données.</b> Depuis $(s,a)$ : on arrive en $s_1$ avec la récompense $${g.r1}$ (probabilité $${g.p}$), ou en $s_2$ avec la récompense $${g.r2}$ (probabilité $${+(1 - g.p).toFixed(1)}$). On connaît $v_\pi(s_1) = ${g.v1}$, $v_\pi(s_2) = ${g.v2}$, et $\gamma = ${g.g}$.</p>
<p><b>Calcul.</b>
$$r(s,a) = \blank{a},\qquad\sum_{s'}p(s'\mid s,a)\,v_\pi(s') = \blank{b},\qquad q_\pi(s,a) = \blank{c}.$$</p>`,
        blanks: { a: { kind: 'num', ans: g.rsa, tol: 0 }, b: { kind: 'num', ans: g.ev, tol: 0 }, c: { kind: 'num', ans: g.q, tol: 0 } } };
    } },

  { id: 'rl13', ch: 10, type: 'calc', title: 'Équation de Bellman pour $v_\\pi$ : un cycle à deux états', src: 'S&B éq. 3.12 (hors slides)', srcKind: 'extra',
    gen: r => {
      const g = G.cyc(r);
      return { text: R`<p class="hyp"><b>Données.</b> Deux états ; la politique fait toujours passer de $s_1$ à $s_2$ avec la récompense $${g.a}$, et de $s_2$ à $s_1$ avec la récompense $${g.b}$ (transitions déterministes). Facteur $\gamma = ${g.g}$.</p>
<p><b>Calcul.</b> L'équation de Bellman $v_\pi(s) = \sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)[r+\gamma v_\pi(s')]$ donne le système $v_1 = ${g.a}+${g.g}\,v_2$, $v_2 = ${g.b}+${g.g}\,v_1$, d'où
$$v_\pi(s_1) = \blank{a},\qquad v_\pi(s_2) = \blank{b}.$$</p>`,
        blanks: { a: { kind: 'num', ans: g.v1 }, b: { kind: 'num', ans: g.v2 } } };
    } },

  { id: 'rl14', ch: 10, type: 'def', title: 'Valeurs optimales et théorème d\'optimalité', src: 'Slides 19–21',
    text: MDP + R`<p><b>Définition.</b> $v_*(s) := \blank{a}$ et $q_*(s,a) := \max_\pi q_\pi(s,a)$. On note $\pi\ge\pi'$ si $v_\pi(s)\ge v_{\pi'}(s)$ pour [[b]] état $s$.</p>
<p><b>Théorème.</b> Pour un MDP [[c]] avec $0\le\gamma\lt1$, il existe $\pi_*$ telle que $\pi_*\ge\pi$ pour toute $\pi$, et toutes les politiques optimales vérifient $v_{\pi_*} = v_*$ et $q_{\pi_*} = q_*$. La politique gloutonne
$$\pi_*(s)\in\blank{d}$$
est optimale ; en particulier, il existe toujours une politique optimale [[e]].</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`\max_\pi v_\pi(s)`, 'max_pi v_pi(s)', 'max_π v_π(s)', R`\sup_\pi v_\pi(s)`], tex: R`\max_\pi v_\pi(s)` },
      b: { kind: 'word', ans: ['tout', 'tous', 'chaque', 'all', 'every', 'each'], tex: 'tout' },
      c: { kind: 'word', ans: ['fini', 'finite'], tex: 'fini' },
      d: { kind: 'expr', ans: [R`\argmax_{a\in\mathcal A(s)}q_*(s,a)`, R`\argmax_aq_*(s,a)`, 'argmax_a q_*(s,a)', 'argmax_a q*(s,a)', 'arg max_a q_*(s,a)', R`\arg\max_aq_*(s,a)`], tex: R`\argmax_{a\in\mathcal A(s)}q_*(s,a)` },
      e: { kind: 'word', ans: ['deterministe', 'déterministe', 'deterministic'], tex: 'déterministe' },
    } },

  { id: 'rl15', ch: 10, type: 'deriv', title: '$v_*(s) = \\max_a q_*(s,a)$, et pourquoi la dernière égalité tient', src: 'Slide 22',
    text: MDP + R`<p class="claim"><b>Proposition.</b> Si $\pi_*$ est optimale, $v_*(s) = \max_{a\in\mathcal A(s)}q_{\pi_*}(s,a)$.</p>
<p><b>Preuve.</b></p>
$$v_*(s) = \blank{a} = \sum_{a\in\mathcal A(s)}\blank{b}\,q_{\pi_*}(s,a) = \max_{a\in\mathcal A(s)}q_{\pi_*}(s,a).$$
<p>La première égalité est le point 2 du théorème, la deuxième la relation entre $v$ et $q$. Pour la dernière : « $\le$ » car une [[c]] pondérée est au plus le maximum. « $\ge$ » : s'il existait $a'$ avec $q_{\pi_*}(s,a')>v_*(s)$, jouer $a'$ en $s$ puis suivre $\pi_*$ donnerait un retour espéré $\blank{d}>v_*(s)$, ce qui contredit la définition de $v_*$ comme [[e]] sur les politiques. $\square$</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`v_{\pi_*}(s)`, 'v_{pi_*}(s)', 'v_pi*(s)', 'v_{pi*}(s)', 'v_π*(s)'], tex: R`v_{\pi_*}(s)` },
      b: { kind: 'expr', ans: [R`\pi_*(a\mid s)`, 'pi_*(a|s)', 'pi*(a|s)', 'π*(a|s)'], tex: R`\pi_*(a\mid s)` },
      c: { kind: 'word', ans: ['moyenne', 'moyenne ponderee', 'average', 'mean', 'weighted average', 'combinaison convexe', 'convex combination'], tex: 'moyenne' },
      d: { kind: 'expr', ans: [R`q_{\pi_*}(s,a')`, "q_{pi_*}(s,a')", "q_pi*(s,a')", "q_{pi*}(s,a')", "q_*(s,a')", "q*(s,a')"], tex: R`q_{\pi_*}(s,a')` },
      e: { kind: 'word', ans: ['maximum', 'max', 'sup', 'supremum'], tex: 'maximum' },
    } },

  { id: 'rl16', ch: 10, type: 'deriv', title: 'L\'équation d\'optimalité de Bellman', src: 'Slide 23',
    text: MDP + R`<p class="claim"><b>Proposition.</b> $v_*(s) = \max_{a\in\mathcal A(s)}\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v_*(s')\big]$.</p>
<p><b>Preuve.</b> Pour une politique optimale $\pi_*$, on conditionne par l'état suivant et la récompense :</p>
$$\begin{aligned}
q_*(s,a) = q_{\pi_*}(s,a) &= \sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,\blank{a}\big] = \sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,\blank{b}\big] &&\text{(i)}\\
v_*(s) &= \blank{c}\ q_*(s,a) &&\text{(ii)}
\end{aligned}$$
<p>On substitue (i) dans (ii). $\square$ À cause du maximum, l'équation n'est pas [[d]] en $v_*$. Quand le modèle est connu, on la résout par itération de la [[e]] ou par itération de la politique.</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`v_{\pi_*}(s')`, "v_{pi_*}(s')", "v_pi*(s')", "v_{pi*}(s')"], tex: R`v_{\pi_*}(s')` },
      b: { kind: 'expr', ans: [R`v_*(s')`, "v_*(s')", "v*(s')"], tex: R`v_*(s')` },
      c: { kind: 'expr', ans: [R`\max_{a\in\mathcal A(s)}`, R`\max_a`, 'max_a', 'max_{a in A(s)}', 'max'], tex: R`\max_{a\in\mathcal A(s)}` },
      d: { kind: 'word', ans: ['lineaire', 'linéaire', 'linear'], tex: 'linéaire' },
      e: { kind: 'word', ans: ['valeur', 'la valeur', 'value'], tex: 'valeur' },
    } },

  { id: 'rl17', ch: 10, type: 'calc', title: 'Un MDP à un seul état', src: 'Slides 19–23',
    gen: r => {
      const g = G.one(r);
      return { text: R`<p class="hyp"><b>Données.</b> Un seul état $s$ et trois actions qui y ramènent toutes, avec les récompenses (déterministes) $${g.rw.join(',\\ ')}$. Facteur $\gamma = ${g.g}$.</p>
<p><b>Calcul.</b> La politique optimale répète la meilleure action : $v_*(s) = \blank{a}$. Pour l'action de récompense $${g.lo}$, $q_*(s,a) = \blank{b}$ (un pas, puis optimal). La politique uniforme a pour valeur $v_\pi(s) = \blank{c}$.</p>`,
        blanks: { a: { kind: 'num', ans: g.vs }, b: { kind: 'num', ans: g.qlo }, c: { kind: 'num', ans: g.vu } } };
    } },

  { id: 'rl18', ch: 10, type: 'calc', title: 'Bellman sur le robot recycleur : quelle action en low ?', src: 'Slide 23 · S&B ex. 3.11',
    gen: r => {
      const g = G.robot(r);
      return { text: R`<p class="hyp"><b>Données.</b> Robot recycleur : en low, <i>search</i> donne $r_{\text{search}} = ${g.rs}$ et reste en low avec probabilité $\beta = ${g.be}$, sinon la batterie lâche (récompense $-3$, retour en high) ; <i>wait</i> donne $r_{\text{wait}} = ${g.rw}$ et reste en low ; <i>recharge</i> donne 0 et mène en high. $\gamma = ${g.g}$, $\alpha = ${g.al}$, et on admet $v_*(\text{high}) = ${g.H}$, $v_*(\text{low}) = ${g.L}$.</p>
<p><b>Calcul.</b> Avec $q_*(s,a) = \sum_{s',r}p(s',r\mid s,a)[r+\gamma v_*(s')]$ :
$$q_*(\text{low},\text{search}) = \blank{a},\qquad q_*(\text{low},\text{wait}) = \blank{b},\qquad q_*(\text{low},\text{recharge}) = \blank{c}.$$
L'action optimale en low est [[d]].</p>`,
        blanks: { a: { kind: 'num', ans: g.qs }, b: { kind: 'num', ans: g.qw }, c: { kind: 'num', ans: g.qr }, d: { kind: 'word', ans: [g.best, { search: 'chercher', wait: 'attendre', recharge: 'recharger' }[g.best]], tex: g.best } } };
    } },
  );
})(window.ML);
