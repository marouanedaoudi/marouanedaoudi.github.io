---
title: "Solving Slitherlink in R"
summary: "I wrote a Slitherlink solver in R. The Shiny interface shows every deduction, including the choices the solver has to undo."
description: "I wrote a Slitherlink solver in R. The Shiny interface shows every deduction, including the choices the solver has to undo."
abstract: "A grid can satisfy every clue and still contain two separate loops. That case is why the solver checks connectivity as well as the local rules."
date: 2026-03-31
lastmod: "2026-12-31"
weight: 5
tier: "archive"
period: "2026"
paperAuthors: "Marouane Daoudi"
paperContext: "Université de Montpellier · Discrete Algorithms & R Package Engineering · 2026"
tags: ["R", "Shiny", "Constraint Satisfaction", "Backtracking"]
math: true
figures: ["slitherlink"]
code: "https://github.com/marouanedaoudi/slitherlink-shiny"
docs: "https://marouanedaoudi.github.io/slitherlink-shiny/"
projectType: "Algorithms in R"
preview: "slitherlink"
---

## 1. Forced moves

Take a cell marked 3. Two sides are drawn and a third is crossed out. We can draw the remaining side without knowing where the loop goes next.

More generally, if a cell has clue $c$, with $d$ sides drawn and $u$ still undecided, we need

$$d\le c\le d+u.$$

When $d=c$, cross out the remaining sides. When $d+u=c$, draw them all. At a vertex, the final degree must be zero or two. Each move can force others on neighbouring cells, so the solver repeats these rules until the grid stops changing.

{{< explorable "slitherlink" >}}

## 2. Choosing an edge

On `medium_4x4`, the local rules eventually leave several options open. I give priority to cells with the least slack $u-(c-d)$. The solver first tries drawing an edge. If that branch fails, it goes back and crosses the edge out.

## 3. Exactly one loop

{{< plate "euler" >}}
Count the bridges touching island A in the drawing of Königsberg. There are five. Each of the other three regions has three. [In 1736 Euler](https://algs4.cs.princeton.edu/lectures/keynote/41UndirectedGraphs.pdf#page=68) studied whether a walker could cross each bridge exactly once.

Every arrival needs a matching departure, except possibly at the start and end of the walk. At most two regions can have odd degree. Here all four do.
{{< /plate >}}

In Slitherlink we get to choose the edges. Requiring degree zero or two at every vertex makes the drawn edges a collection of disjoint cycles. Two separate squares pass that test. In [the validator](https://github.com/marouanedaoudi/slitherlink-shiny/blob/a64660ef4eecb22d16721c3a4b8065c041c140ea/R/validation.R#L56), I start at one drawn edge and use breadth-first search to check that I can reach every other one. An empty grid fails immediately.

`solve_grid()` stops at the first solution. To test uniqueness I use `count_solutions(grid, max = 2)`. A second solution settles the question immediately. Proving that the first is unique requires exhausting the search.
