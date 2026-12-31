---
title: "Projected Gradient Descent and FISTA on the L1 Ball"
latexTitle: 'Projected Gradient Descent and FISTA on the $\ell_1$ Ball'
date: 2025-05-20
lastmod: "2026-12-31"
weight: 1
period: "2025–2026"
description: "First-order convex optimization package in Python/NumPy implementing Projected Gradient Descent and FISTA for L1-constrained least squares with exact O(p log p) Euclidean projection and scikit-learn benchmarks."
summary: 'First-order solvers (PGD and FISTA) for $\ell_1$-constrained least squares with exact $\mathcal{O}(p\log p)$ Euclidean projection.'
cardLatexSummary: 'First-order solvers for $\min_{\|\beta\|_1 \le \tau} \frac{1}{2}\|X\beta - y\|_2^2$ combining exact $\mathcal{O}(p \log p)$ Euclidean $\ell_1$-ball projection with $\mathcal{O}(1/k^2)$ Nesterov acceleration, validated within $3.2 \times 10^{-8}$ of coordinate descent at $p = 200 > n = 100$.'
authorsNote: 'Marouane Daoudi · Solo Python/NumPy package (pytest, mypy, ruff CI)'
paperAuthors: "Marouane Daoudi"
paperContext: "Université de Montpellier · First-Order Convex Optimization · 2025–2026"
abstract: |
  We study the constrained Lasso problem $\min_{\|\beta\|_1 \le \tau} \frac{1}{2}\|X\beta - y\|_2^2$ in the high-dimensional regime $p > n$, where the Hessian $X^\top X$ is rank-deficient and lacks global strong convexity. Rather than penalizing the $\ell_1$ norm via soft-thresholding coordinate descent, we enforce exact primal feasibility at every iterate by coupling first-order gradient steps with exact $\mathcal{O}(p\log p)$ Euclidean projection onto the $\ell_1$ ball $\mathcal{B}_1(\tau)$ (Duchi et al., 2008). We implement and benchmark both Projected Gradient Descent ($\mathcal{O}(1/k)$) and Nesterov-accelerated FISTA ($\mathcal{O}(1/k^2)$, Beck & Teboulle, 2009) in a typed, unit-tested NumPy package (`L1BallPGD`), verifying numerical agreement within $3.20\times 10^{-8}$ (PGD) and $3.12\times 10^{-7}$ (FISTA) of `scikit-learn` on ill-conditioned designs ($n=100, p=200$).
tags: ["Optimization", "Python", "NumPy", "FISTA"]
math: true
code: "https://github.com/marouanedaoudi/L1BallPGD"
projectType: "First-Order Convex Optimization"
figures: ["pgd"]
preview: "pgd"
---

## 1. Problem Formulation

Given a design matrix $X \in \mathbb{R}^{n \times p}$, a response vector $y \in \mathbb{R}^n$, and a radius budget $\tau \ge 0$, we consider the $\ell_1$-constrained least-squares problem

$$
\min_{\beta \in \mathcal{B}_1(\tau)} f(\beta) := \frac{1}{2}\|X\beta - y\|_2^2,
\qquad
\mathcal{B}_1(\tau) = \left\{\beta \in \mathbb{R}^p : \|\beta\|_1 = \sum_{j=1}^p |\beta_j| \le \tau\right\}.
$$

The objective $f$ is convex and $L$-smooth on $\mathbb{R}^p$, with gradient $\nabla f(\beta) = X^\top(X\beta - y)$ and tight global Lipschitz constant $L = \|X\|_{\mathrm{op}}^2 = \lambda_{\max}(X^\top X)$. In the high-dimensional regime $p > n$, $\operatorname{rank}(X^\top X) \le n < p$, so $f$ is convex with $\mu = 0$ strong convexity globally. Constrained optimization over the cross-polytope $\mathcal{B}_1(\tau)$ directly exposes the geometric origin of sparsity: level sets of $f$ generically first intersect $\mathcal{B}_1(\tau)$ along low-dimensional faces where multiple coordinates vanish simultaneously.

## 2. First-Order Dynamics & Exact ℓ₁-Ball Projection

Writing $\iota_{\mathcal{B}_1(\tau)}$ for the convex indicator of the $\ell_1$ ball, the proximal operator $\operatorname{prox}_{\eta \iota_{\mathcal{B}_1(\tau)}}(v)$ reduces to the Euclidean orthogonal projection $P_\tau(v) = \arg\min_{\|w\|_1 \le \tau} \frac{1}{2}\|w - v\|_2^2$. With fixed step size $\eta = 1/L$ and initialization $\beta_0 = z_0 = 0 \in \mathbb{R}^p$, Projected Gradient Descent (PGD) performs

