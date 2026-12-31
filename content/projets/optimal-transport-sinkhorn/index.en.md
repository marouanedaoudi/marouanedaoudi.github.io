---
title: 'Computational Optimal Transport: Kantorovich Linear Programming & Entropic Sinkhorn'
date: "2026-12-02"
lastmod: "2026-12-31"
weight: 2
period: "2026 (ongoing)"
description: "From-scratch discrete Kantorovich optimal transport via Kronecker marginal constraints verified to machine precision against POT, paired with a log-domain Sinkhorn coupling and contraction study."
summary: 'Exact Kantorovich linear programming verified against POT and log-domain Sinkhorn entropic regularization.'
cardLatexSummary: 'Exact Kantorovich linear programming $\min_{\pi \in \Pi(a,b)} \langle C, \pi \rangle$ via Kronecker marginal matrices verified to machine precision ($W_2^2 = 21.386766$) against POT, paired with log-domain Sinkhorn scaling $\pi_\varepsilon$ and McCann displacement geodesics.'
authorsNote: 'Marouane Daoudi · Personal research notebooks (Step 1 committed; Steps 2–5 in progress)'
paperAuthors: "Marouane Daoudi"
paperContext: "Université de Montpellier · Computational Optimal Transport · 2026 (Ongoing)"
abstract: |
  This ongoing research notebook series (`sinkhorn-from-scratch`) builds computational optimal transport from first principles in NumPy and SciPy in preparation for my upcoming Master’s research internship on optimal transport and information geometry for artificial intelligence (March–August 2027). We formulate the discrete Kantorovich problem over the transport polytope $\Pi(a,b)$ as a finite-dimensional linear program using explicit Kronecker-product marginal constraints, verifying machine-precision agreement ($W_2^2(\mu,\nu) = 21.386765751526347$) and Birkhoff–von Neumann vertex sparsity against the Python Optimal Transport (`POT`) library. We pair this exact solver with an interactive log-domain Sinkhorn–Knopp laboratory analyzing entropic smoothing $\varepsilon > 0$, Gibbs dual potentials, and Hilbert-metric marginal contraction.
tags: ["Optimal Transport", "Linear Programming", "Sinkhorn", "NumPy"]
projectType: "Computational Optimal Transport"
code: "https://github.com/marouanedaoudi/sinkhorn-from-scratch"
math: true
figures: ["ot"]
preview: "ot"
---

## 1. Discrete Kantorovich Relaxation & Kronecker LP Structure

Let $\mu = \sum_{i=1}^n a_i \delta_{x_i}$ and $\nu = \sum_{j=1}^m b_j \delta_{y_j}$ be two discrete probability measures on $\mathbb{R}^d$ with weights $(a, b) \in \Delta_n \times \Delta_m$ and squared Euclidean cost matrix $C_{ij} = \|x_i - y_j\|_2^2$. Kantorovich’s relaxation replaces Monge maps by couplings in the transport polytope $\Pi(a,b)$:

$$
W_2^2(\mu, \nu) = \min_{\pi \in \Pi(a, b)} \langle C, \pi \rangle_F = \min_{\pi \in \Pi(a, b)} \sum_{i=1}^n \sum_{j=1}^m C_{ij}\,\pi_{ij},
\qquad
\Pi(a, b) = \left\{\pi \in \mathbb{R}_+^{n \times m} : \pi\,\mathbf{1}_m = a,\ \pi^\top \mathbf{1}_n = b\right\}.
$$

Vectorizing $\pi$ row-wise into $z = \operatorname{vec}(\pi) \in \mathbb{R}_+^{nm}$ casts the problem into standard primal linear-programming form $\min_{z \ge 0} \operatorname{vec}(C)^\top z$ subject to $A_{\mathrm{eq}} z = b_{\mathrm{eq}}$, where the marginal incidence operator admits the Kronecker block structure{{< sidenote id="ot-rank" n="1" >}}Summing the first $n$ row equations and subtracting the last $m$ column equations yields $(\mathbf{1}_n^\top \otimes \mathbf{1}_m^\top)z - (\mathbf{1}_n^\top \otimes \mathbf{1}_m^\top)z = 0$. Thus $\operatorname{rank}(A_{\mathrm{eq}}) = n + m - 1$, implying that basic feasible solutions of $\Pi(a,b)$ have at most $n + m - 1$ nonzero entries.{{< /sidenote >}}

$$
A_{\mathrm{eq}} =
\begin{pmatrix}
I_n \otimes \mathbf{1}_m^\top \\
\mathbf{1}_n^\top \otimes I_m
\end{pmatrix} \in \mathbb{R}^{(n+m)\times nm},
\qquad
b_{\mathrm{eq}} = \begin{pmatrix} a \\ b \end{pmatrix}.
$$

