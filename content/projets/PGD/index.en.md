---
title: "Projected gradient and FISTA on the L1 ball"
latexTitle: "Projected gradient and FISTA on the $\\ell_1$ ball"
short: "L1BallPGD in Python"
summary: "I compared projected gradient and FISTA with coordinate descent in scikit-learn. On my simulated data, all three methods kept 45 noise variables."
description: "I compared projected gradient and FISTA with coordinate descent in scikit-learn. On my simulated data, all three methods kept 45 noise variables."
abstract: "In the two-variable example below, one coefficient vanishes as soon as the radius falls below $7/9$. You can see this on the plot or work out the threshold by minimizing a quadratic."
date: 2025-05-20
lastmod: "2026-12-31"
weight: 1
period: "2025–2026"
paperAuthors: "Marouane Daoudi"
paperContext: "Université de Montpellier · First-Order Convex Optimization · 2025–2026"
tags: ["Optimization", "Python", "NumPy", "FISTA"]
math: true
code: "https://github.com/marouanedaoudi/L1BallPGD"
projectType: "Convex optimization"
figures: ["pgd"]
preview: "pgd"
---

## 1. A projection by hand

Take $v=(3,1)$ and impose $\|w\|_1\le 1$. Dividing $v$ by its $\ell_1$ norm gives $(3/4,1/4)$, at squared distance $45/8$. The vertex $(1,0)$ is closer, at squared distance $5$. How do we find that point in dimension $p$?

For $\tau>0$, minimize $\tfrac12\|w-v\|_2^2$ over the ball $B_1(\tau)$. If $v$ is feasible, keep it. Otherwise the constraint binds. For a multiplier $\lambda\ge 0$, the Lagrangian separates across coordinates. Minimizing each quadratic plus $\lambda|w_j|$ gives

{{< equations >}}
$$P_\tau(v)_j = \operatorname{sign}(v_j)(|v_j|-\lambda)_+,$$
$$\sum_{j=1}^p (|v_j|-\lambda)_+ = \tau.$$
{{< /equations >}}

The sum decreases strictly up to $\max_j |v_j|$, so the root is unique. In the example $\lambda=2$ kills the second coordinate. Sorting the breakpoints gives the threshold in $O(p\log p)$ operations.

{{< algorithm n="1" title="Exact $\mathcal{O}(p\log p)$ Euclidean projection onto $B_1(\tau)$ (Duchi et al., 2008)" input="Vector $v \in \mathbb{R}^p$ and radius $\tau \ge 0$." output="Projected vector $w = P_\tau(v) \in B_1(\tau)$." >}}
1. If $\tau = 0$, return $0 \in \mathbb{R}^p$; if $\|v\|_1 \le \tau$, return $v$.
2. Compute magnitudes $u_j = |v_j|$, sort $u_{(1)} \ge \dots \ge u_{(p)}$, and form prefix sums $S_j = \sum_{i=1}^j u_{(i)}$.
3. Identify the active support size $\rho = \max\{1 \le j \le p : u_{(j)} > (S_j - \tau)/j\}$ and threshold $\lambda^\star = (S_\rho - \tau)/\rho$.
4. Return $w_j = \operatorname{sign}(v_j)\max(|v_j| - \lambda^\star, 0)$ for $j = 1,\dots,p$.
{{< /algorithm >}}

## 2. The FISTA step

I use this projection to fit a least-squares model with a fixed budget on its coefficients.

$$
\min_{\|\beta\|_1\le\tau} f(\beta),
\qquad f(\beta)=\tfrac12\|X\beta-y\|_2^2.
$$

Set $L=\|X\|_{\mathrm{op}}^2>0$ and $z_0=\beta_0=0$. Both methods take the same step

$$
\beta_{k+1}=P_\tau\!\left(z_k-\tfrac1L X^\top(Xz_k-y)\right).
$$

PGD takes $z_{k+1}=\beta_{k+1}$. FISTA extrapolates from the last two iterates, starting with $\theta_0=1$.

