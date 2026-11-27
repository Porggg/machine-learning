/* Exercices — Chapitre 12 : méthodes de Monte Carlo (moyennes, première visite, MC ES, ε-soft, échantillonnage préférentiel,
   IS ordinaire et pondéré, mise à jour incrémentale, contrôle hors politique), format « sujet d'examen » */
(function (ML) {
  'use strict';
  const R = String.raw, M = ML.math;
  const MCs = R`<p class="hyp"><b>Cadre.</b> MDP fini et épisodique, dynamique <b>inconnue</b> ; épisodes $S_0,A_0,R_1,\dots,S_{T-1},A_{T-1},R_T$ ; retour $G_t = \sum_{k=t}^{T-1}\gamma^{k-t}R_{k+1}$.</p>`;
  const OFF = R`<p class="hyp"><b>Cadre.</b> Politique cible $\pi$, politique de comportement $b$ qui génère les épisodes, $\rho_{t:T-1} = \prod_{k=t}^{T-1}\pi(A_k\mid S_k)/b(A_k\mid S_k)$.</p>`;
  const pick = (r, a) => a[r.int(a.length)];

  // tirages partagés avec la version anglaise (en-ch12.js)
  const G = ML.EX.mc12 = {
    ep: r => { // un épisode où la paire x revient : x, y, x, z
      const Rw = [0, 1, 2, 3].map(() => r.int(7) - 3), g = pick(r, [1, 0.5, 0.9]);
      const G3 = Rw[3], G2 = Rw[2] + g * G3, G1 = Rw[1] + g * G2, G0 = Rw[0] + g * G1;
      return { Rw, g, G0, G1, G2, G3, first: G0, every: (G0 + G2) / 2 };
    },
    eps: r => {
      const n = pick(r, [3, 4]), e = pick(r, [0.1, 0.2, 0.3]), q = r.shuffle(M.range(9)).slice(0, n).map(x => x - 2), mx = Math.max(...q);
      const pg = 1 - e + e / n, po = e / n, val = e / n * M.sum(q) + (1 - e) * mx;
      return { n, e, q, pg, po, val, mx };
    },
    is: r => {
      const rho = [0, 1, 2].map(() => pick(r, [0, 0.5, 1, 2, 4])), Gs = [0, 1, 2].map(() => r.int(9) - 2);
      if (M.sum(rho) === 0) rho[0] = 2;
      const num = M.sum(rho.map((x, i) => x * Gs[i])), den = M.sum(rho);
      return { rho, Gs, ord: num / 3, wei: num / den };
    },
    rho: r => {
      const nA = pick(r, [2, 4]), e = pick(r, [0.2, 0.5]), k = 2 + r.int(3), pb = 1 - e + e / nA;
      return { nA, e, k, pb, rho: Math.pow(1 / pb, k) };
    },
  };

  ML.EX.add(
  { id: 'mc1', ch: 12, type: 'def', title: 'Le principe de Monte Carlo', src: 'Slide 5',
    text: R`<p class="hyp"><b>Cadre.</b> $x_1,\dots,x_n$ sont des réalisations d'une variable aléatoire $X$.</p>
<p><b>Définition.</b> Pour calculer une espérance, Monte Carlo utilise la moyenne empirique : $\E[X]\approx\blank{a}$. La loi des grands nombres garantit la convergence (en probabilité) quand $n\to\infty$, si les échantillons sont [[b]] (et la variance [[c]]). L'écart-type de la moyenne décroît comme $\sigma/\blank{d}$.</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`\frac1n\sum_{i=1}^nx_i`, '1/n sum x_i', '(1/n) sum_{i=1}^n x_i', R`\frac{1}{n}\sum_i x_i`, '1/n*sum_i x_i', R`\frac1n\sum_ix_i`], tex: R`\frac1n\sum_{i=1}^nx_i` },
      b: { kind: 'word', ans: ['independants', 'indépendants', 'iid', 'i i d', 'independent'], tex: 'indépendants' },
      c: { kind: 'word', ans: ['bornee', 'bornée', 'finie', 'bounded', 'finite'], tex: 'bornée' },
      d: { kind: 'expr', ans: [R`\sqrt n`, 'sqrt(n)', 'sqrt n', '√n', 'n^(1/2)', 'n^{1/2}'], tex: R`\sqrt n` },
    } },

  { id: 'mc2', ch: 12, type: 'deriv', title: 'Loi faible des grands nombres', src: 'Slide 5 (preuve hors slides)', srcKind: 'extra',
    text: R`<p class="hyp"><b>Cadre.</b> $X_1,\dots,X_n$ i.i.d., $\E[X_i] = \mu$, $\mathrm{Var}(X_i) = \sigma^2\lt\infty$, $\bar X_n = \frac1n\sum_iX_i$.</p>
<p class="claim"><b>Proposition.</b> $\bar X_n\to\mu$ en probabilité.</p>
<p><b>Preuve.</b></p>
$$\E[\bar X_n] = \blank{a},\qquad\mathrm{Var}(\bar X_n) = \frac1{n^2}\sum_i\mathrm{Var}(X_i) = \blank{b},\qquad\mathbb P\{|\bar X_n-\mu|\ge\epsilon\}\le\blank{c}\ \xrightarrow[n\to\infty]{}\ 0.$$
<p>La variance de la somme est la somme des variances car les $X_i$ sont [[d]] ; la dernière inégalité est celle de [[e]]. $\square$</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`\mu`, 'mu', 'μ'], tex: R`\mu` },
      b: { kind: 'expr', ans: [R`\frac{\sigma^2}n`, R`\sigma^2/n`, 'sigma^2/n', 'σ^2/n', 'σ²/n'], tex: R`\frac{\sigma^2}n` },
      c: { kind: 'expr', ans: [R`\frac{\sigma^2}{n\epsilon^2}`, R`\sigma^2/(n\epsilon^2)`, 'sigma^2/(n epsilon^2)', 'σ^2/(nε^2)', 'sigma^2/(n*epsilon^2)'], tex: R`\frac{\sigma^2}{n\epsilon^2}` },
      d: { kind: 'word', ans: ['independantes', 'indépendantes', 'independants', 'independent', 'non correlees', 'uncorrelated'], tex: 'indépendantes' },
      e: { kind: 'word', ans: ['tchebychev', 'chebyshev', 'bienayme tchebychev', 'bienaymé-tchebychev', 'tchebytchev'], tex: 'Tchebychev' },
    } },

  { id: 'mc3', ch: 12, type: 'deriv', title: 'La moyenne incrémentale', src: 'Slides 10, 24 (S&B §2.4)', srcKind: 'extra',
    text: R`<p class="hyp"><b>Cadre.</b> $\bar x_n = \frac1n\sum_{i\le n}x_i$ ; on veut mettre la moyenne à jour sans stocker les $x_i$.</p>
<p><b>Preuve.</b></p>
$$n\bar x_n = \blank{a}+x_n\quad\Longrightarrow\quad\bar x_n = \bar x_{n-1}+\blank{b}\,\big(x_n-\bar x_{n-1}\big).$$
<p>C'est ainsi qu'on implémente $Q(S_t,A_t)\leftarrow\text{average}(\mathit{Returns}(S_t,A_t))$ : il suffit de garder la moyenne et le [[c]] de retours. $\square$</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`(n-1)\bar x_{n-1}`, '(n-1) xbar_{n-1}', '(n-1)x_{n-1}bar', R`(n-1)\overline{x}_{n-1}`, 'sum_{i<n} x_i', R`\sum_{i\le n-1}x_i`, R`\sum_{i=1}^{n-1}x_i`], tex: R`(n-1)\bar x_{n-1}` },
      b: { kind: 'expr', ans: [R`\frac1n`, '1/n', R`\frac{1}{n}`], tex: R`\frac1n` },
      c: { kind: 'word', ans: ['nombre', 'compte', 'count', 'number'], tex: 'nombre' },
    } },

  { id: 'mc4', ch: 12, type: 'def', title: 'Évaluation Monte Carlo de $q_\\pi$', src: 'Slides 7–8',
    text: MCs + R`<p><b>Définition.</b> Pour une politique $\pi$ fixée, on estime $q_\pi(s,a)$ par $Q(s,a) = \frac1N\sum_{i=1}^N\blank{a}$, où $G^{(i)}$ est le retour collecté après la [[b]] occurrence de $(s,a)$ dans le $i$-ème épisode qui la visite. Avec les départs exploratoires, $(s_0,a_0)$ est tiré de sorte que chaque paire ait une probabilité [[c]] d'être choisie. Aucune connaissance de la [[d]] n'est nécessaire. Dans l'algorithme, on calcule les retours à rebours : $G\leftarrow\blank{e}$ pour $t = T-1,\dots,0$.</p>`,
    blanks: {
      a: { kind: 'expr', ans: ['G^{(i)}', 'G^(i)', 'G_i', 'G^i'], tex: 'G^{(i)}' },
      b: { kind: 'word', ans: ['premiere', 'première', 'first'], tex: 'première' },
      c: { kind: 'word', ans: ['strictement positive', 'positive', 'non nulle', '>0', 'positive probability', 'nonzero'], tex: 'strictement positive' },
      d: { kind: 'word', ans: ['dynamique', 'la dynamique', 'dynamics', 'the dynamics', 'modele', 'modèle', 'model'], tex: 'dynamique' },
      e: { kind: 'expr', ans: [R`\gamma G+R_{t+1}`, 'gamma G + R_{t+1}', 'γG+R_{t+1}', 'R_{t+1}+gamma G', R`R_{t+1}+\gamma G`], tex: R`\gamma G+R_{t+1}` },
    } },

  { id: 'mc5', ch: 12, type: 'calc', title: 'Retours à rebours, première visite ou toutes les visites', src: 'Slides 8, 10',
    gen: r => {
      const g = G.ep(r);
      return { text: R`<p class="hyp"><b>Données.</b> Un épisode de 4 pas : $(S_0,A_0) = x$, $(S_1,A_1) = y$, $(S_2,A_2) = x$ (la même paire revient), $(S_3,A_3) = z$, avec les récompenses $R_1 = ${g.Rw[0]}$, $R_2 = ${g.Rw[1]}$, $R_3 = ${g.Rw[2]}$, $R_4 = ${g.Rw[3]}$ ; $\gamma = ${g.g}$.</p>
<p><b>Calcul.</b> À rebours : $G_3 = \blank{a}$, $G_2 = \blank{b}$, $G_1 = \blank{c}$, $G_0 = \blank{d}$. D'après ce seul épisode, l'estimation première visite de $q_\pi(x)$ vaut $\blank{e}$ et l'estimation « toutes les visites » vaut $\blank{f}$.</p>`,
        blanks: { a: { kind: 'num', ans: g.G3, tol: 0 }, b: { kind: 'num', ans: g.G2 }, c: { kind: 'num', ans: g.G1 }, d: { kind: 'num', ans: g.G0 }, e: { kind: 'num', ans: g.first }, f: { kind: 'num', ans: g.every } } };
    } },

  { id: 'mc6', ch: 12, type: 'def', title: 'Pourquoi estimer $q_\\pi$ plutôt que $v_\\pi$ ?', src: 'Slide 9',
    text: MCs + R`<p><b>Question.</b> À partir de $v_\pi$, la politique gloutonne s'écrit $\pi'(s) = \argmax_a\sum_{s',r}\blank{a}\,[r+\gamma v_\pi(s')]$ : elle exige le [[b]] de l'environnement. À partir de $q_\pi$, elle s'écrit simplement $\pi'(s) = \blank{c}$. En contrepartie, il faut estimer une valeur par paire $(s,a)$ et visiter toutes les paires : c'est le problème de l'[[d]].</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`p(s',r\mid s,a)`, "p(s',r|s,a)", "p(s', r | s, a)"], tex: R`p(s',r\mid s,a)` },
      b: { kind: 'word', ans: ['modele', 'modèle', 'model', 'dynamique', 'dynamics'], tex: 'modèle' },
      c: { kind: 'expr', ans: [R`\argmax_aq_\pi(s,a)`, 'argmax_a q_pi(s,a)', 'argmax_a q_π(s,a)', R`\argmax_a q_\pi(s,a)`, 'arg max_a q_pi(s,a)'], tex: R`\argmax_aq_\pi(s,a)` },
      d: { kind: 'word', ans: ['exploration'], tex: 'exploration' },
    } },

  { id: 'mc7', ch: 12, type: 'deriv', title: 'MC ES : l\'amélioration gloutonne est légitime', src: 'Slide 9',
    text: MCs + R`<p class="claim"><b>Proposition.</b> Avec $\pi_{k+1}(s) := \argmax_aq_{\pi_k}(s,a)$, on a $q_{\pi_k}(s,\pi_{k+1}(s))\ge v_{\pi_k}(s)$ pour tout $s$.</p>
<p><b>Preuve.</b></p>
$$q_{\pi_k}(s,\pi_{k+1}(s)) = q_{\pi_k}\big(s,\argmax_aq_{\pi_k}(s,a)\big) = \blank{a}\ \ge\ \blank{b} = \blank{c}.$$
<p>La dernière égalité vaut car $\pi_k$ est [[d]]. Par le théorème d'[[e]] de la politique, $\pi_{k+1}\ge\pi_k$. $\square$</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`\max_aq_{\pi_k}(s,a)`, 'max_a q_{pi_k}(s,a)', 'max_a q_pi_k(s,a)', R`\max_a q_{\pi_k}(s,a)`], tex: R`\max_aq_{\pi_k}(s,a)` },
      b: { kind: 'expr', ans: [R`q_{\pi_k}(s,\pi_k(s))`, 'q_{pi_k}(s,pi_k(s))', 'q_pi_k(s,pi_k(s))'], tex: R`q_{\pi_k}(s,\pi_k(s))` },
      c: { kind: 'expr', ans: [R`v_{\pi_k}(s)`, 'v_{pi_k}(s)', 'v_pi_k(s)'], tex: R`v_{\pi_k}(s)` },
      d: { kind: 'word', ans: ['deterministe', 'déterministe', 'deterministic'], tex: 'déterministe' },
      e: { kind: 'word', ans: ['amelioration', 'amélioration', 'improvement', 'policy improvement'], tex: 'amélioration' },
    } },

  { id: 'mc8', ch: 12, type: 'def', title: 'L\'algorithme Monte Carlo ES', src: 'Slide 10',
    text: MCs + R`<p><b>Algorithme.</b> Pour chaque épisode : choisir $(S_0,A_0)$ au hasard (toutes les paires avec une probabilité $>0$), générer l'épisode en suivant $\pi$, puis pour $t = T-1,T-2,\dots,\blank{a}$ : $G\leftarrow\gamma G+R_{t+1}$ ; sauf si la paire $(S_t,A_t)$ apparaît dans $S_0,A_0,\dots,S_{t-1},A_{t-1}$, ajouter $G$ à $\mathit{Returns}(S_t,A_t)$, faire $Q(S_t,A_t)\leftarrow\text{average}(\mathit{Returns}(S_t,A_t))$ et $\pi(S_t)\leftarrow\blank{b}$. La politique reste [[c]] pendant chaque épisode ; on l'améliore sans attendre une évaluation [[d]].</p>`,
    blanks: {
      a: { kind: 'num', ans: 0, tol: 0 },
      b: { kind: 'expr', ans: [R`\argmax_aQ(S_t,a)`, 'argmax_a Q(S_t,a)', R`\argmax_a Q(S_t,a)`, 'arg max_a Q(S_t,a)'], tex: R`\argmax_aQ(S_t,a)` },
      c: { kind: 'word', ans: ['fixe', 'fixée', 'fixee', 'fixed', 'constante', 'the same'], tex: 'fixe' },
      d: { kind: 'word', ans: ['exacte', 'complete', 'complète', 'exact', 'full'], tex: 'exacte' },
    } },

  { id: 'mc9', ch: 12, type: 'def', title: 'Politiques $\\varepsilon$-soft et $\\varepsilon$-gloutonnes', src: 'Slides 11–12',
    text: MCs + R`<p><b>Définition.</b> Une politique est $\varepsilon$-soft si $\pi(a\mid s)\ge\blank{a}$ pour tout $(s,a)$, avec $0\lt\varepsilon\lt1$ fixé. L'amélioration $\varepsilon$-gloutonne donne la probabilité $\blank{b}$ à l'action gloutonne $a^*$ et $\blank{a}$ aux autres. Elle remplace les départs [[c]] : toute action est essayée dans tout état visité.</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`\frac{\varepsilon}{|\mathcal A(s)|}`, 'epsilon/|A(s)|', 'ε/|A(s)|', R`\varepsilon/|\mathcal A(s)|`, 'eps/|A(s)|', R`\varepsilon/|A(s)|`], tex: R`\frac{\varepsilon}{|\mathcal A(s)|}` },
      b: { kind: 'expr', ans: [R`1-\varepsilon+\frac{\varepsilon}{|\mathcal A(s)|}`, '1-epsilon+epsilon/|A(s)|', '1-ε+ε/|A(s)|', R`1-\varepsilon+\varepsilon/|\mathcal A(s)|`, '1-eps+eps/|A(s)|'], tex: R`1-\varepsilon+\frac{\varepsilon}{|\mathcal A(s)|}` },
      c: { kind: 'word', ans: ['exploratoires', 'exploratoire', 'exploring', 'exploring starts'], tex: 'exploratoires' },
    } },

  { id: 'mc10', ch: 12, type: 'deriv', title: 'L\'amélioration $\\varepsilon$-gloutonne', src: 'Slide 13',
    text: MCs + R`<p class="claim"><b>Proposition.</b> Si $\pi$ est $\varepsilon$-soft et $\pi'$ est son amélioration $\varepsilon$-gloutonne, alors $\sum_a\pi'(a\mid s)q_\pi(s,a)\ge v_\pi(s)$ pour tout $s$.</p>
<p><b>Preuve.</b> On écrit $\pi(a\mid s) = \frac{\varepsilon}{|\mathcal A|}+(1-\varepsilon)\eta(a\mid s)$ avec $\eta(a\mid s) = \dfrac{\pi(a\mid s)-\blank{a}}{1-\varepsilon}\ge0$, $\sum_a\eta(a\mid s) = 1$. Alors</p>
$$\sum_a\pi'(a\mid s)q_\pi(s,a) = \frac{\varepsilon}{|\mathcal A|}\sum_aq_\pi(s,a)+(1-\varepsilon)\,\blank{b}\ \ge\ \frac{\varepsilon}{|\mathcal A|}\sum_aq_\pi(s,a)+(1-\varepsilon)\sum_a\blank{c}\,q_\pi(s,a) = \blank{d}.$$
<p>L'inégalité dit qu'un maximum est au moins une [[e]] pondérée. $\square$</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`\frac{\varepsilon}{|\mathcal A|}`, 'epsilon/|A|', 'ε/|A|', R`\varepsilon/|\mathcal A|`, R`\frac{\varepsilon}{|\mathcal A(s)|}`, 'ε/|A(s)|', 'epsilon/|A(s)|'], tex: R`\frac{\varepsilon}{|\mathcal A|}` },
      b: { kind: 'expr', ans: [R`\max_aq_\pi(s,a)`, 'max_a q_pi(s,a)', 'max_a q_π(s,a)', R`\max_a q_\pi(s,a)`], tex: R`\max_aq_\pi(s,a)` },
      c: { kind: 'expr', ans: [R`\eta(a\mid s)`, 'eta(a|s)', 'η(a|s)'], tex: R`\eta(a\mid s)` },
      d: { kind: 'expr', ans: [R`v_\pi(s)`, 'v_pi(s)', 'v_π(s)', R`\sum_a\pi(a\mid s)q_\pi(s,a)`, 'sum_a pi(a|s) q_pi(s,a)'], tex: R`v_\pi(s)` },
      e: { kind: 'word', ans: ['moyenne', 'moyenne ponderee', 'average', 'mean', 'weighted average', 'combinaison convexe', 'convex combination'], tex: 'moyenne' },
    } },

  { id: 'mc11', ch: 12, type: 'calc', title: 'Une politique $\\varepsilon$-gloutonne en chiffres', src: 'Slides 12–13',
    gen: r => {
      const g = G.eps(r);
      return { text: R`<p class="hyp"><b>Données.</b> Dans un état $s$, $|\mathcal A(s)| = ${g.n}$ actions de valeurs $q_\pi(s,\cdot) = (${g.q.join(',\\ ')})$ ; $\varepsilon = ${g.e}$.</p>
<p><b>Calcul.</b> L'amélioration $\varepsilon$-gloutonne $\pi'$ donne la probabilité $\blank{a}$ à l'action de valeur $${g.mx}$ et $\blank{b}$ à chacune des autres. Alors $\sum_a\pi'(a\mid s)\,q_\pi(s,a) = \blank{c}$.</p>`,
        blanks: { a: { kind: 'num', ans: g.pg }, b: { kind: 'num', ans: g.po }, c: { kind: 'num', ans: g.val } } };
    } },

  { id: 'mc12', ch: 12, type: 'def', title: 'Échantillonnage préférentiel', src: 'Slides 17–18',
    text: R`<p class="hyp"><b>Cadre.</b> On veut $I = \E_{X\sim p}[f(X)]$ mais on sait tirer selon une autre loi $q$.</p>
<p><b>Définition.</b> $I = \E_{X\sim q}\big[f(X)\,\blank{a}\big]$, où $w(x) = p(x)/q(x)$ est le poids d'importance. Il faut la condition de [[b]] : $p(x)>0\Rightarrow\blank{c}$. Avec $X_1,\dots,X_N$ i.i.d. selon $q$, l'estimateur $\hat I_N = \frac1N\sum_if(X_i)w(X_i)$ est [[d]] pour tout $N$, et consistant par la loi des grands nombres ; mais de grands poids peuvent rendre sa [[e]] très grande.</p>`,
    blanks: {
      a: { kind: 'expr', ans: ['w(X)', R`\frac{p(X)}{q(X)}`, 'p(X)/q(X)'], tex: 'w(X)' },
      b: { kind: 'word', ans: ['couverture', 'coverage', 'support'], tex: 'couverture' },
      c: { kind: 'expr', ans: ['q(x)>0', 'q(x) > 0'], tex: 'q(x)>0' },
      d: { kind: 'word', ans: ['sans biais', 'non biaise', 'non biaisé', 'unbiased'], tex: 'sans biais' },
      e: { kind: 'word', ans: ['variance'], tex: 'variance' },
    } },

  { id: 'mc13', ch: 12, type: 'deriv', title: 'La dynamique s\'annule, et l\'IS ordinaire est sans biais', src: 'Slides 20–22',
    text: OFF + R`<p class="claim"><b>Proposition.</b> $\rho_{t:T-1}$ ne dépend que des politiques, et $\E_b[\rho_{t:T-1}G_t\mid S_t = s] = v_\pi(s)$.</p>
<p><b>Preuve.</b></p>
$$\rho_{t:T-1} = \frac{\prod_{k=t}^{T-1}\pi(A_k\mid S_k)\,p(S_{k+1}\mid S_k,A_k)}{\prod_{k=t}^{T-1}b(A_k\mid S_k)\,p(S_{k+1}\mid S_k,A_k)} = \prod_{k=t}^{T-1}\blank{a}.$$
<p>Pour une trajectoire future $\tau$ depuis $s$, de retour $G(\tau)$ :</p>
$$\E_b[\rho G\mid S_t = s] = \sum_\tau P_b(\tau\mid s)\,\blank{b}\,G(\tau) = \sum_\tau\blank{c}\,G(\tau) = \blank{d}.$$
<p>Il faut que $b$ couvre $\pi$ : $\pi(a\mid s)>0\Rightarrow\blank{e}$. $\square$</p>`,
    blanks: {
      a: { kind: 'expr', ans: [R`\frac{\pi(A_k\mid S_k)}{b(A_k\mid S_k)}`, 'pi(A_k|S_k)/b(A_k|S_k)', 'π(A_k|S_k)/b(A_k|S_k)'], tex: R`\frac{\pi(A_k\mid S_k)}{b(A_k\mid S_k)}` },
      b: { kind: 'expr', ans: [R`\frac{P_\pi(\tau\mid s)}{P_b(\tau\mid s)}`, 'P_pi(tau|s)/P_b(tau|s)', 'P_π(τ|s)/P_b(τ|s)', R`\rho(\tau)`, 'rho(tau)'], tex: R`\frac{P_\pi(\tau\mid s)}{P_b(\tau\mid s)}` },
      c: { kind: 'expr', ans: [R`P_\pi(\tau\mid s)`, 'P_pi(tau|s)', 'P_π(τ|s)'], tex: R`P_\pi(\tau\mid s)` },
      d: { kind: 'expr', ans: [R`v_\pi(s)`, 'v_pi(s)', 'v_π(s)'], tex: R`v_\pi(s)` },
      e: { kind: 'expr', ans: [R`b(a\mid s)>0`, 'b(a|s)>0', 'b(a|s) > 0'], tex: R`b(a\mid s)>0` },
    } },

  { id: 'mc14', ch: 12, type: 'calc', title: 'IS ordinaire contre IS pondéré', src: 'Slides 21, 23',
    gen: r => {
      const g = G.is(r);
      return { text: OFF + R`<p class="hyp"><b>Données.</b> Trois retours de première visite depuis $s$, collectés sous $b$, avec leurs rapports : $(\rho_1,G_1) = (${g.rho[0]},\ ${g.Gs[0]})$, $(\rho_2,G_2) = (${g.rho[1]},\ ${g.Gs[1]})$, $(\rho_3,G_3) = (${g.rho[2]},\ ${g.Gs[2]})$.</p>
<p><b>Calcul.</b> IS ordinaire : $\widehat V_3(s) = \frac13\sum_i\rho_iG_i = \blank{a}$. IS pondéré : $V_3(s) = \sum_i\rho_iG_i\big/\sum_i\rho_i = \blank{b}$. Seul le second reste toujours entre le plus petit et le plus grand retour observé (de poids non nul).</p>`,
        blanks: { a: { kind: 'num', ans: g.ord }, b: { kind: 'num', ans: g.wei } } };
    } },

  { id: 'mc15', ch: 12, type: 'deriv', title: 'Mise à jour incrémentale de l\'IS pondéré', src: 'Slide 24',
    text: OFF + R`<p class="claim"><b>Proposition.</b> Avec $C_N = C_{N-1}+W_N$ : $V_N = V_{N-1}+\frac{W_N}{C_N}(G_N-V_{N-1})$.</p>
<p><b>Preuve.</b></p>
$$C_NV_N = \sum_{i\le N}W_iG_i = \blank{a}+W_NG_N,\qquad V_N = \frac{(C_N-W_N)V_{N-1}+W_NG_N}{C_N} = V_{N-1}+\blank{b}\,(G_N-V_{N-1}).$$
<p>On initialise $C_0 = \blank{c}$. Pour estimer $q_\pi(S_t,A_t)$, le poids est $W = \blank{d}$ : l'action $A_t$ est imposée, il n'y a rien à corriger pour elle. Avec $W_i = 1$ pour tout $i$, on retrouve la moyenne [[e]]. $\square$</p>`,
    blanks: {
      a: { kind: 'expr', ans: ['C_{N-1}V_{N-1}', 'C_{N-1} V_{N-1}', 'C_N-1 V_N-1'], tex: 'C_{N-1}V_{N-1}' },
      b: { kind: 'expr', ans: [R`\frac{W_N}{C_N}`, 'W_N/C_N'], tex: R`\frac{W_N}{C_N}` },
      c: { kind: 'num', ans: 0, tol: 0 },
      d: { kind: 'expr', ans: [R`\rho_{t+1:T-1}`, 'rho_{t+1:T-1}', 'ρ_{t+1:T-1}'], tex: R`\rho_{t+1:T-1}` },
      e: { kind: 'word', ans: ['incrementale', 'incrémentale', 'empirique', 'arithmetique', 'arithmétique', 'incremental', 'sample', 'ordinaire'], tex: 'incrémentale' },
    } },

  { id: 'mc16', ch: 12, type: 'def', title: 'Contrôle Monte Carlo hors politique', src: 'Slides 16, 25',
    text: OFF + R`<p><b>Algorithme.</b> La politique cible $\pi$ est [[a]] vis-à-vis de $Q$ ; la politique de comportement $b$ est quelconque mais [[b]]. Pour $t = T-1,\dots,0$ : $G\leftarrow\gamma G+R_{t+1}$, $C(S_t,A_t)\leftarrow C(S_t,A_t)+W$, $Q(S_t,A_t)\leftarrow Q(S_t,A_t)+\frac W{C(S_t,A_t)}[G-Q(S_t,A_t)]$, $\pi(S_t)\leftarrow\argmax_aQ(S_t,a)$ ; si $A_t\ne\pi(S_t)$, on sort de la boucle, car $\pi(A_t\mid S_t) = \blank{c}$ et tous les poids antérieurs seraient nuls ; sinon $W\leftarrow W\cdot\blank{d}$. Les méthodes on-policy sont le cas particulier $b = \blank{e}$.</p>`,
    blanks: {
      a: { kind: 'word', ans: ['gloutonne', 'greedy', 'gloutonne deterministe', 'deterministe', 'déterministe'], tex: 'gloutonne' },
      b: { kind: 'word', ans: ['soft', 'souple', 'exploratoire', 'epsilon-soft', 'ε-soft'], tex: 'soft' },
      c: { kind: 'num', ans: 0, tol: 0 },
      d: { kind: 'expr', ans: [R`\frac1{b(A_t\mid S_t)}`, '1/b(A_t|S_t)', R`\frac{1}{b(A_t\mid S_t)}`, R`\frac{\pi(A_t\mid S_t)}{b(A_t\mid S_t)}`, 'pi(A_t|S_t)/b(A_t|S_t)'], tex: R`\frac1{b(A_t\mid S_t)}` },
      e: { kind: 'expr', ans: [R`\pi`, 'pi', 'π'], tex: R`\pi` },
    } },

  { id: 'mc17', ch: 12, type: 'calc', title: 'Le rapport $\\rho$ d\'une fin d\'épisode', src: 'Slides 20, 25',
    gen: r => {
      const g = G.rho(r);
      return { text: OFF + R`<p class="hyp"><b>Données.</b> $|\mathcal A(s)| = ${g.nA}$ partout. La cible $\pi$ est gloutonne déterministe ; le comportement $b$ est $\varepsilon$-glouton vis-à-vis du même $Q$, avec $\varepsilon = ${g.e}$. Dans la fin d'épisode considérée, les $${g.k}$ actions sont toutes gloutonnes.</p>
<p><b>Calcul.</b> Pour une action gloutonne, $b(A_k\mid S_k) = \blank{a}$ et $\pi(A_k\mid S_k) = \blank{b}$. Le rapport de ces $${g.k}$ pas vaut $\rho = \blank{c}$. Si l'une des actions n'était pas gloutonne, on aurait $\rho = \blank{d}$.</p>`,
        blanks: { a: { kind: 'num', ans: g.pb }, b: { kind: 'num', ans: 1, tol: 0 }, c: { kind: 'num', ans: g.rho }, d: { kind: 'num', ans: 0, tol: 0 } } };
    } },
  );
})(window.ML);