In [`notebooks/01_exact_ot.ipynb`](https://github.com/marouanedaoudi/sinkhorn-from-scratch/blob/dea349f403ace00dbdfa438d09f614832234db1e/notebooks/01_exact_ot.ipynb), we sample two uniform 10-atom point clouds in $\mathbb{R}^2$ (`seed = 0`, $x_i \sim \mathcal{N}(0, I_2)$, $y_j \sim \mathcal{N}(3\mathbf{1}, I_2)$, $a_i = b_j = 1/10$), cross-check loop and tensorized cost evaluations, and solve the resulting $20 \times 100$ LP via HiGHS (`scipy.optimize.linprog`), matching `ot.emd2` in [POT](https://pythonot.github.io/) to all $15$ IEEE-754 significant digits:

$$
W_2^2(\mu, \nu)_{\mathrm{HiGHS}} = 21.386765751526347 = W_2^2(\mu, \nu)_{\mathrm{POT}}.
$$

## 2. Entropic Regularization & Log-Domain Bregman Projections

While exact network-simplex solvers scale super-quadratically ($\mathcal{O}(n^3 \log n)$) and return non-differentiable extreme points of $\Pi(a,b)$, entropic optimal transport (Cuturi, 2013; Peyré & Cuturi, 2019) regularizes the primal objective with the Kullback–Leibler divergence relative to the product measure $a \otimes b$:

$$
W_{2,\varepsilon}^2(\mu, \nu) := \min_{\pi \in \Pi(a,b)} \langle C, \pi \rangle_F + \varepsilon\,\mathrm{KL}(\pi \,\|\, a \otimes b),
\qquad
\mathrm{KL}(\pi \,\|\, a \otimes b) = \sum_{i,j} \pi_{ij}\!\left(\log\frac{\pi_{ij}}{a_i b_j} - 1\right) + 1.
$$

{{< statement kind="proposition" title="Birkhoff vertex sparsity vs. Entropic Gibbs duality" >}}
1. **Unregularized limit ($\varepsilon = 0$, $n = m$, $a = b = \mathbf{1}_n/n$):** By the Birkhoff–von Neumann theorem, $\Pi(\mathbf{1}_n/n, \mathbf{1}_n/n) = \frac{1}{n}\operatorname{conv}(\mathcal{S}_n)$, so the exact LP admits an optimal coupling $P^\star = \frac{1}{n} P_{\sigma^\star}$ supported on at most $n$ permutation edges.
2. **Entropic regime ($\varepsilon > 0$):** The objective is $\varepsilon$-strongly convex in relative entropy on $\Pi(a,b)$ and admits a unique strictly positive minimizer $\pi_\varepsilon \in \mathbb{R}_{++}^{n\times m}$ of Gibbs form

$$
(\pi_\varepsilon)_{ij} = \exp\!\left(\frac{f_{\varepsilon,i} + g_{\varepsilon,j} - C_{ij}}{\varepsilon}\right),
$$

where $(f_\varepsilon, g_\varepsilon) \in \mathbb{R}^n \times \mathbb{R}^m$ solve the concave dual $\max_{f,g} \langle f, a \rangle + \langle g, b \rangle - \varepsilon \sum_{i,j} \exp\!\big((f_i + g_j - C_{ij})/\varepsilon\big) + \varepsilon$, and $\pi_\varepsilon \to P^\star$ as $\varepsilon \downarrow 0$ when $P^\star$ is unique.
{{< /statement >}}

Direct matrix scaling $u \leftarrow a \oslash (K v)$ on the Gibbs kernel $K_{ij} = e^{-C_{ij}/\varepsilon}$ suffers numerical underflow whenever $\max_{i,j} C_{ij}/\varepsilon \gtrsim 710$. Executing alternating Bregman projections directly on dual potentials via stabilized Log-Sum-Exp ($\operatorname{LSE}$) reductions preserves precision down to small $\varepsilon$:{{< sidenote id="ot-hilbert" n="2" >}}Although log-domain stabilization prevents IEEE-754 underflow, Sinkhorn’s linear convergence rate is governed by Birkhoff’s contraction coefficient $\tanh(\Delta(C)/(4\varepsilon))$ in Hilbert’s projective metric, which approaches $1$ as $\varepsilon \downarrow 0$.{{< /sidenote >}}

{{< algorithm n="1" title="Stabilized Log-Domain Sinkhorn–Knopp Iterations" input="Cost matrix $C \in \mathbb{R}^{n\times m}$, marginals $(a, b) \in \Delta_n \times \Delta_m$, regularization $\varepsilon > 0$." output="Dual potentials $(f, g)$ and coupling $\pi_\varepsilon = \exp((f \oplus g - C)/\varepsilon)$." >}}
1. Initialize dual potentials $f^{(0)} = 0 \in \mathbb{R}^n$ and $g^{(0)} = 0 \in \mathbb{R}^m$.
2. Row projection: for $i = 1,\dots,n$, set $f_i^{(k+1)} = \varepsilon \log a_i - \varepsilon \operatorname{LSE}_{j=1}^m\!\big((g_j^{(k)} - C_{ij})/\varepsilon\big)$.
3. Column projection: for $j = 1,\dots,m$, set $g_j^{(k+1)} = \varepsilon \log b_j - \varepsilon \operatorname{LSE}_{i=1}^n\!\big((f_i^{(k+1)} - C_{ij})/\varepsilon\big)$.
4. Iterate Steps 2–3 until $\|\pi_\varepsilon^{(k)}\mathbf{1}_m - a\|_1 < \text{tol}$, evaluating $\operatorname{LSE}(u) = u_{\max} + \log \sum_r e^{u_r - u_{\max}}$.
{{< /algorithm >}}

## 3. Interactive Laboratory: Spatial Coupling, Birkhoff Diagonal & Sinkhorn Contraction

Figure 1 loads the exact `seed = 0` point clouds and LP solution $P^\star$ from `01_exact_ot.ipynb` and runs Algorithm 1 live. Ordering the columns of $\pi_\varepsilon$ by the optimal Birkhoff assignment $\sigma^\star$ in Panel (b) makes the $\varepsilon \downarrow 0$ concentration onto the $10$-edge permutation diagonal immediately visible, while animating $t \in [0,1]$ traces McCann’s displacement particles $(1-t)x_i + t y_j$.

{{< explorable "ot" >}}

## 4. Repository Status & Research Roadmap

The `sinkhorn-from-scratch` repository is structured as a progressive five-notebook study leading into my March–August 2027 research internship. At the current commit (`dea349f`), Step 1 is implemented and verified in the repository, while Steps 2–5 define the upcoming notebook sequence (with Step 2 previewed interactively above):

| Step | Notebook in `sinkhorn-from-scratch` | Mathematical scope | Status at `dea349f` |
|---|---|---|---|
| **1** | `01_exact_ot.ipynb` | Discrete Kantorovich LP, Kronecker marginal operator $A_{\mathrm{eq}}$, Birkhoff plan $P^\star$, POT verification | **Completed** |
| **2** | `02_sinkhorn.ipynb` | Entropic regularization $\varepsilon > 0$, log-domain Sinkhorn scaling, plan entropy & sparsity tradeoff | Planned (live interactive lab above) |
| **3** | `03_dual_potentials.ipynb` | Dual Kantorovich/Sinkhorn potentials $(f_\varepsilon, g_\varepsilon)$ and $c$-transform regularity across $\varepsilon$ | Planned |
| **4** | `04_sinkhorn_divergence.ipynb` | Debiased Sinkhorn divergence $S_\varepsilon(\mu,\nu) = \mathrm{OT}_\varepsilon(\mu,\nu) - \frac{1}{2}\mathrm{OT}_\varepsilon(\mu,\mu) - \frac{1}{2}\mathrm{OT}_\varepsilon(\nu,\nu)$ interpolating $W_2^2$ and $\mathrm{MMD}^2$ | Planned |
| **5** | `05_noisy_gradient_flow.ipynb` | Eulerian/Lagrangian Wasserstein particle gradient flow driven by $\nabla g_\varepsilon$ under noisy perturbations | Planned |

## References

- **Marouane Daoudi** (2026), [`sinkhorn-from-scratch` — `notebooks/01_exact_ot.ipynb`](https://github.com/marouanedaoudi/sinkhorn-from-scratch/blob/dea349f403ace00dbdfa438d09f614832234db1e/notebooks/01_exact_ot.ipynb), commit `dea349f`.
- **Marco Cuturi** (2013), *Sinkhorn Distances: Lightspeed Computation of Optimal Transport*, Advances in Neural Information Processing Systems (NeurIPS), 26.
- **Gabriel Peyré and Marco Cuturi** (2019), [*Computational Optimal Transport*](https://arxiv.org/abs/1803.00567), Foundations and Trends in Machine Learning, 11(5–6), pp. 355–607.
- **Jean Feydy, Thibault Séjourné, François-Xavier Vialard, Shun-ichi Amari, Alain Trouvé, and Gabriel Peyré** (2019), *Interpolating between Optimal Transport and MMD using Sinkhorn Divergences*, Proceedings of AISTATS, PMLR 89, pp. 2681–2690.