$$
\beta_{k+1} = P_\tau\!\big(\beta_k - \eta \nabla f(\beta_k)\big),
$$

whereas the Fast Iterative Shrinkage-Thresholding Algorithm (FISTA; Beck & Teboulle, 2009) evaluates gradients at an extrapolated momentum sequence $(z_k)_{k\ge 0}$:

$$
\begin{aligned}
\beta_{k+1} &= P_\tau\!\big(z_k - \eta \nabla f(z_k)\big), \\
\theta_{k+1} &= \frac{1 + \sqrt{1 + 4\theta_k^2}}{2}, \qquad \theta_0 = 1, \\
z_{k+1} &= \beta_{k+1} + \frac{\theta_k - 1}{\theta_{k+1}}(\beta_{k+1} - \beta_k).
\end{aligned}
$$

Every projected iterate $\beta_k$ lies strictly inside $\mathcal{B}_1(\tau)$, whereas extrapolated points $z_k$ may temporarily exit the polytope and induce non-monotone ripples in $f(\beta_k)$ while accelerating worst-case suboptimality from $\mathcal{O}(1/k)$ to $\mathcal{O}(1/k^2)$:{{< sidenote id="pgd-rates" n="1" >}}Under $L$-smoothness and convexity ($\mu = 0$), PGD satisfies $f(\beta_k) - f^\star \le \frac{L\|\beta_0 - \beta^\star\|_2^2}{2k}$, while FISTA guarantees $f(\beta_k) - f^\star \le \frac{2L\|\beta_0 - \beta^\star\|_2^2}{(k+1)^2}$ without requiring any knowledge of restricted strong convexity constants.{{< /sidenote >}}

{{< statement kind="proposition" title="KKT characterization of Euclidean $\ell_1$-ball projection" >}}
Let $v \in \mathbb{R}^p$ with $\|v\|_1 > \tau > 0$, and let $u_{(1)} \ge u_{(2)} \ge \dots \ge u_{(p)} \ge 0$ denote the sorted magnitudes $(|v_j|)_{j=1}^p$. Then the unique Euclidean projection $P_\tau(v)$ onto $\mathcal{B}_1(\tau)$ is given coordinate-wise by uniform soft-thresholding $P_\tau(v)_j = \operatorname{sign}(v_j)\max(|v_j| - \lambda^\star, 0)$, where the dual threshold $\lambda^\star > 0$ is uniquely determined by

$$
\rho = \max\left\{j \in \{1,\dots,p\} : u_{(j)} > \frac{1}{j}\left(\sum_{i=1}^j u_{(i)} - \tau\right)\right\},
\qquad
\lambda^\star = \frac{1}{\rho}\left(\sum_{i=1}^\rho u_{(i)} - \tau\right).
$$
{{< /statement >}}

Unlike radial rescaling $v \mapsto \tau v / \|v\|_1$—which never zeroes out nonzero entries—the shared KKT multiplier $\lambda^\star$ annihilates every coordinate satisfying $|v_j| \le \lambda^\star$. For instance, projecting $v = (3, 1) \in \mathbb{R}^2$ onto $\mathcal{B}_1(1)$ yields $\lambda^\star = 2$ and exact vertex $P_1(v) = (1, 0)$ rather than $(3/4, 1/4)$.

{{< algorithm n="1" title="Exact $\mathcal{O}(p\log p)$ Euclidean projection onto $\mathcal{B}_1(\tau)$ (Duchi et al., 2008)" input="Vector $v \in \mathbb{R}^p$ and radius $\tau \ge 0$." output="Projected vector $w = P_\tau(v) \in \mathcal{B}_1(\tau)$." >}}
1. If $\tau = 0$, return $0 \in \mathbb{R}^p$; if $\|v\|_1 \le \tau$, return $v$.
2. Compute magnitudes $u_j = |v_j|$, sort $u_{(1)} \ge \dots \ge u_{(p)}$, and form prefix sums $S_j = \sum_{i=1}^j u_{(i)}$.
3. Identify the active support size $\rho = \max\{1 \le j \le p : u_{(j)} > (S_j - \tau)/j\}$ and threshold $\lambda^\star = (S_\rho - \tau)/\rho$.
4. Return $w_j = \operatorname{sign}(v_j)\max(|v_j| - \lambda^\star, 0)$ for $j = 1,\dots,p$.
{{< /algorithm >}}

Each dense iteration combines a matrix-vector gradient evaluation $\mathcal{O}(np)$ with sorting-based projection $\mathcal{O}(p \log p)$, resulting in $\mathcal{O}(np + p \log p)$ arithmetic operations per step after computing $L = \|X\|_{\mathrm{op}}^2$.

