---
title: "Discrete Optimal Transport: Kantorovich LP & Entropic Coupling"
date: "2026-12-02"
lastmod: "2026-12-31"
weight: 2
period: "2026 (ongoing)"
description: "Exact discrete Kantorovich optimal transport solved as a linear program with Kronecker marginal constraints and verified against POT, paired with an interactive log-domain Sinkhorn laboratory."
summary: "Exact Kantorovich linear programming in NumPy/SciPy verified against POT, and comparison with entropic Sinkhorn regularization."
tags: ["Optimal Transport", "Linear Programming", "Sinkhorn", "NumPy"]
projectType: "Personal research notebooks (in progress)"
code: "https://github.com/marouanedaoudi/sinkhorn-from-scratch"
methods: "Kantorovich primal LP, Kronecker marginal constraints, Birkhoff polytope, entropic regularization & log-domain Sinkhorn."
contribution: "Solo project: from-scratch problem formulation, vectorized & loop cost verification, LP construction and POT validation."
outcome: "Step 1 completed: exact agreement with POT (W₂² = 21.386765751526347) and sparse 10-edge permutation coupling on seed 0."
limitation: "Ongoing series: Step 1 (exact LP) is committed in the repository; Steps 2–5 (Sinkhorn, dual potentials, debiased S_λ, noisy gradient flow) are planned."
math: true
figures: ["ot"]
preview: "ot"
---

