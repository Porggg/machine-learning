/* English version — Chapter 10: RL problem formulation (MDP) */
(function (ML) {
  'use strict';
  const R = String.raw, G = ML.EX.rl10;
  const MDP = R`<p class="hyp"><b>Setup.</b> Finite MDP $(\mathcal S,\mathcal A,\mathcal R,p,d_0)$, kernel $p(s',r\mid s,a)$, policy $\pi(a\mid s)$, discount $0\le\gamma\lt1$, return $G_t = \sum_{k\ge0}\gamma^kR_{t+k+1}$.</p>`;

  ML.EX.en({
  rl1: { title: 'Definition of an MDP',
    text: R`<p class="hyp"><b>Setup.</b> At each time step $t = 0,1,2,\dots$ an agent observes a state, takes an action, then receives a reward and a new state.</p>
<p><b>Definition.</b> A Markov decision process is a tuple $(\mathcal S,\mathcal A,\mathcal R,p,\blank{a})$, where $p:\mathcal S\times\mathcal A\to\Delta(\blank{b})$ is the joint transition and reward kernel and $d_0\in\Delta(\mathcal S)$ is the initial state distribution. For each pair $(s,a)$ with $a\in\mathcal A(s)$,
$$\sum_{s'\in\mathcal S}\sum_{r\in\mathcal R}p(s',r\mid s,a) = \blank{c}.$$
The MDP is [[d]] if $\mathcal S$, $\mathcal A$ and $\mathcal R$ are finite. A task where the interaction goes on forever is called [[e]]; a task that breaks into separate episodes is called episodic.</p>`,
    words: { d: { ans: ['finite', 'fini'], tex: 'finite' }, e: { ans: ['continuing', 'continuous', 'continue'], tex: 'continuing' } } },

  rl2: { title: 'The Markov property',
    text: R`<p class="hyp"><b>Setup.</b> Trajectory $S_0,A_0,R_1,S_1,A_1,R_2,\dots$ and history $H_t = (S_{0:t},A_{0:t},R_{1:t})$.</p>
<p><b>Definition.</b> The Markov property reads
$$\mathbb P\{S_{t+1} = s',R_{t+1} = r\mid\blank{a}\} = \mathbb P\{S_{t+1} = s',R_{t+1} = r\mid\blank{b}\}.$$
The current state and action suffice to predict the distribution of the next state and reward. We also assume a [[c]] kernel: the same $p(s',r\mid s,a)$ applies at every step.</p>`,
    words: { c: { ans: ['time-homogeneous', 'homogeneous', 'stationary', 'homogène'], tex: 'time-homogeneous' } } },

  rl3: { title: 'Transition probabilities and expected rewards from the kernel',
    text: MDP + R`<p class="claim"><b>Proposition.</b> $p(s'\mid s,a)$, $r(s,a)$ and $r(s,a,s')$ can be computed from $p(s',r\mid s,a)$.</p>
<p><b>Proof.</b></p>
$$\begin{aligned}
p(s'\mid s,a) &= \mathbb P\{S_{t+1} = s'\mid S_t = s,A_t = a\} = \sum_{r\in\mathcal R}\blank{a} &&\text{(i)}\\
r(s,a) &= \E[R_{t+1}\mid S_t = s,A_t = a] = \sum_{r\in\mathcal R}r\sum_{s'\in\mathcal S}\blank{b} &&\text{(ii)}\\
r(s,a,s') &= \E[R_{t+1}\mid S_t = s,A_t = a,S_{t+1} = s'] = \sum_{r\in\mathcal R}r\,\frac{p(s',r\mid s,a)}{\blank{c}} &&\text{(iii)}
\end{aligned}$$
<p>In (i) we marginalize out the variable [[d]]: the events $\{S_{t+1} = s',R_{t+1} = r\}$, $r\in\mathcal R$, are disjoint. (iii) is the definition of a conditional probability, valid if $p(s'\mid s,a)>0$. Finally, by total expectation, $r(s,a) = \sum_{s'}\blank{e}\,r(s,a,s')$. $\square$</p>`,
    words: { d: { ans: ['r', 'reward', 'the reward', 'R_{t+1}', 'récompense'], tex: 'r (the reward)' } } },

  rl4: { title: 'Reading a kernel',
    gen: r => {
      const g = G.kernel(r);
      return { text: R`<p class="hyp"><b>Data.</b> From a pair $(s,a)$, the possible outcomes $(s',r)$ are: $(s_1,\ ${g.r1})$ with probability $${g.p1}$, $(s_1,\ ${g.r2})$ with probability $${g.p2}$, and $(s_2,\ ${g.r3})$ with probability $${g.p3}$.</p>
<p><b>Computation.</b>
$$p(s_1\mid s,a) = \blank{a},\qquad p(s_2\mid s,a) = \blank{b},\qquad r(s,a) = \blank{c},\qquad r(s,a,s_1) = \blank{d}.$$</p>` };
    } },

  rl5: { title: 'Stochastic and deterministic policies',
    text: R`<p class="hyp"><b>Setup.</b> A finite MDP; in the trajectory $(S_0,A_0,R_1,S_1,\dots)$, the kernel $p$ determines the distribution of states and rewards.</p>
<p><b>Definition.</b> A policy is a map $\pi:\mathcal S\to\blank{a}$: $\pi(a\mid s)\ge0$ and $\sum_{a\in\mathcal A(s)}\pi(a\mid s) = \blank{b}$. In the slide example, $\pi_1(a_1\mid s_3) = 0.2$ and $\pi_1(a_2\mid s_3) = 0.3$, so $\pi_1(a_3\mid s_3) = \blank{c}$. A [[d]] policy picks a single action in each state and is written $\pi:\mathcal S\to\mathcal A$. In the trajectory, the [[e]] determines the distribution of the actions $A_t$.</p>`,
    words: { d: { ans: ['deterministic', 'déterministe'], tex: 'deterministic' }, e: { ans: ['policy', 'the policy', 'pi', 'politique'], tex: 'policy' } } },

  rl6: { title: 'Recursion and bound for the return',
    text: MDP + R`<p class="claim"><b>Proposition.</b> $G_t = R_{t+1}+\gamma G_{t+1}$, and if $|R_k|\le R_{\max}$ for all $k$, then $|G_t|\le R_{\max}/(1-\gamma)$.</p>
<p><b>Proof.</b></p>
$$\begin{aligned}
G_t &= R_{t+1}+\sum_{k\ge1}\gamma^kR_{t+k+1} = R_{t+1}+\gamma\sum_{j\ge0}\gamma^j\blank{a} = R_{t+1}+\gamma\,\blank{b} &&\text{(i)}\\
|G_t| &\le\sum_{k\ge0}\gamma^k|R_{t+k+1}|\le R_{\max}\sum_{k\ge0}\gamma^k = \blank{c} &&\text{(ii)}
\end{aligned}$$
<p>In (i) we set $j = k-1$. The first inequality in (ii) is the [[d]] inequality, and the last equality is a geometric series, which converges because $\gamma\lt1$. With a finite horizon, one may also take $\gamma = \blank{e}$. $\square$</p>`,
    words: { d: { ans: ['triangle', 'triangle inequality', 'triangulaire'], tex: 'triangle' } } },

  rl7: { title: 'Computing a return backwards',
    gen: r => {
      const g = G.ret(r);
      return { text: R`<p class="hyp"><b>Data.</b> Finite horizon $T = 4$, rewards $R_1 = ${g.Rw[0]}$, $R_2 = ${g.Rw[1]}$, $R_3 = ${g.Rw[2]}$, $R_4 = ${g.Rw[3]}$, discount $\gamma = ${g.g}$.</p>
<p><b>Computation.</b> Using $G_t = R_{t+1}+\gamma G_{t+1}$ and $G_3 = R_4$:
$$G_2 = \blank{a},\qquad G_0 = \blank{b}.$$
If the sequence went on forever with $|R_k|\le R_{\max} := \max(|R_1|,\dots,|R_4|,1)$, slide 13 would give $|G_0|\le\blank{c}$.</p>` };
    } },

  rl8: { title: 'State-value and action-value functions',
    text: MDP + R`<p><b>Definition.</b> The value of a state under $\pi$ and the value of an action are
$$v_\pi(s) := \E_\pi\big[\blank{a}\mid S_t = s\big],\qquad q_\pi(s,a) := \E_\pi\big[G_t\mid\blank{b}\big].$$
$\E_\pi$ averages over the randomness of the [[c]] and of the environment. In an episodic task, a terminal state has value $\blank{d}$. The function $q_\pi$ lets the agent compare [[e]] in the same state.</p>`,
    words: { c: { ans: ['policy', 'the policy', 'pi', 'politique'], tex: 'policy' }, e: { ans: ['actions', 'action'], tex: 'actions' } } },

  rl9: { title: '$v_\\pi$ is the average of $q_\\pi$',
    text: MDP + R`<p class="claim"><b>Proposition.</b> $v_\pi(s) = \sum_{a\in\mathcal A(s)}\pi(a\mid s)\,q_\pi(s,a)$.</p>
<p><b>Proof.</b></p>
$$\begin{aligned}
v_\pi(s) = \E_\pi[G_t\mid S_t = s] &= \sum_{a\in\mathcal A(s)}\blank{a}\ \E_\pi[G_t\mid S_t = s,A_t = a] &&\text{(i)}\\
&= \sum_{a\in\mathcal A(s)}\blank{b}\;\blank{c} &&\text{(ii)}
\end{aligned}$$
<p>(i) is the law of [[d]] expectation (we condition on the value of $A_t$); (ii) uses that the action is drawn from the policy, and the definition of $q_\pi$. $\square$</p>`,
    words: { d: { ans: ['total', 'total expectation', 'iterated', 'tower', 'totale'], tex: 'total' } } },

  rl10: { title: 'State value from action values',
    gen: r => {
      const g = G.vq(r);
      return { text: R`<p class="hyp"><b>Data.</b> In a state $s$, three actions: $q_\pi(s,a_1) = ${g.q[0]}$, $q_\pi(s,a_2) = ${g.q[1]}$, $q_\pi(s,a_3) = ${g.q[2]}$, and $\pi(\cdot\mid s) = (${g.pi.join(',\\ ')})$.</p>
<p><b>Computation.</b> $v_\pi(s) = \blank{a}$. The greedy action with respect to $q_\pi$ in $s$ is $a_{\blank{b}}$, with value $\max_aq_\pi(s,a) = \blank{c}$: playing it once, then following $\pi$, yields on average $\blank{d}$ more than following $\pi$ from $s$.</p>` };
    } },

  rl11: { title: '$q_\\pi$ from $v_\\pi$ and the kernel',
    text: MDP + R`<p class="claim"><b>Proposition.</b> $q_\pi(s,a) = \sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v_\pi(s')\big]$.</p>
<p><b>Proof.</b></p>
$$\begin{aligned}
q_\pi(s,a) &= \E_\pi\big[R_{t+1}+\gamma\,\blank{a}\ \big|\ S_t = s,A_t = a\big] &&\text{(i)}\\
&= \sum_{s',r}\blank{b}\Big(r+\gamma\,\E_\pi\big[G_{t+1}\mid S_{t+1} = s'\big]\Big) &&\text{(ii)}\\
&= \sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,\blank{c}\big] &&\text{(iii)}
\end{aligned}$$
<p>(i) comes from the recursion of the return; (ii) from total expectation over $(S_{t+1},R_{t+1})$ and the [[d]] property: given $S_{t+1}$, the past brings no more information. In separated form: $q_\pi(s,a) = \blank{e}+\gamma\sum_{s'}p(s'\mid s,a)\,v_\pi(s')$. $\square$</p>`,
    words: { d: { ans: ['markov', 'markovian'], tex: 'Markov' } } },

  rl12: { title: 'An action value by hand',
    gen: r => {
      const g = G.qv(r);
      return { text: R`<p class="hyp"><b>Data.</b> From $(s,a)$: we reach $s_1$ with reward $${g.r1}$ (probability $${g.p}$), or $s_2$ with reward $${g.r2}$ (probability $${+(1 - g.p).toFixed(1)}$). We know $v_\pi(s_1) = ${g.v1}$, $v_\pi(s_2) = ${g.v2}$, and $\gamma = ${g.g}$.</p>
<p><b>Computation.</b>
$$r(s,a) = \blank{a},\qquad\sum_{s'}p(s'\mid s,a)\,v_\pi(s') = \blank{b},\qquad q_\pi(s,a) = \blank{c}.$$</p>` };
    } },

  rl13: { title: 'Bellman equation for $v_\\pi$: a two-state cycle',
    gen: r => {
      const g = G.cyc(r);
      return { text: R`<p class="hyp"><b>Data.</b> Two states; the policy always moves from $s_1$ to $s_2$ with reward $${g.a}$, and from $s_2$ to $s_1$ with reward $${g.b}$ (deterministic transitions). Discount $\gamma = ${g.g}$.</p>
<p><b>Computation.</b> The Bellman equation $v_\pi(s) = \sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)[r+\gamma v_\pi(s')]$ gives the system $v_1 = ${g.a}+${g.g}\,v_2$, $v_2 = ${g.b}+${g.g}\,v_1$, hence
$$v_\pi(s_1) = \blank{a},\qquad v_\pi(s_2) = \blank{b}.$$</p>` };
    } },

  rl14: { title: 'Optimal values and the optimality theorem',
    text: MDP + R`<p><b>Definition.</b> $v_*(s) := \blank{a}$ and $q_*(s,a) := \max_\pi q_\pi(s,a)$. We write $\pi\ge\pi'$ if $v_\pi(s)\ge v_{\pi'}(s)$ for [[b]] state $s$.</p>
<p><b>Theorem.</b> For a [[c]] MDP with $0\le\gamma\lt1$, there exists $\pi_*$ with $\pi_*\ge\pi$ for every $\pi$, and all optimal policies satisfy $v_{\pi_*} = v_*$ and $q_{\pi_*} = q_*$. The greedy policy
$$\pi_*(s)\in\blank{d}$$
is optimal; in particular, there always exists a [[e]] optimal policy.</p>`,
    words: { b: { ans: ['every', 'each', 'all', 'any', 'tout'], tex: 'every' }, c: { ans: ['finite', 'fini'], tex: 'finite' }, e: { ans: ['deterministic', 'déterministe'], tex: 'deterministic' } } },

  rl15: { title: '$v_*(s) = \\max_a q_*(s,a)$, and why the last equality holds',
    text: MDP + R`<p class="claim"><b>Proposition.</b> If $\pi_*$ is optimal, $v_*(s) = \max_{a\in\mathcal A(s)}q_{\pi_*}(s,a)$.</p>
<p><b>Proof.</b></p>
$$v_*(s) = \blank{a} = \sum_{a\in\mathcal A(s)}\blank{b}\,q_{\pi_*}(s,a) = \max_{a\in\mathcal A(s)}q_{\pi_*}(s,a).$$
<p>The first equality is item 2 of the theorem, the second is the relation between $v$ and $q$. For the last one: "$\le$" because a weighted [[c]] is at most the maximum. "$\ge$": if some $a'$ had $q_{\pi_*}(s,a')>v_*(s)$, playing $a'$ in $s$ and then following $\pi_*$ would give an expected return $\blank{d}>v_*(s)$, contradicting the definition of $v_*$ as a [[e]] over policies. $\square$</p>`,
    words: { c: { ans: ['average', 'mean', 'weighted average', 'convex combination', 'moyenne'], tex: 'average' }, e: { ans: ['maximum', 'max', 'sup', 'supremum'], tex: 'maximum' } } },

  rl16: { title: 'The Bellman optimality equation',
    text: MDP + R`<p class="claim"><b>Proposition.</b> $v_*(s) = \max_{a\in\mathcal A(s)}\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v_*(s')\big]$.</p>
<p><b>Proof.</b> For an optimal policy $\pi_*$, condition on the next state and reward:</p>
$$\begin{aligned}
q_*(s,a) = q_{\pi_*}(s,a) &= \sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,\blank{a}\big] = \sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,\blank{b}\big] &&\text{(i)}\\
v_*(s) &= \blank{c}\ q_*(s,a) &&\text{(ii)}
\end{aligned}$$
<p>Substitute (i) into (ii). $\square$ Because of the maximum, the equation is not [[d]] in $v_*$. When the model is known, it is solved by [[e]] iteration or by policy iteration.</p>`,
    words: { d: { ans: ['linear', 'linéaire'], tex: 'linear' }, e: { ans: ['value', 'valeur'], tex: 'value' } } },

  rl17: { title: 'A single-state MDP',
    gen: r => {
      const g = G.one(r);
      return { text: R`<p class="hyp"><b>Data.</b> A single state $s$ and three actions that all lead back to it, with (deterministic) rewards $${g.rw.join(',\\ ')}$. Discount $\gamma = ${g.g}$.</p>
<p><b>Computation.</b> The optimal policy repeats the best action: $v_*(s) = \blank{a}$. For the action with reward $${g.lo}$, $q_*(s,a) = \blank{b}$ (one step, then optimal). The uniform policy has value $v_\pi(s) = \blank{c}$.</p>` };
    } },

  rl18: { title: 'Bellman on the recycling robot: which action in low?',
    gen: r => {
      const g = G.robot(r);
      return { text: R`<p class="hyp"><b>Data.</b> Recycling robot: in low, <i>search</i> gives $r_{\text{search}} = ${g.rs}$ and stays low with probability $\beta = ${g.be}$, otherwise the battery dies (reward $-3$, back to high); <i>wait</i> gives $r_{\text{wait}} = ${g.rw}$ and stays low; <i>recharge</i> gives 0 and leads to high. $\gamma = ${g.g}$, $\alpha = ${g.al}$, and we take $v_*(\text{high}) = ${g.H}$, $v_*(\text{low}) = ${g.L}$ as given.</p>
<p><b>Computation.</b> With $q_*(s,a) = \sum_{s',r}p(s',r\mid s,a)[r+\gamma v_*(s')]$:
$$q_*(\text{low},\text{search}) = \blank{a},\qquad q_*(\text{low},\text{wait}) = \blank{b},\qquad q_*(\text{low},\text{recharge}) = \blank{c}.$$
The optimal action in low is [[d]].</p>` };
    } },
  });
})(window.ML);
