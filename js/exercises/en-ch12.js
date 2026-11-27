/* English version — Chapter 12: Monte Carlo methods */
(function (ML) {
  'use strict';
  const R = String.raw, G = ML.EX.mc12;
  const MCs = R`<p class="hyp"><b>Setup.</b> Finite episodic MDP with <b>unknown</b> dynamics; episodes $S_0,A_0,R_1,\dots,S_{T-1},A_{T-1},R_T$; return $G_t = \sum_{k=t}^{T-1}\gamma^{k-t}R_{k+1}$.</p>`;
  const OFF = R`<p class="hyp"><b>Setup.</b> Target policy $\pi$, behavior policy $b$ generating the episodes, $\rho_{t:T-1} = \prod_{k=t}^{T-1}\pi(A_k\mid S_k)/b(A_k\mid S_k)$.</p>`;

  ML.EX.en({
  mc1: { title: 'The Monte Carlo principle',
    text: R`<p class="hyp"><b>Setup.</b> $x_1,\dots,x_n$ are realizations of a random variable $X$.</p>
<p><b>Definition.</b> To compute an expectation, Monte Carlo uses the sample mean: $\E[X]\approx\blank{a}$. The law of large numbers guarantees convergence (in probability) as $n\to\infty$ if the samples are [[b]] (and the variance is [[c]]). The standard deviation of the mean decreases like $\sigma/\blank{d}$.</p>`,
    words: { b: { ans: ['independent', 'iid', 'i i d', 'indépendants'], tex: 'independent' }, c: { ans: ['bounded', 'finite', 'bornée'], tex: 'bounded' } } },

  mc2: { title: 'Weak law of large numbers',
    text: R`<p class="hyp"><b>Setup.</b> $X_1,\dots,X_n$ i.i.d., $\E[X_i] = \mu$, $\mathrm{Var}(X_i) = \sigma^2\lt\infty$, $\bar X_n = \frac1n\sum_iX_i$.</p>
<p class="claim"><b>Proposition.</b> $\bar X_n\to\mu$ in probability.</p>
<p><b>Proof.</b></p>
$$\E[\bar X_n] = \blank{a},\qquad\mathrm{Var}(\bar X_n) = \frac1{n^2}\sum_i\mathrm{Var}(X_i) = \blank{b},\qquad\mathbb P\{|\bar X_n-\mu|\ge\epsilon\}\le\blank{c}\ \xrightarrow[n\to\infty]{}\ 0.$$
<p>The variance of the sum is the sum of the variances because the $X_i$ are [[d]]; the last inequality is [[e]]'s inequality. $\square$</p>`,
    words: { d: { ans: ['independent', 'uncorrelated', 'indépendantes'], tex: 'independent' }, e: { ans: ['chebyshev', 'tchebychev'], tex: 'Chebyshev' } } },

  mc3: { title: 'The incremental mean',
    text: R`<p class="hyp"><b>Setup.</b> $\bar x_n = \frac1n\sum_{i\le n}x_i$; we want to update the mean without storing the $x_i$.</p>
<p><b>Proof.</b></p>
$$n\bar x_n = \blank{a}+x_n\quad\Longrightarrow\quad\bar x_n = \bar x_{n-1}+\blank{b}\,\big(x_n-\bar x_{n-1}\big).$$
<p>This is how $Q(S_t,A_t)\leftarrow\text{average}(\mathit{Returns}(S_t,A_t))$ is implemented: it is enough to keep the mean and the [[c]] of returns. $\square$</p>`,
    words: { c: { ans: ['count', 'number', 'nombre'], tex: 'number' } } },

  mc4: { title: 'Monte Carlo evaluation of $q_\\pi$',
    text: MCs + R`<p><b>Definition.</b> For a fixed policy $\pi$, estimate $q_\pi(s,a)$ by $Q(s,a) = \frac1N\sum_{i=1}^N\blank{a}$, where $G^{(i)}$ is the return collected after the [[b]] occurrence of $(s,a)$ in the $i$-th episode that visits it. With exploring starts, $(s_0,a_0)$ is drawn so that every pair has a [[c]] probability of being selected. No knowledge of the [[d]] is required. In the algorithm, returns are computed backward: $G\leftarrow\blank{e}$ for $t = T-1,\dots,0$.</p>`,
    words: { b: { ans: ['first', 'première'], tex: 'first' }, c: { ans: ['positive', 'nonzero', 'strictly positive', 'positive probability'], tex: 'positive' }, d: { ans: ['dynamics', 'the dynamics', 'model', 'dynamique'], tex: 'dynamics' } } },

  mc5: { title: 'Backward returns, first-visit or every-visit',
    gen: r => {
      const g = G.ep(r);
      return { text: R`<p class="hyp"><b>Data.</b> A 4-step episode: $(S_0,A_0) = x$, $(S_1,A_1) = y$, $(S_2,A_2) = x$ (the same pair again), $(S_3,A_3) = z$, with rewards $R_1 = ${g.Rw[0]}$, $R_2 = ${g.Rw[1]}$, $R_3 = ${g.Rw[2]}$, $R_4 = ${g.Rw[3]}$; $\gamma = ${g.g}$.</p>
<p><b>Computation.</b> Backward: $G_3 = \blank{a}$, $G_2 = \blank{b}$, $G_1 = \blank{c}$, $G_0 = \blank{d}$. From this single episode, the first-visit estimate of $q_\pi(x)$ is $\blank{e}$ and the every-visit estimate is $\blank{f}$.</p>` };
    } },

  mc6: { title: 'Why estimate $q_\\pi$ rather than $v_\\pi$?',
    text: MCs + R`<p><b>Question.</b> From $v_\pi$, the greedy policy reads $\pi'(s) = \argmax_a\sum_{s',r}\blank{a}\,[r+\gamma v_\pi(s')]$: it requires the [[b]] of the environment. From $q_\pi$, it simply reads $\pi'(s) = \blank{c}$. The price: one value per pair $(s,a)$ must be estimated and every pair must be visited, which is the problem of [[d]].</p>`,
    words: { b: { ans: ['model', 'dynamics', 'modèle'], tex: 'model' }, d: { ans: ['exploration'], tex: 'exploration' } } },

  mc7: { title: 'MC ES: greedy improvement is legitimate',
    text: MCs + R`<p class="claim"><b>Proposition.</b> With $\pi_{k+1}(s) := \argmax_aq_{\pi_k}(s,a)$, we have $q_{\pi_k}(s,\pi_{k+1}(s))\ge v_{\pi_k}(s)$ for all $s$.</p>
<p><b>Proof.</b></p>
$$q_{\pi_k}(s,\pi_{k+1}(s)) = q_{\pi_k}\big(s,\argmax_aq_{\pi_k}(s,a)\big) = \blank{a}\ \ge\ \blank{b} = \blank{c}.$$
<p>The last equality holds because $\pi_k$ is [[d]]. By the policy [[e]] theorem, $\pi_{k+1}\ge\pi_k$. $\square$</p>`,
    words: { d: { ans: ['deterministic', 'déterministe'], tex: 'deterministic' }, e: { ans: ['improvement', 'policy improvement', 'amélioration'], tex: 'improvement' } } },

  mc8: { title: 'The Monte Carlo ES algorithm',
    text: MCs + R`<p><b>Algorithm.</b> For each episode: draw $(S_0,A_0)$ at random (all pairs with probability $>0$), generate the episode following $\pi$, then for $t = T-1,T-2,\dots,\blank{a}$: $G\leftarrow\gamma G+R_{t+1}$; unless the pair $(S_t,A_t)$ appears in $S_0,A_0,\dots,S_{t-1},A_{t-1}$, append $G$ to $\mathit{Returns}(S_t,A_t)$, set $Q(S_t,A_t)\leftarrow\text{average}(\mathit{Returns}(S_t,A_t))$ and $\pi(S_t)\leftarrow\blank{b}$. The policy stays [[c]] during each episode; it is improved without waiting for an [[d]] evaluation.</p>`,
    words: { c: { ans: ['fixed', 'the same', 'constant', 'fixe'], tex: 'fixed' }, d: { ans: ['exact', 'full', 'complete', 'exacte'], tex: 'exact' } } },

  mc9: { title: '$\\varepsilon$-soft and $\\varepsilon$-greedy policies',
    text: MCs + R`<p><b>Definition.</b> A policy is $\varepsilon$-soft if $\pi(a\mid s)\ge\blank{a}$ for every $(s,a)$, with a fixed $0\lt\varepsilon\lt1$. The $\varepsilon$-greedy improvement gives probability $\blank{b}$ to the greedy action $a^*$ and $\blank{a}$ to the others. It replaces exploring [[c]]: every action is tried in every visited state.</p>`,
    words: { c: { ans: ['starts', 'exploring starts', 'exploratoires'], tex: 'starts' } } },

  mc10: { title: '$\\varepsilon$-greedy improvement',
    text: MCs + R`<p class="claim"><b>Proposition.</b> If $\pi$ is $\varepsilon$-soft and $\pi'$ is its $\varepsilon$-greedy improvement, then $\sum_a\pi'(a\mid s)q_\pi(s,a)\ge v_\pi(s)$ for all $s$.</p>
<p><b>Proof.</b> Write $\pi(a\mid s) = \frac{\varepsilon}{|\mathcal A|}+(1-\varepsilon)\eta(a\mid s)$ with $\eta(a\mid s) = \dfrac{\pi(a\mid s)-\blank{a}}{1-\varepsilon}\ge0$, $\sum_a\eta(a\mid s) = 1$. Then</p>
$$\sum_a\pi'(a\mid s)q_\pi(s,a) = \frac{\varepsilon}{|\mathcal A|}\sum_aq_\pi(s,a)+(1-\varepsilon)\,\blank{b}\ \ge\ \frac{\varepsilon}{|\mathcal A|}\sum_aq_\pi(s,a)+(1-\varepsilon)\sum_a\blank{c}\,q_\pi(s,a) = \blank{d}.$$
<p>The inequality says that a maximum is at least a weighted [[e]]. $\square$</p>`,
    words: { e: { ans: ['average', 'mean', 'weighted average', 'convex combination', 'moyenne'], tex: 'average' } } },

  mc11: { title: 'An $\\varepsilon$-greedy policy in numbers',
    gen: r => {
      const g = G.eps(r);
      return { text: R`<p class="hyp"><b>Data.</b> In a state $s$, $|\mathcal A(s)| = ${g.n}$ actions with values $q_\pi(s,\cdot) = (${g.q.join(',\\ ')})$; $\varepsilon = ${g.e}$.</p>
<p><b>Computation.</b> The $\varepsilon$-greedy improvement $\pi'$ gives probability $\blank{a}$ to the action of value $${g.mx}$ and $\blank{b}$ to each of the others. Then $\sum_a\pi'(a\mid s)\,q_\pi(s,a) = \blank{c}$.</p>` };
    } },

  mc12: { title: 'Importance sampling',
    text: R`<p class="hyp"><b>Setup.</b> We want $I = \E_{X\sim p}[f(X)]$ but can only sample from another distribution $q$.</p>
<p><b>Definition.</b> $I = \E_{X\sim q}\big[f(X)\,\blank{a}\big]$, where $w(x) = p(x)/q(x)$ is the importance weight. We need the [[b]] condition: $p(x)>0\Rightarrow\blank{c}$. With $X_1,\dots,X_N$ i.i.d. from $q$, the estimator $\hat I_N = \frac1N\sum_if(X_i)w(X_i)$ is [[d]] for every $N$, and consistent by the law of large numbers; but large weights can make its [[e]] very large.</p>`,
    words: { b: { ans: ['coverage', 'support', 'couverture'], tex: 'coverage' }, d: { ans: ['unbiased', 'sans biais'], tex: 'unbiased' }, e: { ans: ['variance'], tex: 'variance' } } },

  mc13: { title: 'The dynamics cancel, and ordinary IS is unbiased',
    text: OFF + R`<p class="claim"><b>Proposition.</b> $\rho_{t:T-1}$ only depends on the policies, and $\E_b[\rho_{t:T-1}G_t\mid S_t = s] = v_\pi(s)$.</p>
<p><b>Proof.</b></p>
$$\rho_{t:T-1} = \frac{\prod_{k=t}^{T-1}\pi(A_k\mid S_k)\,p(S_{k+1}\mid S_k,A_k)}{\prod_{k=t}^{T-1}b(A_k\mid S_k)\,p(S_{k+1}\mid S_k,A_k)} = \prod_{k=t}^{T-1}\blank{a}.$$
<p>For a future trajectory $\tau$ from $s$ with return $G(\tau)$:</p>
$$\E_b[\rho G\mid S_t = s] = \sum_\tau P_b(\tau\mid s)\,\blank{b}\,G(\tau) = \sum_\tau\blank{c}\,G(\tau) = \blank{d}.$$
<p>$b$ must cover $\pi$: $\pi(a\mid s)>0\Rightarrow\blank{e}$. $\square$</p>` },

  mc14: { title: 'Ordinary versus weighted IS',
    gen: r => {
      const g = G.is(r);
      return { text: OFF + R`<p class="hyp"><b>Data.</b> Three first-visit returns from $s$, collected under $b$, with their ratios: $(\rho_1,G_1) = (${g.rho[0]},\ ${g.Gs[0]})$, $(\rho_2,G_2) = (${g.rho[1]},\ ${g.Gs[1]})$, $(\rho_3,G_3) = (${g.rho[2]},\ ${g.Gs[2]})$.</p>
<p><b>Computation.</b> Ordinary IS: $\widehat V_3(s) = \frac13\sum_i\rho_iG_i = \blank{a}$. Weighted IS: $V_3(s) = \sum_i\rho_iG_i\big/\sum_i\rho_i = \blank{b}$. Only the latter always stays between the smallest and the largest observed return (with nonzero weight).</p>` };
    } },

  mc15: { title: 'Incremental update for weighted IS',
    text: OFF + R`<p class="claim"><b>Proposition.</b> With $C_N = C_{N-1}+W_N$: $V_N = V_{N-1}+\frac{W_N}{C_N}(G_N-V_{N-1})$.</p>
<p><b>Proof.</b></p>
$$C_NV_N = \sum_{i\le N}W_iG_i = \blank{a}+W_NG_N,\qquad V_N = \frac{(C_N-W_N)V_{N-1}+W_NG_N}{C_N} = V_{N-1}+\blank{b}\,(G_N-V_{N-1}).$$
<p>Initialize $C_0 = \blank{c}$. To estimate $q_\pi(S_t,A_t)$, the weight is $W = \blank{d}$: the action $A_t$ is given, nothing has to be corrected for it. With $W_i = 1$ for all $i$, we recover the [[e]] mean. $\square$</p>`,
    words: { e: { ans: ['incremental', 'sample', 'ordinary', 'arithmetic', 'incrémentale'], tex: 'incremental' } } },

  mc16: { title: 'Off-policy Monte Carlo control',
    text: OFF + R`<p><b>Algorithm.</b> The target policy $\pi$ is [[a]] with respect to $Q$; the behavior policy $b$ is arbitrary but [[b]]. For $t = T-1,\dots,0$: $G\leftarrow\gamma G+R_{t+1}$, $C(S_t,A_t)\leftarrow C(S_t,A_t)+W$, $Q(S_t,A_t)\leftarrow Q(S_t,A_t)+\frac W{C(S_t,A_t)}[G-Q(S_t,A_t)]$, $\pi(S_t)\leftarrow\argmax_aQ(S_t,a)$; if $A_t\ne\pi(S_t)$, exit the loop, because $\pi(A_t\mid S_t) = \blank{c}$ and all earlier weights would vanish; otherwise $W\leftarrow W\cdot\blank{d}$. On-policy methods are the special case $b = \blank{e}$.</p>`,
    words: { a: { ans: ['greedy', 'deterministic', 'gloutonne'], tex: 'greedy' }, b: { ans: ['soft', 'epsilon-soft', 'exploratory'], tex: 'soft' } } },

  mc17: { title: 'The ratio $\\rho$ of an episode tail',
    gen: r => {
      const g = G.rho(r);
      return { text: OFF + R`<p class="hyp"><b>Data.</b> $|\mathcal A(s)| = ${g.nA}$ everywhere. The target $\pi$ is greedy deterministic; the behavior $b$ is $\varepsilon$-greedy with respect to the same $Q$, with $\varepsilon = ${g.e}$. In the episode tail considered, all $${g.k}$ actions are greedy.</p>
<p><b>Computation.</b> For a greedy action, $b(A_k\mid S_k) = \blank{a}$ and $\pi(A_k\mid S_k) = \blank{b}$. The ratio over these $${g.k}$ steps is $\rho = \blank{c}$. If one of the actions were not greedy, we would have $\rho = \blank{d}$.</p>` };
    } },
  });
})(window.ML);