This ongoing personal repository prepares my upcoming Master’s research internship on **optimal transport and information geometry for artificial intelligence** (March–August 2027). Rather than treating optimal-transport solvers as black boxes, the goal is to derive and implement each mathematical layer in NumPy/SciPy and check every numerical output against the [Python Optimal Transport (POT)](https://pythonot.github.io/) reference library.

## 1. Kantorovich formulation as a finite-dimensional linear program

Given two discrete probability measures supported on point clouds in $\mathbb{R}^d$,

$$
\mu = \sum_{i=1}^n a_i\,\delta_{x_i},
\qquad
\nu = \sum_{j=1}^m b_j\,\delta_{y_j},
\qquad
a \in \Delta_n,\quad b \in \Delta_m,
$$

and the squared Euclidean ground cost $C_{ij} = \|x_i - y_j\|_2^2$, Kantorovich’s relaxation searches over the transport polytope of couplings with marginals $a$ and $b$:

$$
W_2^2(\mu, \nu) = \min_{\pi \in \Pi(a, b)} \langle C, \pi \rangle_F = \min_{\pi \in \Pi(a, b)} \sum_{i=1}^n \sum_{j=1}^m C_{ij}\,\pi_{ij},
$$

where

$$
\Pi(a, b) = \left\{\pi \in \mathbb{R}_+^{n \times m} : \pi\,\mathbf{1}_m = a,\ \pi^\top \mathbf{1}_n = b\right\}.
$$

Flattening $\pi$ row-wise into $\operatorname{vec}(\pi) \in \mathbb{R}^{nm}$ turns both the objective and the marginal equations into a standard linear program $\min_{z \ge 0} c^\top z$ subject to $A_{\mathrm{eq}} z = b_{\mathrm{eq}}$, with Kronecker constraint matrix{{< sidenote id="ot-rank" n="1" >}}Because $(\mathbf{1}_n^\top \otimes \mathbf{1}_m^\top)\operatorname{vec}(\pi) = \sum_{i,j}\pi_{ij}$ appears both as the sum of the first $n$ row equations and as the sum of the last $m$ column equations, $\operatorname{rank}(A_{\mathrm{eq}}) = n + m - 1$. Hence an extreme point of $\Pi(a,b)$ has at most $n + m - 1$ strictly positive entries—and for uniform marginals $n = m$, Birkhoff–von Neumann’s theorem guarantees an optimal permutation matrix scaled by $1/n$ (at most $n$ active edges).{{< /sidenote >}}

$$
A_{\mathrm{eq}} =
\begin{pmatrix}
I_n \otimes \mathbf{1}_m^\top \\
\mathbf{1}_n^\top \otimes I_m
\end{pmatrix} \in \mathbb{R}^{(n+m)\times nm},
\qquad
b_{\mathrm{eq}} = \begin{pmatrix} a \\ b \end{pmatrix}.
$$

In [`01_exact_ot.ipynb`](https://github.com/marouanedaoudi/sinkhorn-from-scratch/blob/dea349f403ace00dbdfa438d09f614832234db1e/notebooks/01_exact_ot.ipynb), two uniform 10-point clouds in $\mathbb{R}^2$ are generated with `np.random.default_rng(0)` ($x_i \sim \mathcal{N}(0, I_2)$, $y_j \sim \mathcal{N}(3\mathbf{1}, I_2)$, $a_i = b_j = 1/10$). Both explicit loop construction and tensor broadcasting (`((x[:, None, :] - y[None, :, :]) ** 2).sum(-1)`) are cross-checked before solving the $20 \times 100$ linear system with `scipy.optimize.linprog` (HiGHS):

$$
\begin{aligned}
W_2^2(\mu, \nu)_{\mathrm{linprog}} &= 21.386765751526347,\\
W_2^2(\mu, \nu)_{\mathrm{POT}} &= 21.386765751526347.
\end{aligned}
$$

## 2. Entropic regularization and log-domain Sinkhorn

Solving the exact LP scales super-quadratically in $n$ and yields a non-differentiable vertex solution whose support jumps discontinuously under perturbations of the points. Adding an entropic barrier with parameter $\varepsilon > 0$ (Cuturi, 2013; Peyré & Cuturi, 2019),

$$
\min_{\pi \in \Pi(a,b)} \langle C, \pi \rangle + \varepsilon \sum_{i,j} \pi_{ij}\!\left(\log \frac{\pi_{ij}}{a_i b_j} - 1\right),
$$

makes the problem $\varepsilon$-strongly convex in entropy and yields a unique strictly positive coupling characterized by dual potentials $(f_\varepsilon, g_\varepsilon) \in \mathbb{R}^n \times \mathbb{R}^m$:{{< sidenote id="ot-underflow" n="2" >}}Naive matrix scaling $u \leftarrow a \oslash (K v)$ with Gibbs kernel $K_{ij} = e^{-C_{ij}/\varepsilon}$ underflows in IEEE-754 float64 as soon as $C_{ij}/\varepsilon \gtrsim 710$. Pulling the maximum out of each Log-Sum-Exp update keeps iterates finite down to small $\varepsilon$, though contraction in Hilbert’s projective metric still slows down as $\varepsilon \downarrow 0$.{{< /sidenote >}}

$$
(\pi_\varepsilon)_{ij} = \exp\!\left(\frac{f_{\varepsilon,i} + g_{\varepsilon,j} - C_{ij}}{\varepsilon}\right).
$$

{{< algorithm n="1" title="Log-domain Sinkhorn–Knopp iterations" input="Cost matrix $C \in \mathbb{R}^{n\times m}$, marginals $a \in \Delta_n, b \in \Delta_m$, regularization $\varepsilon > 0$." output="Dual potentials $(f, g)$ and coupling $\pi_\varepsilon = \exp((f \oplus g - C)/\varepsilon)$." >}}
1. Initialize $f^{(0)} = 0 \in \mathbb{R}^n$ and $g^{(0)} = 0 \in \mathbb{R}^m$.
2. Update row potentials in log-domain: $f_i^{(k+1)} = \varepsilon \log a_i - \varepsilon\,\operatorname{LSE}_{j=1}^m\!\big((g_j^{(k)} - C_{ij})/\varepsilon\big)$.
3. Update column potentials in log-domain: $g_j^{(k+1)} = \varepsilon \log b_j - \varepsilon\,\operatorname{LSE}_{i=1}^n\!\big((f_i^{(k+1)} - C_{ij})/\varepsilon\big)$.
4. Repeat until $\|\pi_\varepsilon^{(k)}\mathbf{1}_m - a\|_1$ falls below tolerance, using $\operatorname{LSE}(u) = u_{\max} + \log \sum_r e^{u_r - u_{\max}}$.
{{< /algorithm >}}

## 3. Interactive laboratory: Kantorovich vertex vs Sinkhorn(ε)

The figure below loads the exact seed-0 instance and LP solution $P^\star$ from `01_exact_ot.ipynb` and runs Algorithm 1 live in the browser so the transition between the exact 10-edge permutation plan ($\varepsilon \to 0^+$) and diffused entropic couplings ($\varepsilon \gg 0$) can be inspected quantitatively.

{{< explorable "ot" >}}

## 4. Repository status, roadmap and scope

Scientific honesty requires distinguishing what is already committed in the repository from what belongs to the planned study sequence and to the interactive comparison above:

| Step | Planned notebook in `sinkhorn-from-scratch` | Mathematical focus | Repository status (`dea349f`) |
|---|---|---|---|
| **1** | `01_exact_ot.ipynb` | Discrete Kantorovich LP, Kronecker marginal matrix, $W_2^2$ plan, validation vs POT | **Completed** |
| **2** | `02_sinkhorn.ipynb` | Entropic OT, log-domain Sinkhorn updates, effect of regularization on plan sparsity | Planned (interactive preview above) |
| **3** | `03_dual_potentials.ipynb` | Dual potentials $(f_\varepsilon, g_\varepsilon)$ and how their smoothness varies with $\varepsilon$ | Planned |
| **4** | `04_sinkhorn_divergence.ipynb` | Debiased Sinkhorn divergence $S_\varepsilon(\mu,\nu)$ interpolating between $W_2^2$ ($\varepsilon\to 0$) and $\mathrm{MMD}^2$ ($\varepsilon\to\infty$) | Planned |
| **5** | `05_noisy_gradient_flow.ipynb` | Particle gradient flow driven by $\nabla g_\varepsilon$ under gradient clipping and Gaussian noise | Planned |

## References

- Repository commit [`dea349f`](https://github.com/marouanedaoudi/sinkhorn-from-scratch/commit/dea349f403ace00dbdfa438d09f614832234db1e), [`notebooks/01_exact_ot.ipynb`](https://github.com/marouanedaoudi/sinkhorn-from-scratch/blob/dea349f403ace00dbdfa438d09f614832234db1e/notebooks/01_exact_ot.ipynb).
- Gabriel Peyré and Marco Cuturi (2019), [*Computational Optimal Transport*](https://arxiv.org/abs/1803.00567), Foundations and Trends in Machine Learning, 11(5–6), pp. 355–607.
- Jean Feydy, Thibault Séjourné, François-Xavier Vialard, Shun-ichi Amari, Alain Trouvé and Gabriel Peyré (2019), *Interpolating between Optimal Transport and MMD using Sinkhorn Divergences*, AISTATS.
