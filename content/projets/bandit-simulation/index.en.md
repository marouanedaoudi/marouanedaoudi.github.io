---
title: "Adaptive sampling for multiple testing"
short: "Multiple treatments, one shared control"
summary: "We compared four sampling and testing rules. I worked in particular on the case where the control mean must be estimated."
description: "We compared four sampling and testing rules. I worked in particular on the case where the control mean must be estimated."
abstract: "When several treatments share one control, a single observation from the control informs every comparison. When is it worth sampling the control again instead of a treatment?"
date: "2026-04-01"
lastmod: "2026-12-31"
weight: 3
period: "2025–2026"
paperAuthors: "Marouane Daoudi, Ines Bahraoui, Chams-Eddine Bouaziz"
paperContext: "Université de Montpellier · Supervised by Adrien Nguyen-Huu & Luka Boisgibault · 2025–2026"
tags: ["Bandits", "Sequential Inference", "Multiple Testing", "Python"]
projectType: "Sequential inference"
code: "https://github.com/Chams22/bandit_approach_simulation"
report: "/uploads/bandit.pdf"
math: true
figures: ["bandit"]
preview: "bandit"
---

## 1. Which arm should we sample next?

Suppose we have ten observations on each of three treatments and two on the control. For independent samples with unit variance and fixed sample sizes, each difference in means has variance

$$
\operatorname{Var}(\bar X_i-\bar X_0)=\frac{1}{n_i}+\frac{1}{n_0}.
$$

One more control observation reduces **all three variances** by $1/2-1/3=1/6$ each. Sampling the first treatment reduces just one variance by $1/10-1/11=1/110$. This fixed-sample calculation motivated my rule for sampling the control.

We want to identify all arms with mean above $\mu_0$. With a fixed observation budget, sampling an arm that is already clearly above the baseline leaves fewer draws for cases near the boundary. We therefore separate two decisions. An upper confidence bound guides the next draw. A multiple testing rule decides which arms enter the discovery set $S_t$.

Let $H_0=\{i:\mu_i\le\mu_0\}$ and $H_1=\{i:\mu_i>\mu_0\}$. In simulation, we know both sets and can estimate

{{< equations >}}
$$\operatorname{FDR}(t)=\mathbb E\left[\frac{|S_t\cap H_0|}{\max(1,|S_t|)}\right],$$
$$\operatorname{TPR}(t)=\mathbb E\left[\frac{|S_t\cap H_1|}{|H_1|}\right]\quad(|H_1|>0).$$
{{< /equations >}}



## 2. Inverting the boundary

For the second version (V2), I replaced a root search with a formula. After $s$ observations of one arm, write $d=(\bar X_s-\mu_0)_+$ and $V_s=\sum_{r=1}^s(X_r-\bar X_{r-1})^2$, with $\bar X_0=0$. Fix $\rho>0$. Squaring the Gaussian mixture boundary and solving for its level gives

$$
\begin{aligned}
 A&=V_s+\rho,\\
 s^2d^2 &\ge 2A\log\!\left(\frac{\sqrt{A/\rho}}{\alpha}\right),\\
 p_s&=\min\!\left(1,\sqrt{A/\rho}\,e^{-s^2d^2/(2A)}\right).
\end{aligned}
$$

We sort the $m$ scores and take the largest rank $k$ satisfying $p_{(k)}\le\delta k/m$. If no rank passes, we add nothing. Otherwise the first $k$ arms are discoveries under this Benjamini–Hochberg rule.

A detail of the [Benjamini–Hochberg rule (1995)](https://doi.org/10.1111/j.2517-6161.1995.tb02031.x) is easy to miss. Take three scores $(0.018,0.025,0.20)$ and $\delta=0.05$. The first exceeds its cutoff of $0.0167$. The second falls below $0.0333$. The third fails. We therefore select the first two. Stopping at the first failure would have discarded all three.

This inversion is algebraic. To claim validity at arbitrary stopping times we would also need to justify the empirical variance process and the warm-up estimate of $\rho$. Reusing a control arm introduces dependence, and accumulating rejections across repeated tests needs a separate FDR argument.

## 3. Replaying a single run

In the EFFORT archive with a fixed baseline, adaptive sampling reaches 59 discoveries at step 1,950. Uniform sampling gets there at step 22,301. These counts describe one run. The *Decision* view uses a separate example to show how the cutoff is computed.

{{< explorable "bandit" >}}

## 4. What the simulations show

We ran 330 simulations with twelve Gaussian arms, eight above zero, standard deviation $0.5$ and ten initial observations per arm. At horizon $T=800$ and nominal level $\delta=0.05$, V3 has the highest observed power and the largest observed false discovery rate.

| Method | Sampling | TPR | FDR |
|---|---|---:|---:|
| JJ | LIL-UCB | 0.770 | 0.002 |
| V2 | UCB | 0.831 | 0.005 |
| V3 | UCB | 0.857 | 0.022 |
| SR | Successive Rejects | 0.706 | 0.002 |

I also implemented the two-sample comparison and the control sampling rule, corrected the timing of the V3 bets so each stake depends only on past observations, and tested Successive Rejects. One comparison I would repeat is V2 against uniform sampling with identical $\rho$. The adaptive version estimates it from the warm-up median, while the uniform one keeps the supplied value.

## References

- **Kevin Jamieson and Lalit Jain** (2018), [*A Bandit Approach to Multiple Testing with False Discovery Control*](https://arxiv.org/abs/1809.02235), Advances in Neural Information Processing Systems (NeurIPS), 31.
- **Steven R. Howard, Aaditya Ramdas, Jon McAuliffe, and Jasjeet Sekhon** (2021), *Time-uniform, nonparametric, nonasymptotic confidence sequences*, The Annals of Statistics, 49(2), pp. 1055–1080.
- **Repository & French research report:** [`Chams22/bandit_approach_simulation`](https://github.com/Chams22/bandit_approach_simulation/tree/bdff6ab960ac0bbab47daa2f1aa5389400b7994f/backend) (commit `bdff6ab`) and [full M1 report (PDF)](/uploads/bandit.pdf).
