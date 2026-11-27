/* Exercices — Chapitre 11 : itération de la politique et de la valeur (évaluation, contraction, théorème d'amélioration,
   itération de la politique, itération de la valeur, critère d'arrêt), format « sujet d'examen » */
(function (ML) {
  'use strict';
  const R = String.raw;
  const DP = R`<p class="hyp"><b>Cadre.</b> MDP fini, dynamique $p(s',r\mid s,a)$ <b>connue</b>, facteur $0\le\gamma\lt1$ ; $T_\pi$ et $T_*$ désignent les opérateurs de Bellman, $\|u\|_\infty = \max_s|u(s)|$.</p>`;
  const pick = (r, a) => a[r.int(a.length)];

  // tirages partagés avec la version anglaise (en-ch11.js)
  const G = ML.EX.dp11 = {
    grid: r => { const g = pick(r, [1, 0.9, 0.5]); return { g, v1: -1, v2a: -1 - 0.75 * g, v2b: -1 - g }; },
    impr: r => {
      const g = pick(r, [0.5, 0.9]), x = r.int(9) - 2, y = x + 1 + r.int(6), rs = r.int(4), rm = r.int(4) - 1;
      const qs = rs + g * x, qm = rm + g * y;
      if (Math.abs(qs - qm) < 0.3) return G.impr(r);
      return { g, x, y, rs, rm, qs, qm, best: qs > qm ? 'rester' : 'changer', bestEn: qs > qm ? 'stay' : 'move' };
    },
    vi: r => {
      const g = pick(r, [0.5, 0.9]); let a, b, c; do { a = r.int(7) - 1; b = r.int(7) - 1; c = r.int(7) - 2; } while (a === b);
      const v1A = Math.max(a, b), v1B = c, v2A = Math.max(a + g * v1B, b + g * v1A), v2B = c + g * v1A;
      return { g, a, b, c, v1A, v1B, v2A, v2B };
    },
    stop: r => {
      const g = pick(r, [0.5, 0.8, 0.9, 0.95]), th = pick(r, [0.01, 0.001]), e0 = pick(r, [10, 50, 100]), eps = pick(r, [0.1, 0.01]);
      return { g, th, bd: g * th / (1 - g), e0, eps, k: Math.ceil(Math.log(eps / e0) / Math.log(g)) };
    },
  };

  ML.EX.add(
  { id: 'dp1', ch: 11, type: 'def', title: 'Évaluation itérative de la politique', src: 'Slides 6–7, 13',
    text: DP + R`<p><b>Définition.</b> Pour évaluer une politique $\pi$, on part d'un $v_0$ quelconque et on applique, pour tout $s$,
$$v_{k+1}(s) = \sum_a\blank{a}\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,\blank{b}\big].$$
Résoudre directement le système linéaire coûte $O(|\mathcal S|^{\blank{c}})$. Dans l'algorithme de la slide 13, un seul tableau $V$ est utilisé : la mise à jour se fait [[d]], et l'on s'arrête quand $\Delta\lt\blank{e}$, où $\Delta$ est le plus grand changement pendant un balayage.</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`\pi(a\mid s)`, 'pi(a|s)', 'π(a|s)'], tex: R`\pi(a\mid s)` },
      b: { kind: 'expr', ans: ["v_k(s')", "v_{k}(s')", "vk(s')", "V(s')"], tex: R`v_k(s')` },
      c: { kind: 'num', ans: 3, tol: 0 },
      d: { kind: 'word', ans: ['sur place', 'en place', 'in-place', 'in place'], tex: 'sur place' },
      e: { kind: 'expr', ans: [R`\theta`, 'theta', 'θ'], tex: R`\theta` },
    } },

  { id: 'dp2', ch: 11, type: 'deriv', title: '$T_\\pi$ est une contraction : convergence de l\'évaluation', src: 'Slide 7 (preuve hors slides)', srcKind: 'extra',
    text: DP + R`<p class="claim"><b>Proposition.</b> $\|T_\pi u-T_\pi v\|_\infty\le\gamma\|u-v\|_\infty$ ; donc $v_k\to v_\pi$ et le point fixe est unique.</p>
<p><b>Preuve.</b> Dans la différence, les récompenses [[a]] :</p>
$$\begin{aligned}
|(T_\pi u)(s)-(T_\pi v)(s)| &= \gamma\,\Big|\sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)\,[u(s')-v(s')]\Big|\le\gamma\,\blank{b} &&\text{(i)}\\
\|v_k-v_\pi\|_\infty &= \|T_\pi v_{k-1}-T_\pi v_\pi\|_\infty\le\blank{c}\,\|v_0-v_\pi\|_\infty &&\text{(ii)}
\end{aligned}$$
<p>(i) : les poids $\pi(a\mid s)p(s',r\mid s,a)$ sont positifs et somment à $\blank{d}$, et une moyenne est au plus le maximum. Unicité : si $u$ et $v$ sont deux points fixes, $(1-\gamma)\|u-v\|_\infty\le\blank{e}$, donc $u = v$. $\square$</p>`,
    blanks: {
      a: { kind: 'word', ans: ['s annulent', 'disparaissent', 'se simplifient', 'cancel', 'cancel out', 'vanish'], tex: "s'annulent" },
      b: { kind: 'expr', ans: [R`\|u-v\|_\infty`, '||u-v||_inf', '||u-v||', R`\|u-v\|`, '|u-v|_inf', 'max_s|u(s)-v(s)|'], tex: R`\|u-v\|_\infty` },
      c: { kind: 'expr', ans: [R`\gamma^k`, 'gamma^k', 'γ^k'], tex: R`\gamma^k` },
      d: { kind: 'num', ans: 1, tol: 0 },
      e: { kind: 'num', ans: 0, tol: 0 },
    } },

  { id: 'dp3', ch: 11, type: 'calc', title: 'Les premiers balayages sur la grille 4×4', src: 'S&B ex. 4.1 (hors slides)', srcKind: 'extra',
    gen: r => {
      const g = G.grid(r);
      return { text: R`<p class="hyp"><b>Données.</b> Grille 4×4, deux coins terminaux (valeur 0), quatre actions déterministes (sortir de la grille laisse sur place), récompense $-1$ à chaque pas, politique uniforme ($\frac14$ par direction), $\gamma = ${g.g}$, $v_0 = 0$ (évaluation à deux tableaux).</p>
<p><b>Calcul.</b> Pour toute case non terminale, $v_1(s) = \blank{a}$. Pour une case voisine d'un coin terminal (une seule direction y mène), $v_2(s) = \blank{b}$. Pour une case dont aucune direction ne mène à un terminal, $v_2(s) = \blank{c}$.</p>`,
        blanks: { a: { kind: 'num', ans: g.v1, tol: 0 }, b: { kind: 'num', ans: g.v2a }, c: { kind: 'num', ans: g.v2b } } };
    } },

  { id: 'dp4', ch: 11, type: 'def', title: 'Le théorème d\'amélioration de la politique', src: 'Slides 8–9',
    text: DP + R`<p><b>Notation.</b> Pour une politique déterministe, $\pi(s)$ est l'action choisie en $s$, et l'équation de Bellman devient $v_\pi(s) = q_\pi(s,\blank{a})$.</p>
<p><b>Théorème.</b> Soient $\pi$, $\pi'$ deux politiques déterministes telles que $\blank{b}\ge v_\pi(s)$ pour [[c]] état $s$. Alors $\blank{d}\ge v_\pi(s)$ pour tout $s$. Si de plus l'inégalité de l'hypothèse est stricte en un état, l'inégalité de la conclusion est [[e]] en cet état.</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`\pi(s)`, 'pi(s)', 'π(s)'], tex: R`\pi(s)` },
      b: { kind: 'expr', ans: [R`q_\pi(s,\pi'(s))`, "q_pi(s,pi'(s))", "q_π(s,π'(s))", "q_{pi}(s,pi'(s))"], tex: R`q_\pi(s,\pi'(s))` },
      c: { kind: 'word', ans: ['tout', 'chaque', 'all', 'every', 'each'], tex: 'tout' },
      d: { kind: 'expr', ans: [R`v_{\pi'}(s)`, "v_pi'(s)", "v_{pi'}(s)", "v_π'(s)"], tex: R`v_{\pi'}(s)` },
      e: { kind: 'word', ans: ['stricte', 'strict', 'strictement vraie'], tex: 'stricte' },
    } },

  { id: 'dp5', ch: 11, type: 'deriv', title: 'Preuve du théorème d\'amélioration', src: 'Slide 10',
    text: DP + R`<p class="claim"><b>Proposition.</b> Si $q_\pi(s,\pi'(s))\ge v_\pi(s)$ pour tout $s$, alors $v_{\pi'}\ge v_\pi$.</p>
<p><b>Preuve.</b></p>
$$\begin{aligned}
v_\pi(s)&\le q_\pi(s,\pi'(s)) = \E_{\pi'}\big[R_{t+1}+\gamma\,\blank{a}\ \big|\ S_t = s\big] &&\text{(i)}\\
&\le\E_{\pi'}\big[R_{t+1}+\gamma R_{t+2}+\gamma^2\,\blank{b}\ \big|\ S_t = s\big] &&\text{(ii)}\\
&\le\E_{\pi'}\Big[\textstyle\sum_{t=0}^{n-1}\gamma^tR_{t+1}+\blank{c}\ \Big|\ S_0 = s\Big]\ \xrightarrow[n\to\infty]{}\ \blank{d} &&\text{(iii)}
\end{aligned}$$
<p>(ii) applique l'hypothèse dans l'état $S_{t+1}$ (elle vaut en tout état) puis la propriété de Markov. En (iii), le terme résiduel tend vers 0 car $v_\pi$ est [[e]] et $\gamma\lt1$. $\square$</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`v_\pi(S_{t+1})`, 'v_pi(S_{t+1})', 'v_pi(S_t+1)', 'v_π(S_{t+1})'], tex: R`v_\pi(S_{t+1})` },
      b: { kind: 'expr', ans: [R`v_\pi(S_{t+2})`, 'v_pi(S_{t+2})', 'v_pi(S_t+2)', 'v_π(S_{t+2})'], tex: R`v_\pi(S_{t+2})` },
      c: { kind: 'expr', ans: [R`\gamma^nv_\pi(S_n)`, 'gamma^n v_pi(S_n)', 'γ^n v_π(S_n)', R`\gamma^n v_\pi(S_n)`], tex: R`\gamma^nv_\pi(S_n)` },
      d: { kind: 'expr', ans: [R`v_{\pi'}(s)`, "v_pi'(s)", "v_{pi'}(s)", "v_π'(s)"], tex: R`v_{\pi'}(s)` },
      e: { kind: 'word', ans: ['bornee', 'bornée', 'bounded', 'majoree', 'majorée'], tex: 'bornée' },
    } },

  { id: 'dp6', ch: 11, type: 'deriv', title: 'La politique gloutonne améliore strictement, sauf à l\'optimum', src: 'Slide 11',
    text: DP + R`<p class="claim"><b>Proposition.</b> La politique gloutonne $\pi'(s) = \argmax_aq_\pi(s,a)$ vérifie l'hypothèse du théorème d'amélioration ; si $v_{\pi'} = v_\pi$, alors $\pi$ est optimale.</p>
<p><b>Preuve.</b></p>
$$q_\pi(s,\pi'(s)) = \blank{a}\ \ge\ \blank{b} = v_\pi(s).$$
<p>Si $v_{\pi'} = v_\pi$, alors pour tout $s$ : $v_\pi(s) = \sum_{s',r}p(s',r\mid s,\pi'(s))[r+\gamma v_\pi(s')] = \blank{c}\sum_{s',r}p(s',r\mid s,a)[r+\gamma v_\pi(s')]$. C'est l'équation de Bellman d'[[d]], dont la solution est unique : $v_\pi = \blank{e}$. $\square$</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`\max_aq_\pi(s,a)`, 'max_a q_pi(s,a)', 'max_a q_π(s,a)', R`\max_a q_\pi(s,a)`], tex: R`\max_aq_\pi(s,a)` },
      b: { kind: 'expr', ans: [R`q_\pi(s,\pi(s))`, 'q_pi(s,pi(s))', 'q_π(s,π(s))'], tex: R`q_\pi(s,\pi(s))` },
      c: { kind: 'expr', ans: [R`\max_a`, 'max_a', 'max'], tex: R`\max_a` },
      d: { kind: 'word', ans: ['optimalite', 'optimalité', 'optimality'], tex: 'optimalité' },
      e: { kind: 'expr', ans: ['v_*', 'v*', 'v_{*}'], tex: 'v_*' },
    } },

  { id: 'dp7', ch: 11, type: 'def', title: 'L\'itération de la politique', src: 'Slides 12–13',
    text: DP + R`<p><b>Algorithme.</b> On alterne évaluation (E) et amélioration (I) :
$$\pi_0\xrightarrow{E}v_{\pi_0}\xrightarrow{I}\pi_1\xrightarrow{E}v_{\pi_1}\cdots\xrightarrow{I}\pi_*\xrightarrow{E}v_{\pi_*}.$$
L'amélioration fait, pour chaque $s$ : $\pi(s)\leftarrow\blank{a}\sum_{s',r}p(s',r\mid s,a)[r+\gamma V(s')]$. On s'arrête quand aucune action n'a changé (<i>policy-[[b]]</i>). Un MDP fini a un nombre fini de politiques déterministes, à savoir $\prod_s\blank{c}$, et chaque amélioration est stricte tant que $\pi$ n'est pas optimale : l'algorithme s'arrête en un nombre fini d'[[d]]. Pour éviter d'osciller entre actions à égalité, on garde l'[[e]] action quand elle fait partie des meilleures.</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`\argmax_a`, 'argmax_a', 'arg max_a', 'argmax'], tex: R`\argmax_a` },
      b: { kind: 'word', ans: ['stable'], tex: 'stable' },
      c: { kind: 'expr', ans: [R`|\mathcal A(s)|`, '|A(s)|', R`|A(s)|`], tex: R`|\mathcal A(s)|` },
      d: { kind: 'word', ans: ['iterations', 'itérations', 'etapes', 'étapes', 'iteration', 'steps'], tex: 'itérations' },
      e: { kind: 'word', ans: ['ancienne', 'old', 'previous', 'precedente', 'précédente'], tex: 'ancienne' },
    } },

  { id: 'dp8', ch: 11, type: 'calc', title: 'Une étape d\'amélioration à la main', src: 'Slides 9–11',
    gen: r => {
      const g = G.impr(r);
      return { text: R`<p class="hyp"><b>Données.</b> Deux états $s_1$, $s_2$ et deux actions déterministes : « rester » (récompense $${g.rs}$, on reste dans le même état) et « changer » (récompense $${g.rm}$, on passe dans l'autre état). On connaît $v_\pi(s_1) = ${g.x}$, $v_\pi(s_2) = ${g.y}$ et $\gamma = ${g.g}$.</p>
<p><b>Calcul.</b> $q_\pi(s_1,\text{rester}) = \blank{a}$ et $q_\pi(s_1,\text{changer}) = \blank{b}$. La politique gloutonne choisit en $s_1$ l'action [[c]].</p>`,
        blanks: { a: { kind: 'num', ans: g.qs, tol: 0 }, b: { kind: 'num', ans: g.qm, tol: 0 }, c: { kind: 'word', ans: [g.best, g.bestEn], tex: `${g.best} (${g.bestEn})` } } };
    } },

  { id: 'dp9', ch: 11, type: 'def', title: 'L\'itération de la valeur', src: 'Slides 16–18',
    text: DP + R`<p><b>Algorithme.</b> On initialise $V$ arbitrairement, avec $V(\text{terminal}) = \blank{a}$, et on répète
$$V(s)\leftarrow\blank{b}\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma V(s')\big]$$
jusqu'à $\Delta\lt\theta$. On renvoie la politique déterministe $\pi(s) = \blank{c}\sum_{s',r}p(s',r\mid s,a)[r+\gamma V(s')]$. Chaque itération combine l'amélioration de la politique et une [[d]] tronquée à un seul balayage : la mise à jour est l'équation d'[[e]] de Bellman utilisée comme règle.</p>`,
    blanks: {
      a: { kind: 'num', ans: 0, tol: 0 },
      b: { kind: 'expr', ans: [R`\max_a`, 'max_a', 'max'], tex: R`\max_a` },
      c: { kind: 'expr', ans: [R`\argmax_a`, 'argmax_a', 'arg max_a', 'argmax'], tex: R`\argmax_a` },
      d: { kind: 'word', ans: ['evaluation', 'évaluation', 'evaluation de la politique', 'policy evaluation'], tex: 'évaluation' },
      e: { kind: 'word', ans: ['optimalite', 'optimalité', 'optimality'], tex: 'optimalité' },
    } },

  { id: 'dp10', ch: 11, type: 'deriv', title: 'Convergence de l\'itération de la valeur et critère d\'arrêt', src: 'Slides 16–17 (preuve hors slides)', srcKind: 'extra',
    text: DP + R`<p class="claim"><b>Proposition.</b> $\|T_*u-T_*v\|_\infty\le\gamma\|u-v\|_\infty$, et si $\|v_{k+1}-v_k\|_\infty\le\theta$, alors $\|v_{k+1}-v_*\|_\infty\le\frac{\gamma}{1-\gamma}\theta$.</p>
<p><b>Preuve.</b> Pour deux fonctions $f,g$ des actions, $|\max_af(a)-\max_ag(a)|\le\blank{a}$ ; avec $f(a) = \sum p[r+\gamma u(s')]$ et $g(a) = \sum p[r+\gamma v(s')]$, on obtient la contraction. Puis, par contraction et inégalité triangulaire :</p>
$$\|v_{k+1}-v_*\|_\infty\le\gamma\|v_k-v_*\|_\infty\le\gamma\big(\|v_k-v_{k+1}\|_\infty+\blank{b}\big),$$
<p>d'où $(1-\gamma)\|v_{k+1}-v_*\|_\infty\le\gamma\,\blank{c}$. $\square$ Avec $\gamma = 0{,}9$, l'erreur garantie vaut jusqu'à $\blank{d}$ fois le seuil $\theta$.</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`\max_a|f(a)-g(a)|`, 'max_a|f(a)-g(a)|', 'max_a |f(a) - g(a)|'], tex: R`\max_a|f(a)-g(a)|` },
      b: { kind: 'expr', ans: [R`\|v_{k+1}-v_*\|_\infty`, '||v_{k+1}-v_*||_inf', '||v_{k+1}-v_*||', '||v_{k+1}-v*||', R`\|v_{k+1}-v_*\|`], tex: R`\|v_{k+1}-v_*\|_\infty` },
      c: { kind: 'expr', ans: [R`\theta`, 'theta', 'θ', R`\|v_{k+1}-v_k\|_\infty`, '||v_{k+1}-v_k||'], tex: R`\theta` },
      d: { kind: 'num', ans: 9 },
    } },

  { id: 'dp11', ch: 11, type: 'calc', title: 'Deux itérations de la valeur à la main', src: 'Slides 16–17',
    gen: r => {
      const g = G.vi(r);
      return { text: R`<p class="hyp"><b>Données.</b> États $A$ et $B$, transitions déterministes. En $A$ : « aller » (récompense $${g.a}$, vers $B$) ou « rester » (récompense $${g.b}$, reste en $A$). En $B$ : une seule action, « revenir » (récompense $${g.c}$, vers $A$). $\gamma = ${g.g}$, $v_0 = 0$, mise à jour synchrone $v_{k+1} = T_*v_k$.</p>
<p><b>Calcul.</b> $v_1(A) = \blank{a}$, $v_1(B) = \blank{b}$, puis $v_2(A) = \blank{c}$, $v_2(B) = \blank{d}$.</p>`,
        blanks: { a: { kind: 'num', ans: g.v1A, tol: 0 }, b: { kind: 'num', ans: g.v1B, tol: 0 }, c: { kind: 'num', ans: g.v2A }, d: { kind: 'num', ans: g.v2B } } };
    } },

  { id: 'dp12', ch: 11, type: 'calc', title: 'Combien d\'itérations ? Quelle précision ?', src: 'Slides 7, 17 (bornes hors slides)', srcKind: 'extra',
    gen: r => {
      const g = G.stop(r);
      return { text: R`<p class="hyp"><b>Données.</b> Itération de la valeur synchrone, $\gamma = ${g.g}$ ; on utilise $\|v_k-v_*\|_\infty\le\gamma^k\|v_0-v_*\|_\infty$ et la borne d'arrêt $\frac{\gamma}{1-\gamma}\theta$.</p>
<p><b>Calcul.</b> Si l'on s'arrête dès que $\|v_{k+1}-v_k\|_\infty\le\theta = ${g.th}$, l'erreur garantie est au plus $\blank{a}$. Si $\|v_0-v_*\|_\infty = ${g.e0}$, le plus petit $k$ qui garantit $\gamma^k\cdot${g.e0}\le${g.eps}$ est $k = \blank{b}$.</p>`,
        blanks: { a: { kind: 'num', ans: g.bd }, b: { kind: 'num', ans: g.k, tol: 0 } } };
    } },

  { id: 'dp13', ch: 11, type: 'def', title: 'PI, VI et l\'itération généralisée de la politique', src: 'Slides 14, 19 · 14-mc slide 4',
    text: DP + R`<p><b>Bilan.</b> L'itération de la politique coûte cher car chaque [[a]] demande de nombreux balayages. Arrêter l'évaluation après un seul balayage donne exactement l'itération de la [[b]]. Presque toutes les méthodes de RL sont de l'itération [[c]] de la politique : l'évaluation rapproche $V$ de $v_\pi$, l'amélioration rend $\pi$ [[d]] vis-à-vis de $V$. Les deux algorithmes du cours supposent un MDP fini et une dynamique [[e]].</p>`,
    blanks: {
      a: { kind: 'word', ans: ['evaluation', 'évaluation', 'evaluation de la politique', 'policy evaluation'], tex: 'évaluation' },
      b: { kind: 'word', ans: ['valeur', 'la valeur', 'value'], tex: 'valeur' },
      c: { kind: 'word', ans: ['generalisee', 'généralisée', 'generalized', 'generalised'], tex: 'généralisée' },
      d: { kind: 'word', ans: ['gloutonne', 'greedy', 'avide'], tex: 'gloutonne' },
      e: { kind: 'word', ans: ['connue', 'known'], tex: 'connue' },
    } },
  );
})(window.ML);
