---
title: "Slutsky’s theorem for sums"
summary: "Two perfectly correlated variables."
description: "Two perfectly correlated variables."
abstract: "We can control the sum without knowing the joint distribution. The proof splits the expectation according to the size of the perturbation."
date: 2025-02-14
tags: ["Slutsky", "Weak Convergence"]
math: true
paperContext: "Université de Montpellier · Probability & Weak Convergence"
lastmod: "2026-12-31"
subject: "Weak convergence"
figures: ["math-notes"]
mathFigure: "slutsky"
---

{{< statement kind="theorem" id="statement" >}}
If $X_n\xrightarrow{\mathcal L} X$ and $Y_n\xrightarrow{\mathbb P}0$, then $X_n+Y_n\xrightarrow{\mathcal L} X$. The two sequences need not be independent.
{{< /statement >}}

## One source of randomness

Use the same standard normal variable $Z$ twice. Taking $X_n=Z$ and $Y_n=Z/n$ makes their correlation equal to one for every $n$. On the event $|Y_n|\le\varepsilon$ the sum lies between $X_n-\varepsilon$ and $X_n+\varepsilon$. The remaining probability determines the extra width of the band.

{{< explorable "math-notes" >}}

## A proof using test functions

Take $\phi\in C_c(\mathbb R)$, a continuous function with compact support. These test functions determine weak convergence to a probability measure. Since $\mathbb E\phi(X_n)\to\mathbb E\phi(X)$, it remains to bound

$$
D_n=\mathbb E[\phi(X_n+Y_n)-\phi(X_n)].
$$

Fix $\delta>0$. Uniform continuity gives $\eta>0$ such that a change of at most $\eta$ in the argument changes $\phi$ by at most $\delta$. When $|Y_n|>\eta$ we use the bound $2\|\phi\|_\infty$. Thus

$$
|D_n|\le\delta+2\|\phi\|_\infty P(|Y_n|>\eta).
$$

For this fixed $\eta$, convergence in probability makes the second term vanish. Hence $\limsup_n|D_n|\le\delta$ for every $\delta>0$, as required.

{{< proof-end >}}
