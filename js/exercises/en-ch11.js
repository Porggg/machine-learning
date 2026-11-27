/* English version — Chapter 11: policy iteration and value iteration */
(function (ML) {
  'use strict';
  const R = String.raw, G = ML.EX.dp11;
  const DP = R`<p class="hyp"><b>Setup.</b> Finite MDP, <b>known</b> dynamics $p(s',r\mid s,a)$, discount $0\le\gamma\lt1$; $T_\pi$ and $T_*$ are the Bellman operators, $\|u\|_\infty = \max_s|u(s)|$.</p>`;

  ML.EX.en({
  dp1: { title: 'Iterative policy evaluation',
    text: DP + R`<p><b>Definition.</b> To evaluate a policy $\pi$, start from any $v_0$ and apply, for every $s$,
$$v_{k+1}(s) = \sum_a\blank{a}\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,\blank{b}\big].$$
Solving the linear system directly costs $O(|\mathcal S|^{\blank{c}})$. In the algorithm of slide 13 a single array $V$ is used: the update is done [[d]], and we stop when $\Delta\lt\blank{e}$, where $\Delta$ is the largest change during a sweep.</p>`,
    words: { d: { ans: ['in-place', 'in place', 'sur place'], tex: 'in place' } } },

  dp2: { title: '$T_\\pi$ is a contraction: convergence of evaluation',
    text: DP + R`<p class="claim"><b>Proposition.</b> $\|T_\pi u-T_\pi v\|_\infty\le\gamma\|u-v\|_\infty$; hence $v_k\to v_\pi$ and the fixed point is unique.</p>
<p><b>Proof.</b> In the difference, the rewards [[a]]:</p>
$$\begin{aligned}
|(T_\pi u)(s)-(T_\pi v)(s)| &= \gamma\,\Big|\sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)\,[u(s')-v(s')]\Big|\le\gamma\,\blank{b} &&\text{(i)}\\
\|v_k-v_\pi\|_\infty &= \|T_\pi v_{k-1}-T_\pi v_\pi\|_\infty\le\blank{c}\,\|v_0-v_\pi\|_\infty &&\text{(ii)}
\end{aligned}$$
<p>(i): the weights $\pi(a\mid s)p(s',r\mid s,a)$ are nonnegative and sum to $\blank{d}$, and an average is at most the maximum. Uniqueness: if $u$ and $v$ are two fixed points, $(1-\gamma)\|u-v\|_\infty\le\blank{e}$, so $u = v$. $\square$</p>`,
    words: { a: { ans: ['cancel', 'cancel out', 'vanish', 's annulent'], tex: 'cancel' } } },

  dp3: { title: 'The first sweeps on the 4×4 grid',
    gen: r => {
      const g = G.grid(r);
      return { text: R`<p class="hyp"><b>Data.</b> 4×4 grid, two terminal corners (value 0), four deterministic actions (moving off the grid leaves you in place), reward $-1$ on every step, uniform policy ($\frac14$ per direction), $\gamma = ${g.g}$, $v_0 = 0$ (two-array evaluation).</p>
<p><b>Computation.</b> For every nonterminal cell, $v_1(s) = \blank{a}$. For a cell next to a terminal corner (exactly one direction leads there), $v_2(s) = \blank{b}$. For a cell from which no direction leads to a terminal, $v_2(s) = \blank{c}$.</p>` };
    } },

  dp4: { title: 'The policy improvement theorem',
    text: DP + R`<p><b>Notation.</b> For a deterministic policy, $\pi(s)$ is the action taken in $s$, and the Bellman equation becomes $v_\pi(s) = q_\pi(s,\blank{a})$.</p>
<p><b>Theorem.</b> Let $\pi$, $\pi'$ be deterministic policies such that $\blank{b}\ge v_\pi(s)$ for [[c]] state $s$. Then $\blank{d}\ge v_\pi(s)$ for all $s$. If moreover the inequality in the assumption is strict at some state, the inequality in the conclusion is [[e]] at that state.</p>`,
    words: { c: { ans: ['every', 'all', 'each', 'tout'], tex: 'every' }, e: { ans: ['strict', 'stricte'], tex: 'strict' } } },

  dp5: { title: 'Proof of the policy improvement theorem',
    text: DP + R`<p class="claim"><b>Proposition.</b> If $q_\pi(s,\pi'(s))\ge v_\pi(s)$ for all $s$, then $v_{\pi'}\ge v_\pi$.</p>
<p><b>Proof.</b></p>
$$\begin{aligned}
v_\pi(s)&\le q_\pi(s,\pi'(s)) = \E_{\pi'}\big[R_{t+1}+\gamma\,\blank{a}\ \big|\ S_t = s\big] &&\text{(i)}\\
&\le\E_{\pi'}\big[R_{t+1}+\gamma R_{t+2}+\gamma^2\,\blank{b}\ \big|\ S_t = s\big] &&\text{(ii)}\\
&\le\E_{\pi'}\Big[\textstyle\sum_{t=0}^{n-1}\gamma^tR_{t+1}+\blank{c}\ \Big|\ S_0 = s\Big]\ \xrightarrow[n\to\infty]{}\ \blank{d} &&\text{(iii)}
\end{aligned}$$
<p>(ii) applies the assumption at state $S_{t+1}$ (it holds in every state), then the Markov property. In (iii), the remainder goes to 0 because $v_\pi$ is [[e]] and $\gamma\lt1$. $\square$</p>`,
    words: { e: { ans: ['bounded', 'bornée', 'bornee'], tex: 'bounded' } } },

  dp6: { title: 'The greedy policy improves strictly, except at the optimum',
    text: DP + R`<p class="claim"><b>Proposition.</b> The greedy policy $\pi'(s) = \argmax_aq_\pi(s,a)$ satisfies the assumption of the improvement theorem; if $v_{\pi'} = v_\pi$, then $\pi$ is optimal.</p>
<p><b>Proof.</b></p>
$$q_\pi(s,\pi'(s)) = \blank{a}\ \ge\ \blank{b} = v_\pi(s).$$
<p>If $v_{\pi'} = v_\pi$, then for every $s$: $v_\pi(s) = \sum_{s',r}p(s',r\mid s,\pi'(s))[r+\gamma v_\pi(s')] = \blank{c}\sum_{s',r}p(s',r\mid s,a)[r+\gamma v_\pi(s')]$. This is the Bellman [[d]] equation, whose solution is unique: $v_\pi = \blank{e}$. $\square$</p>`,
    words: { d: { ans: ['optimality', 'optimalité', 'optimalite'], tex: 'optimality' } } },

  dp7: { title: 'Policy iteration',
    text: DP + R`<p><b>Algorithm.</b> Alternate evaluation (E) and improvement (I):
$$\pi_0\xrightarrow{E}v_{\pi_0}\xrightarrow{I}\pi_1\xrightarrow{E}v_{\pi_1}\cdots\xrightarrow{I}\pi_*\xrightarrow{E}v_{\pi_*}.$$
The improvement does, for each $s$: $\pi(s)\leftarrow\blank{a}\sum_{s',r}p(s',r\mid s,a)[r+\gamma V(s')]$. We stop when no action changed (<i>policy-[[b]]</i>). A finite MDP has finitely many deterministic policies, namely $\prod_s\blank{c}$, and each improvement is strict until $\pi$ is optimal: the algorithm stops after a finite number of [[d]]. To avoid oscillating between tied actions, keep the [[e]] action when it is among the best.</p>`,
    words: { b: { ans: ['stable'], tex: 'stable' }, d: { ans: ['iterations', 'iteration', 'steps', 'itérations'], tex: 'iterations' }, e: { ans: ['old', 'previous', 'current', 'ancienne'], tex: 'old' } } },

  dp8: { title: 'One improvement step by hand',
    gen: r => {
      const g = G.impr(r);
      return { text: R`<p class="hyp"><b>Data.</b> Two states $s_1$, $s_2$ and two deterministic actions: "stay" (reward $${g.rs}$, remain in the same state) and "move" (reward $${g.rm}$, go to the other state). We know $v_\pi(s_1) = ${g.x}$, $v_\pi(s_2) = ${g.y}$ and $\gamma = ${g.g}$.</p>
<p><b>Computation.</b> $q_\pi(s_1,\text{stay}) = \blank{a}$ and $q_\pi(s_1,\text{move}) = \blank{b}$. The greedy policy chooses the action [[c]] in $s_1$.</p>` };
    } },

  dp9: { title: 'Value iteration',
    text: DP + R`<p><b>Algorithm.</b> Initialize $V$ arbitrarily, with $V(\text{terminal}) = \blank{a}$, and repeat
$$V(s)\leftarrow\blank{b}\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma V(s')\big]$$
until $\Delta\lt\theta$. Output the deterministic policy $\pi(s) = \blank{c}\sum_{s',r}p(s',r\mid s,a)[r+\gamma V(s')]$. Each iteration combines policy improvement and a [[d]] truncated to a single sweep: the update is the Bellman [[e]] equation used as a rule.</p>`,
    words: { d: { ans: ['evaluation', 'policy evaluation', 'évaluation'], tex: 'policy evaluation' }, e: { ans: ['optimality', 'optimalité'], tex: 'optimality' } } },

  dp10: { title: 'Convergence of value iteration and the stopping rule',
    text: DP + R`<p class="claim"><b>Proposition.</b> $\|T_*u-T_*v\|_\infty\le\gamma\|u-v\|_\infty$, and if $\|v_{k+1}-v_k\|_\infty\le\theta$, then $\|v_{k+1}-v_*\|_\infty\le\frac{\gamma}{1-\gamma}\theta$.</p>
<p><b>Proof.</b> For two functions $f,g$ of the actions, $|\max_af(a)-\max_ag(a)|\le\blank{a}$; with $f(a) = \sum p[r+\gamma u(s')]$ and $g(a) = \sum p[r+\gamma v(s')]$ this gives the contraction. Then, by contraction and the triangle inequality:</p>
$$\|v_{k+1}-v_*\|_\infty\le\gamma\|v_k-v_*\|_\infty\le\gamma\big(\|v_k-v_{k+1}\|_\infty+\blank{b}\big),$$
<p>hence $(1-\gamma)\|v_{k+1}-v_*\|_\infty\le\gamma\,\blank{c}$. $\square$ With $\gamma = 0.9$, the guaranteed error can be up to $\blank{d}$ times the threshold $\theta$.</p>` },

  dp11: { title: 'Two value-iteration steps by hand',
    gen: r => {
      const g = G.vi(r);
      return { text: R`<p class="hyp"><b>Data.</b> States $A$ and $B$, deterministic transitions. In $A$: "go" (reward $${g.a}$, to $B$) or "stay" (reward $${g.b}$, remain in $A$). In $B$: a single action "back" (reward $${g.c}$, to $A$). $\gamma = ${g.g}$, $v_0 = 0$, synchronous update $v_{k+1} = T_*v_k$.</p>
<p><b>Computation.</b> $v_1(A) = \blank{a}$, $v_1(B) = \blank{b}$, then $v_2(A) = \blank{c}$, $v_2(B) = \blank{d}$.</p>` };
    } },

  dp12: { title: 'How many iterations? Which accuracy?',
    gen: r => {
      const g = G.stop(r);
      return { text: R`<p class="hyp"><b>Data.</b> Synchronous value iteration, $\gamma = ${g.g}$; use $\|v_k-v_*\|_\infty\le\gamma^k\|v_0-v_*\|_\infty$ and the stopping bound $\frac{\gamma}{1-\gamma}\theta$.</p>
<p><b>Computation.</b> If we stop as soon as $\|v_{k+1}-v_k\|_\infty\le\theta = ${g.th}$, the guaranteed error is at most $\blank{a}$. If $\|v_0-v_*\|_\infty = ${g.e0}$, the smallest $k$ guaranteeing $\gamma^k\cdot${g.e0}\le${g.eps}$ is $k = \blank{b}$.</p>` };
    } },

  dp13: { title: 'PI, VI and generalized policy iteration',
    text: DP + R`<p><b>Summary.</b> Policy iteration is expensive because each [[a]] needs many sweeps. Stopping the evaluation after a single sweep gives exactly [[b]] iteration. Almost all RL methods are [[c]] policy iteration: evaluation brings $V$ toward $v_\pi$, improvement makes $\pi$ [[d]] with respect to $V$. Both algorithms of the lecture assume a finite MDP and [[e]] dynamics.</p>`,
    words: { a: { ans: ['policy evaluation', 'evaluation', 'évaluation'], tex: 'policy evaluation' }, b: { ans: ['value', 'valeur'], tex: 'value' }, c: { ans: ['generalized', 'generalised', 'généralisée'], tex: 'generalized' }, d: { ans: ['greedy', 'gloutonne'], tex: 'greedy' }, e: { ans: ['known', 'connue'], tex: 'known' } } },
  });
})(window.ML);