{{< equations >}}
$$\theta_{k+1}=\tfrac12\left(1+\sqrt{1+4\theta_k^2}\right),$$
$$z_{k+1}=\beta_{k+1} +\frac{\theta_k-1}{\theta_{k+1}}(\beta_{k+1}-\beta_k).$$
{{< /equations >}}

Each $\beta_k$ lies in the closed ball, often on its boundary. The extrapolated $z_k$ can leave it. FISTA improves the worst-case objective bound from $O(1/k)$ to $O(1/k^2)$ even when $p>n$ and $X^\top X$ is singular. Its loss can still increase from one step to the next.

## 3. The threshold at 7/9

Set the radius to $0.70$ in the figure. The minimum lies on the vertical axis. Increase the radius to $0.80$ and the first coefficient has already reached $0.02$. We can work out exactly where it leaves zero.

Here $X=\operatorname{diag}(1,3)$ and $y=(2,3)$. Flipping a negative coefficient to its positive value reduces the loss at no cost in norm. For $\tau<3$ the unconstrained minimum $(2,1)$ is outside the diamond. We only need to search the edge in the first quadrant, writing $\beta=(b,\tau-b)$ with $0\le b\le\tau$.

$$
\begin{aligned}
g(b)&=\tfrac12(b-2)^2+\tfrac92(\tau-b-1)^2,\\
g'(b)&=10b+7-9\tau.
\end{aligned}
$$

At the vertex, $g'(0)=7-9\tau$. If this is nonnegative, moving along the edge can only increase the loss. Once it turns negative, the minimum slides along the edge to $b=(9\tau-7)/10$. The coefficient is exactly zero over the entire interval $[0,7/9]$.

These exact zeros are how [Tibshirani’s Lasso (1996)](https://doi.org/10.1111/j.2517-6161.1996.tb02080.x) performs variable selection. In the [Convergence](#pgd-convergence) view I switch to 200 features to see which ones drop out at a fixed radius.

{{< explorable "pgd" >}}

## 4. Selected variables

I generated a standardized Gaussian design with $n=100$, $p=200$, ten nonzero coefficients and Gaussian noise of standard deviation $0.5$ (seed 42). I first fitted scikit-learn’s Lasso with $\alpha=0.05$ and no intercept. Its solution sets the radius $\tau=\|\hat\beta_{\rm sk}\|_1\approx12.730656$. This choice makes the two formulations comparable. The penalized objective is $f/n+\alpha\|\beta\|_1$, so the multiplier for $f$ is $n\alpha=5$.

| Solver | Steps | $f(\hat\beta)$ | $\|\hat\beta-\hat\beta_{\rm sk}\|_2$ |
|---|---:|---:|---:|
| PGD | 1 250 | 7.223605 | $3.20\times10^{-8}$ |
| FISTA | 1 137 | 7.223605 | $3.12\times10^{-7}$ |

I stopped when the relative change in coefficients fell below $10^{-10}$. At a support threshold of $10^{-8}$, each solver retained 54 variables. Only nine were among the original ten. The close numerical agreement answers a question about optimization. It leaves the choice of radius for variable selection open.

## References

- **Marouane Daoudi** (2025–2026), [`L1BallPGD` repository & benchmark suite](https://github.com/marouanedaoudi/L1BallPGD/blob/3001c0510716078ee3d1117bbef456f54ec5b2fc/scripts/benchmark.py#L27), commit `3001c05`.
- **John Duchi, Shai Shalev-Shwartz, Yoram Singer, and Tushar Chandra** (2008), [*Efficient Projections onto the $\ell_1$-Ball for Learning in High Dimensions*](https://doi.org/10.1145/1390156.1390191), Proceedings of the 25th International Conference on Machine Learning (ICML), pp. 272–279.
- **Amir Beck and Marc Teboulle** (2009), [*A Fast Iterative Shrinkage-Thresholding Algorithm for Linear Inverse Problems*](https://doi.org/10.1137/080716542), SIAM Journal on Imaging Sciences, 2(1), pp. 183–202.