## 3. Interactive Numerical Laboratory

Figure 1 pairs an exact two-dimensional quadratic geometry—where the analytical KKT path $\beta^\star(\tau)$ snaps onto the sparse vertex $(0, \tau)$ as soon as $\tau \le 7/9$—with the full $p = 200$ suboptimality trajectories from `scripts/benchmark.py`.

{{< explorable "pgd" >}}

## 4. High-Dimensional Benchmark & Statistical Scope

To validate numerical accuracy against coordinate descent in Lagrangian form, `scripts/benchmark.py` generates a standardized Gaussian design $X \in \mathbb{R}^{100 \times 200}$ ($n = 100, p = 200$, seed $42$) with $s = 10$ nonzero ground-truth coefficients and additive noise $\varepsilon \sim \mathcal{N}(0, 0.5^2 I_n)$. Fitting `scikit-learn`’s `Lasso(alpha=0.05, fit_intercept=False, tol=1e-10)` yields a reference estimate $\hat{\beta}_{\mathrm{sk}}$ whose $\ell_1$ norm defines the primal constraint radius $\tau = \|\hat{\beta}_{\mathrm{sk}}\|_1 \approx 12.730656$.{{< sidenote id="pgd-lagrange" n="2" >}}Because `scikit-learn` minimizes $\frac{1}{2n}\|X\beta - y\|_2^2 + \alpha\|\beta\|_1$, setting $\alpha = 0.05$ at $n = 100$ corresponds to Lagrangian multiplier $n\alpha = 5$ for our unnormalized objective $f(\beta)$. By convex duality, solving the primal problem at $\tau = \|\hat{\beta}_{\mathrm{sk}}\|_1$ targets the exact same minimizer.{{< /sidenote >}}

Under the relative iterate-displacement stopping rule $\|\beta_{k+1} - \beta_k\|_2 / (\|\beta_k\|_2 + 10^{-10}) < 10^{-10}$:

| Solver | Step complexity | Iterations to tol. | $\|\hat{\beta} - \hat{\beta}_{\mathrm{sk}}\|_2$ | Final objective $f(\hat{\beta})$ | Active support ($\|\hat{\beta}\|_0$ at $10^{-8}$) |
|---|---|---:|---:|---:|---:|
| **PGD** | $\mathcal{O}(np + p\log p)$ | $1\,250$ | $3.20 \times 10^{-8}$ | $13.21495763$ | $54 / 200$ |
| **FISTA** | $\mathcal{O}(np + p\log p)$ | $1\,137$ | $3.12 \times 10^{-7}$ | $13.21495763$ | $54 / 200$ |
| **`scikit-learn` CD** | Coordinate updates | Reference | $0$ | $13.21495763$ | $54 / 200$ |

Two methodological conclusions emerge from this experiment:
1. **Optimization accuracy vs. statistical support recovery:** All three solvers converge to the exact same constrained minimizer of cardinality $54$ (containing $9$ of the $10$ true signal variables alongside $45$ noise variables). Numerical convergence certifies primal optimality at radius $\tau$, whereas exact support recovery ($\hat{S} = S^\star$) would require stronger regularization (smaller $\tau$) and irrepresentability conditions on $X^\top X / n$.
2. **Software engineering & verification:** The repository (`L1BallPGD`, commit `3001c05`) ships as an installable, strictly typed Python package validated by automated `pytest`, `mypy`, and `ruff` checks covering simplex boundary cases, primal feasibility $\|\beta_k\|_1 \le \tau + 10^{-12}$, monotone PGD descent, and solver cross-consistency.

## References

- **Marouane Daoudi** (2025–2026), [`L1BallPGD` repository & benchmark suite](https://github.com/marouanedaoudi/L1BallPGD/blob/3001c0510716078ee3d1117bbef456f54ec5b2fc/scripts/benchmark.py#L27), commit `3001c05`.
- **John Duchi, Shai Shalev-Shwartz, Yoram Singer, and Tushar Chandra** (2008), [*Efficient Projections onto the $\ell_1$-Ball for Learning in High Dimensions*](https://doi.org/10.1145/1390156.1390191), Proceedings of the 25th International Conference on Machine Learning (ICML), pp. 272–279.
- **Amir Beck and Marc Teboulle** (2009), [*A Fast Iterative Shrinkage-Thresholding Algorithm for Linear Inverse Problems*](https://doi.org/10.1137/080716542), SIAM Journal on Imaging Sciences, 2(1), pp. 183–202.
