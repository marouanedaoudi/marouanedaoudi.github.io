---
title: "Discrete optimal transport and Sinkhorn’s algorithm"
short: "An experiment with two point clouds"
summary: "I solved the Kantorovich problem for two sets of ten points. As the regularization increases in Sinkhorn’s algorithm, each point spreads its mass over more destinations."
description: "I solved the Kantorovich problem for two sets of ten points. As the regularization increases in Sinkhorn’s algorithm, each point spreads its mass over more destinations."
abstract: "There are a hundred possible source–target pairs. The optimal plan I found uses just ten. I kept the points fixed to see how entropic regularization changes the assignment."
date: "2026-12-02"
lastmod: "2026-12-31"
weight: 2
period: "2026 (ongoing)"
paperAuthors: "Marouane Daoudi"
paperContext: "Université de Montpellier · Computational Optimal Transport · 2026 (Ongoing)"
tags: ["Optimal Transport", "Linear Programming", "Sinkhorn", "NumPy"]
projectType: "Optimal transport"
code: "https://github.com/marouanedaoudi/sinkhorn-from-scratch"
math: true
figures: ["ot"]
preview: "ot"
---

## 1. When mass has to split

{{< plate "monge" >}}
In [1781](https://math.univ-lyon1.fr/~gentil/web-these.pdf#page=105), Gaspard Monge posed an earthmoving problem. Given the current and desired shapes of the terrain, where should each shovelful of earth go to minimise the total work?

Now put all the soil at a single point and dig two holes of equal volume. A map $T$ assigns that point a single destination. A transport plan can send half the mass to each hole.

The distinction fits into one row of a Kantorovich matrix. To go from $\delta_0$ to $(\delta_{-1}+\delta_1)/2$, the only possible row is $(1/2,1/2)$.
{{< /plate >}}

The figure on my [home page](/) pairs equal quantiles. If $U$ is uniform on $(0,1)$, the points $Q_0(U)$ and $Q_1(U)$ have the required laws. Pairing them in this order minimizes the mean squared distance on the line. In the plane there is no such ordering, so I started with a small problem where I could inspect every entry of the solution.

Write $\mu=\sum_i a_i\delta_{x_i}$ and $\nu=\sum_j b_j\delta_{y_j}$, with strictly positive weights summing to one on each side. The entry $\pi_{ij}$ is the mass sent from $x_i$ to $y_j$. For $C_{ij}=\|x_i-y_j\|_2^2$, the problem is

{{< equations >}}
$$W_2^2(\mu,\nu)=\min_{\pi\in\Pi(a,b)} \sum_{i,j} C_{ij}\pi_{ij},$$
$$\Pi(a,b)=\{\pi\ge 0\mid \pi\mathbf1=a,\ \pi^\top\mathbf1=b\}.$$
{{< /equations >}}

I flatten the matrix row by row. The first block below sums adjacent entries, the second sums every $m$-th entry.

$$
\begin{pmatrix}
 I_n\otimes\mathbf1_m^\top \\
 \mathbf1_n^\top\otimes I_m
\end{pmatrix}
\operatorname{vec}_{\rm row}(\pi)
=\begin{pmatrix}a\\ b\end{pmatrix}.
$$

In the [first notebook](https://github.com/marouanedaoudi/sinkhorn-from-scratch/blob/dea349f403ace00dbdfa438d09f614832234db1e/notebooks/01_exact_ot.ipynb) I drew ten points from each of $\mathcal N(0,I_2)$ and $\mathcal N((3,3)^\top,I_2)$ with seed 0. HiGHS and POT both give $W_2^2\approx21.386766$. There are 100 variables and 20 equations. One equation is redundant because both blocks sum to the same total mass.

## 2. Why ten nonzero entries?

All weights equal $1/10$, so $10\pi$ is doubly stochastic. By the Birkhoff–von Neumann theorem it is a convex combination of permutation matrices. A linear cost on this combination is a weighted average. At least one permutation must therefore attain the minimum. Ties can also give denser optimal plans.

## 3. Adding entropy

I ordered the columns so the ten assignments in the exact plan lie on the diagonal. At the other extreme, if destinations were independent of starting points, every entry would be $1/100$. This second plan, $ab^\top$, is the reference inside the logarithm below.

To let each point send mass to several destinations, I add a penalty with $\varepsilon>0$.

$$
\min_{\pi\in\Pi(a,b)}\left\{
 \langle C,\pi\rangle+
 \varepsilon\sum_{i,j}\pi_{ij}\log\frac{\pi_{ij}}{a_i b_j}
 \right\}.
$$

The terms involving $\log a_i$ and $\log b_j$ are constant on the feasible set. Absorbing them into the dual potentials gives $\pi_{ij}=\exp((f_i+g_j-C_{ij})/\varepsilon)$. Sinkhorn alternates row and column corrections. Writing $\operatorname{LSE}(v)=\log\sum_j e^{v_j}$, one sweep is

{{< equations >}}
$$f_i \gets \varepsilon\left[\log a_i-\operatorname{LSE}_j\left(\frac{g_j-C_{ij}}{\varepsilon}\right)\right],$$
$$g_j \gets \varepsilon\left[\log b_j-\operatorname{LSE}_i\left(\frac{f_i-C_{ij}}{\varepsilon}\right)\right].$$
{{< /equations >}}

I subtract the largest argument before exponentiating and add it back after taking the logarithm. This avoids forming the tiny entries of $\exp(-C/\varepsilon)$ directly.

## 4. Reading the residual

In the [Matrix view](#ot-matrix), decrease $\varepsilon$ and watch the diagonal sharpen. The browser stops after 120 sweeps. The last update fixes the columns, so check the [row residual](#ot-sinkhorn-contraction) before comparing costs. An infeasible iterate can cost less than the exact optimum.

In the *Transport* view, I move each particle along $(1-t)x_i+ty_j$. With the exact plan these trajectories trace a Wasserstein geodesic. The Sinkhorn plan can split the mass of $x_i$ across several destinations. Its quadratic cost need no longer equal $W_2^2$.

{{< explorable "ot" >}}

At commit `dea349f`, the repository contains the linear program. I wrote the Sinkhorn comparison for this page. The notebooks on regularization, dual potentials, Sinkhorn divergence and noisy gradient flows are planned.

## References

- **Marouane Daoudi** (2026), [`sinkhorn-from-scratch` — `notebooks/01_exact_ot.ipynb`](https://github.com/marouanedaoudi/sinkhorn-from-scratch/blob/dea349f403ace00dbdfa438d09f614832234db1e/notebooks/01_exact_ot.ipynb), commit `dea349f`.
- **Marco Cuturi** (2013), *Sinkhorn Distances: Lightspeed Computation of Optimal Transport*, Advances in Neural Information Processing Systems (NeurIPS), 26.
- **Gabriel Peyré and Marco Cuturi** (2019), [*Computational Optimal Transport*](https://arxiv.org/abs/1803.00567), Foundations and Trends in Machine Learning, 11(5–6), pp. 355–607.
- **Jean Feydy, Thibault Séjourné, François-Xavier Vialard, Shun-ichi Amari, Alain Trouvé, and Gabriel Peyré** (2019), *Interpolating between Optimal Transport and MMD using Sinkhorn Divergences*, Proceedings of AISTATS, PMLR 89, pp. 2681–2690.
