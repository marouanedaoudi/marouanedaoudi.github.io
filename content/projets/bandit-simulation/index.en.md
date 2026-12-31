---
title: 'Adaptive Bandits and Sequential Multiple Hypothesis Testing'
date: "2026-04-01"
lastmod: "2026-12-31"
weight: 3
period: "2025–2026"
description: "Sequential multiple testing with anytime FDR control under adaptive UCB sampling: Normal-Mixture confidence sequences, sequential e-processes, Successive Rejects, and megastudy benchmark traces."
summary: 'Sequential multiple testing with anytime FDR control via Normal-Mixture confidence sequences, e-processes, and adaptive UCB sampling.'
cardLatexSummary: 'Sequential multiple testing with anytime $\operatorname{FDR}(t) \le \delta$ control under adaptive UCB allocation: Normal-Mixture confidence sequences $\phi_i(\alpha)$, closed-form sequential $p$-values, two-sample uncertain-control bounds, and $e$-process betting.'
authorsNote: 'Marouane Daoudi, Ines Bahraoui & Chams-Eddine Bouaziz · Supervised M1 research project'
paperAuthors: "Marouane Daoudi, Ines Bahraoui, Chams-Eddine Bouaziz"
paperContext: "Université de Montpellier · Supervised by Adrien Nguyen-Huu & Luka Boisgibault · 2025–2026"
abstract: |
  How should a sequential observation budget be allocated across $m$ candidate treatments to rapidly identify all arms exceeding a control threshold $\mu_0$ while controlling the False Discovery Rate $\operatorname{FDR}(t) \le \delta$ at arbitrary stopping times? Following Jamieson & Jain (NeurIPS 2018), we decouple adaptive sampling from sequential multiple-testing inference and evaluate four algorithmic architectures combining Upper Confidence Bound (UCB) or phase-elimination sampling with Law-of-the-Iterated-Logarithm (LIL), Normal-Mixture confidence sequences (`V2`), sequential betting $e$-processes (`V3`), and Benjamini–Hochberg step-up thresholding. Across $330$ Monte Carlo runs ($m = 12$) and four behavioral megastudy archives (`EFFORT`, `EXERCISE`, `PENN`, `WALMART`), adaptive UCB allocation substantially accelerates discovery accumulation while maintaining empirical $\operatorname{FDR} \le 0.022$ at nominal level $\delta = 0.05$.
tags: ["Bandits", "Sequential Inference", "Multiple Testing", "Python"]
projectType: "Sequential Statistical Inference"
code: "https://github.com/Chams22/bandit_approach_simulation"
report: "/uploads/bandit.pdf"
math: true
figures: ["bandit"]
preview: "bandit"
---

## 1. Sequential Multiple Testing Problem & Decoupled Architecture

Consider $m$ treatment arms generating observations from unknown distributions with means $\mu_1, \dots, \mu_m \in \mathbb{R}$ compared against a baseline $\mu_0$ (either known a priori or estimated online from a control arm $c$). Partitioning the arms into true nulls $\mathcal{H}_0 = \{i \in [m] : \mu_i \le \mu_0\}$ and true signals $\mathcal{H}_1 = \{i \in [m] : \mu_i > \mu_0\}$, an adaptive sequential procedure chooses an arm $I_t \in [m]$ at each step $t \ge 1$ and outputs a monotonically non-decreasing discovery set $S_t \subseteq [m]$, targeting high True Positive Rate $\operatorname{TPR}(t)$ subject to anytime False Discovery Rate control:

$$
\operatorname{FDR}(t) := \mathbb{E}\!\left[\frac{|S_t \cap \mathcal{H}_0|}{|S_t| \vee 1}\right] \le \delta,
\qquad
\operatorname{TPR}(t) := \mathbb{E}\!\left[\frac{|S_t \cap \mathcal{H}_1|}{|\mathcal{H}_1|}\right] \quad (\mathcal{H}_1 \neq \varnothing).
$$

Unlike cumulative regret minimization—which concentrates pulls exclusively on $\arg\max_i \mu_i$—sequential multiple discovery requires redirecting sampling budget away from arms already certified in $S_t$ toward undecided candidates near the boundary $\mu_0$. Our implementation compares four combinations of **sampling policy** and **anytime inference**:

| Architecture | Adaptive sampling rule on $[m] \setminus S_{t-1}$ | Sequential anytime inference & BH step-up decision |
|---|---|---|
| **JJ** (Baseline) | UCB index with empirical LIL radius | Numerical root-finding on LIL boundary $\implies p_{i,t}$, followed by BH($\delta$) |
| **V2** (Normal-Mixture) | UCB index $\hat{\mu}_{i,n_i} + \phi(n_i, \delta/m, V_i, \rho)$ | Closed-form Normal-Mixture anytime $p$-value (or two-sample `VAR` bound) + BH($\delta$) |
| **V3** ($e$-Processes) | UCB index with Normal-Mixture radius | Predictable sequential betting wealth $\mathcal{K}_{i,t}$ ($p_{i,t} = 1 / \sup_{s\le t}\mathcal{K}_{i,s}$) + BH($\delta$) |
| **SR** (Elimination) | Phase-wise cyclic elimination (Successive Rejects) | Normal-Mixture anytime $p$-values evaluated via BH($\delta$) |

## 2. Normal-Mixture Confidence Sequences & Two-Sample Bounds (`V2`)

For arm $i$ pulled $s = n_i(t)$ times with empirical mean $\hat{\mu}_{i,s}$ and online predictive squared-error accumulator $V_{i,s} = \sum_{r=1}^s (X_{i,r} - \hat{\mu}_{i,r-1})^2$ ($\hat{\mu}_{i,0} = 0$), mixing Gaussian supermartingales against a conjugate prior of scale $\rho > 0$ (Howard et al., 2021) yields a closed-form time-uniform boundary:

{{< statement kind="proposition" title="Normal-Mixture confidence radius & closed-form sequential $p$-value (V2)" >}}
For scale parameter $\rho > 0$ and error level $\alpha \in (0,1)$, define the empirical-variance Normal-Mixture radius

$$
\phi(s, \alpha, V_s, \rho) = \frac{1}{s}\sqrt{2(V_s + \rho)\log\!\left(\frac{\sqrt{(V_s + \rho)/\rho}}{\alpha}\right)}.
$$

Inverting the threshold $\hat{\mu}_{i,s} - \mu_0 \ge \phi(s, \alpha, V_{i,s}, \rho)$ on the positive gap $d_{i,s} = (\hat{\mu}_{i,s} - \mu_0)_+$ yields the closed-form sequential $p$-value variable

$$
p_{i,s} = \min\!\left\{1,\ \sqrt{\frac{V_{i,s} + \rho}{\rho}}\,\exp\!\left(-\frac{s^2 d_{i,s}^2}{2(V_{i,s} + \rho)}\right)\right\} \quad (\text{with } p_{i,s} = 1 \text{ whenever } d_{i,s} \le 0).
$$
{{< /statement >}}

Sorting $p_{(1)} \le \dots \le p_{(m)}$ at step $t$, the Benjamini–Hochberg step-up rule selects the largest passing prefix $k^\star = \max\{1 \le k \le m : p_{(k)} \le \delta k / m\}$ and updates $S_t = S_{t-1} \cup \{(1), \dots, (k^\star)\}$.{{< sidenote id="bandit-two-sample" n="1" >}}When the control mean $\mu_c$ is unknown (`VAR` mode), `V2` avoids plug-in bias by testing simultaneous two-sample lower bounds $\hat{\mu}_i - \hat{\mu}_c - \phi_i(\alpha_k/2) - \phi_c(\alpha_k/2) \ge 0$ at $\alpha_k = \delta k / (m + 1)$ and adaptively pulling the control arm whenever control uncertainty dominates active candidate radii.{{< /sidenote >}}

{{< algorithm n="1" title="Adaptive UCB Sampling with Normal-Mixture Anytime BH (V2)" input="Initial warm-up draws per arm, baseline $\mu_0$, target FDR $\delta \in (0,1)$." output="Monotone sequential discovery set $(S_t)_{t \ge 1}$." >}}
1. Initialize $(n_i, \hat{\mu}_i, V_i)_{i=1}^m$ from warm-up draws and calibrate $\rho = \operatorname{median}_{i : n_i \ge 2}\!\big(V_i / (n_i - 1)\big)$.
2. At each step $t$, select among undecided arms $I_t \in \arg\max_{i \notin S_{t-1}} \big[\hat{\mu}_{i,n_i} + \phi(n_i, \delta/m, V_i, \rho)\big]$.
3. Observe $X_{I_t, n_{I_t}+1}$ and update $(n_{I_t}, \hat{\mu}_{I_t}, V_{I_t})$ in $\mathcal{O}(1)$ time.
4. Evaluate $p_{i,n_i}$ via Proposition 1, sort $p_{(1)} \le \dots \le p_{(m)}$, compute $k^\star = \max\{k : p_{(k)} \le \delta k / m\}$, and update $S_t \leftarrow S_{t-1} \cup \{(1), \dots, (k^\star)\}$.
{{< /algorithm >}}

