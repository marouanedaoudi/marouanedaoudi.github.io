---
title: 'Discrete Constraint Propagation and Backtracking Search on Planar Grid Graphs'
date: 2026-03-31
lastmod: "2026-12-31"
weight: 5
tier: "archive"
period: "2026"
description: "Solo R package implementing fixed-point local constraint propagation, minimum-slack backtracking search, BFS Jordan-cycle validation, and an interactive Shiny application for Slitherlink puzzles."
summary: 'Constraint propagation, minimum-slack backtracking, and global BFS single-cycle validation in an R/Shiny package.'
cardLatexSummary: 'Exact constraint-satisfaction solver over planar grid edges $e \in \{-1, 0, +1\}^E$ combining fixed-point local degree propagation, minimum-slack branching, premature sub-loop pruning, and global BFS single-cycle verification.'
authorsNote: 'Marouane Daoudi · Solo R package & Shiny interface (slitherlink-shiny)'
paperAuthors: "Marouane Daoudi"
paperContext: "Université de Montpellier · Discrete Algorithms & R Package Engineering · 2026"
abstract: |
  Slitherlink is an NP-complete planar graph constraint-satisfaction problem asking for a single simple closed cycle $C \subseteq E$ on an $n \times m$ rectangular lattice whose incidence counts match prescribed cell clues $c_{ij} \in \{0,1,2,3\}$. Because local degree constraints ($\deg_C(v) \in \{0, 2\}$) cannot distinguish a single Jordan loop from disjoint union cycles, we design an exact solver in R (`slitherlink-shiny`) coupling fixed-point local constraint propagation with minimum-slack depth-first backtracking and breadth-first connected-component pruning, packaged with solution-uniqueness verification (`count_solutions`) and an interactive Shiny interface.
tags: ["R", "Shiny", "Constraint Satisfaction", "Backtracking"]
math: true
figures: ["slitherlink"]
code: "https://github.com/marouanedaoudi/slitherlink-shiny"
docs: "https://marouanedaoudi.github.io/slitherlink-shiny/"
projectType: "Discrete Algorithms & R Package"
preview: "slitherlink"
---

## 1. Graph Formulation & Global Connectivity Constraint

Consider the planar lattice graph $G = (V, E)$ of an $n \times m$ cell grid with $|V| = (n+1)(m+1)$ vertices and $|E| = (n+1)m + n(m+1)$ undirected unit segments, partitioned into horizontal edges $H \in \{-1, 0, +1\}^{(n+1)\times m}$ and vertical edges $V_{\mathrm{edge}} \in \{-1, 0, +1\}^{n\times (m+1)}$ (`+1` drawn, `-1` excluded, `0` undecided). Given partial cell clues $c_{ij} \in \{0,1,2,3\}$ on a subset $\mathcal{C} \subseteq [n]\times [m]$, a valid assignment $x \in \{-1, +1\}^E$ with active edge set $E_+(x) = \{e \in E : x_e = +1\}$ must satisfy three conditions simultaneously:

$$
\begin{aligned}
\text{(Cell incidence)} \quad & \sum_{e \in \partial(i,j)} \mathbf{1}_{\{x_e = +1\}} = c_{ij} && \forall (i,j) \in \mathcal{C}, \\
\text{(2-regularity)} \quad & \deg_{E_+(x)}(v) \in \{0, 2\} && \forall v \in V, \\
\text{(Single Jordan cycle)} \quad & G_+(x) = \big(V_+(x), E_+(x)\big) \text{ is nonempty and connected.}
\end{aligned}
$$

Local linear equations enforce cell incidence and vertex degree $0$ or $2$, which characterize *collections of vertex-disjoint cycles*; ruling out disconnected sub-loops requires global graph traversal via breadth-first search (BFS).{{< sidenote id="slitherlink-topology" n="1" >}}In [`R/validation.R`](https://github.com/marouanedaoudi/slitherlink-shiny/blob/a64660ef4eecb22d16721c3a4b8065c041c140ea/R/validation.R#L56), final validation verifies nonempty $E_+(x)$, checks $\deg_{E_+}(v) = 2$ on all $v \in V_+$, and runs BFS from the first active vertex to confirm $|V_{\mathrm{visited}}| = |V_+|$.{{< /sidenote >}}

## 2. Fixed-Point Propagation & Minimum-Slack Backtracking

For any cell $(i,j) \in \mathcal{C}$ with $d_{ij}$ drawn sides and $u_{ij}$ undecided sides, and any vertex $v \in V$ with $d_v$ drawn incident edges and $u_v$ undecided incident edges, four sound deduction rules are iterated to a fixed point before any branching decision:
1. **Cell saturation ($d_{ij} = c_{ij}$):** assign `-1` to all $u_{ij}$ remaining undecided sides of $(i,j)$.
2. **Cell tightness ($d_{ij} + u_{ij} = c_{ij}$):** assign `+1` to all $u_{ij}$ remaining undecided sides of $(i,j)$.
3. **Vertex degree cap ($d_v = 2$):** assign `-1` to all remaining undecided edges incident to $v$.
4. **Forced degree-1 continuation ($d_v = 1$ and $u_v = 1$):** assign `+1` to the unique free edge incident to $v$.

{{< algorithm title="Constraint Propagation & Minimum-Slack Backtracking (R/solver.R)" n="1" input="Clue matrix $c_{ij}$ and partial state $x \in \{-1, 0, +1\}^E$." output="First valid Jordan cycle $x^\star \in \{-1, +1\}^E$, or $\varnothing$." >}}
1. Repeat cell rules (1–2) and vertex rules (3–4) in row-major order until no edge changes or a contradiction arises ($d_{ij} > c_{ij}$, $d_{ij} + u_{ij} < c_{ij}$, $d_v > 2$, or a closed degree-2 component strictly smaller than $|E_+(x)|$).
2. If contradictory, prune branch and return $\varnothing$; if all clues hold and $G_+(x)$ is a single connected 2-regular cycle, return $x$.
3. Select an undecided edge $e^\star$ minimizing cell slack $s_{ij} = u_{ij} - (c_{ij} - d_{ij}) \ge 0$ (falling back to the first free horizontal/vertical edge).
4. Recursively search $x[e^\star \leftarrow +1]$; if $\varnothing$, backtrack and search $x[e^\star \leftarrow -1]$.
{{< /algorithm >}}

## 3. Interactive Solver Trace

Figure 1 executes an exact JavaScript port of `R/solver.R` on the package’s benchmark grids (`medium_4x4` includes non-trivial hypothesis branching and backtracking before closing the unique valid loop).

{{< explorable "slitherlink" >}}

## 4. Solution Uniqueness & Package Architecture

While `solve_grid()` terminates at the first valid cycle $x^\star$, well-posed puzzle generation requires **uniqueness** ($|\mathcal{X}_{\mathrm{valid}}| = 1$). The package’s generator invokes a bounded enumerator `count_solutions(grid, max = 2)` that continues backtracking past the first solution and aborts immediately upon encountering a second distinct cycle, certifying uniqueness without exhausting the full search tree. All grid S3 classes, solver modules, `pkgdown` documentation, and the Shiny web interface are maintained in [`slitherlink-shiny`](https://github.com/marouanedaoudi/slitherlink-shiny/tree/a64660ef4eecb22d16721c3a4b8065c041c140ea) (commit `a64660ef`).