## 3. Interactive Laboratory: Archived Megastudy Traces & `V2` Mechanics

Figure 1 reconstructs the exact cumulative discovery step functions from the repository’s archived megastudy runs (`EFFORT`, `EXERCISE`, `PENN`, `WALMART`) under both known-baseline and resampled-control (`VAR`) regimes. Figure 2 exposes the simultaneous Normal-Mixture confidence intervals and Benjamini–Hochberg step-up cutoff dynamically.

{{< explorable "bandit" >}}

## 4. Empirical Results, Statistical Assumptions & Personal Contributions

In the controlled synthetic benchmark ([report §5.1](/uploads/bandit.pdf#page=18): $m = 12$ Gaussian arms with $|\mathcal{H}_1| = 8$, $|\mathcal{H}_0| = 4$, $\mu_0 = 0$, $\sigma = 0.5$, nominal $\delta = 0.05$, horizon $T = 800$, $10$ warm-up pulls/arm, averaged over $330$ independent replications), all four adaptive variants maintain strict empirical FDR control while `V2` and `V3` achieve the highest statistical power:

| Variant | Sampling policy | Inference family | Empirical $\operatorname{TPR}(T)$ | Empirical $\operatorname{FDR}(T)$ ($\delta = 0.05$) |
|---|---|---|---:|---:|
| **JJ** | LIL-UCB | Numerical LIL inversion + BH | $0.770$ | $0.002$ |
| **V2** | Normal-Mixture UCB | Closed-form Normal-Mixture + BH | $0.831$ | $0.005$ |
| **V3** | Normal-Mixture UCB | Predictable betting $e$-process + BH | **$0.857$** | $0.022$ |
| **SR** | Successive Rejects | Closed-form Normal-Mixture + BH | $0.706$ | $0.002$ |

On the archived real-data `EFFORT` trace ($59$ discovered arms under frozen baseline), adaptive UCB completes all $59$ discoveries by step **$1\,950$** versus step **$22\,301$** under cyclic uniform allocation. Two theoretical nuances merit explicit discussion:
- **Sub-Gaussian scale & shared-control dependence:** Formal anytime validity of Proposition 1 relies on sub-Gaussian observation tails relative to the variance accumulator; furthermore, in the two-sample `VAR` regime, sharing a single online control sequence $\hat{\mu}_c$ induces positive cross-arm dependence across tests (requiring PRDS or Benjamini–Yekutieli corrections for worst-case theoretical guarantees).
- **Initialization symmetry:** In the archived `V2` codebase (`bdff6ab`), adaptive runs auto-calibrate $\rho$ via the warm-up median variance whereas `UniformAlgo` retains the user-supplied default $\rho$; isolating pure allocation gain therefore requires locking $\rho$ identically across policies.

**Verified personal contributions (`git` history of `bandit_approach_simulation`):** Within our three-student research team, I personally designed and committed the Normal-Mixture confidence sequence, closed-form $p$-value and median-based $\rho$ auto-calibration (`adaptative_algorithm_v2.py`), the two-sample uncertain-control inference and adaptive control-pulling rule (`VAR`), the $\mathcal{F}_{t-1}$-predictability fix for two-sample sequential betting wealth (`V3`), the `Successive Rejects` (`SR`) module, and the positive-arm proportion sensitivity experiments.

## References

- **Kevin Jamieson and Lalit Jain** (2018), [*A Bandit Approach to Multiple Testing with False Discovery Control*](https://arxiv.org/abs/1809.02235), Advances in Neural Information Processing Systems (NeurIPS), 31.
- **Steven R. Howard, Aaditya Ramdas, Jon McAuliffe, and Jasjeet Sekhon** (2021), *Time-uniform, nonparametric, nonasymptotic confidence sequences*, The Annals of Statistics, 49(2), pp. 1055–1080.
- **Repository & French research report:** [`Chams22/bandit_approach_simulation`](https://github.com/Chams22/bandit_approach_simulation/tree/bdff6ab960ac0bbab47daa2f1aa5389400b7994f/backend) (commit `bdff6ab`) and [full M1 report (PDF)](/uploads/bandit.pdf).
