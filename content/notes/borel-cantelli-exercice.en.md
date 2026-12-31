---
title: "Random series with finitely many changes"
summary: "The last change can depend on the outcome."
description: "The last change can depend on the outcome."
abstract: "The first Borel–Cantelli lemma reduces convergence of this random series to a fact about partial sums."
date: 2025-02-14
lastmod: "2026-12-31"
tags: ["Borel-Cantelli", "Almost-Sure Convergence"]
math: true
paperContext: "Université de Montpellier · Almost-Sure Convergence & Random Series"
subject: "Almost-sure convergence"
figures: ["math-notes"]
mathFigure: "series"
---

{{< statement kind="proposition" id="statement" >}}
Let $(X_n)$ be real random variables and $(a_n)$ real numbers. If $\sum_n a_n$ converges and $\sum_n \mathbb P(X_n\ne a_n)<\infty$, then $\sum_n X_n$ converges almost surely.
{{< /statement >}}

## Two terms of the alternating harmonic series

I add $0.6$ to the second term and subtract $0.2$ from a later term. Moving the second correction changes the graph between the two indices. From that point on, the partial sums differ by exactly $0.4$.

{{< explorable "math-notes" >}}

## When do the changes stop?

Set $A_n=\{X_n\ne a_n\}$. By the [first Borel–Cantelli lemma](/notes/lemme-borel-cantelli-demo/), $\mathbb P(\limsup_n A_n)=0$. For almost every $\omega$, there is an index $N=N(\omega)$ such that $X_n(\omega)=a_n$ for every $n\ge N$.

Fix one such outcome. For all $m\ge N$,

$$
\sum_{n=1}^{m} X_n(\omega)-\sum_{n=1}^{m} a_n
=\sum_{n<N}\bigl(X_n(\omega)-a_n\bigr).
$$

The right side is constant in $m$. The random partial sums therefore converge to the sum of the original series plus this constant. Both $N$ and the shift can depend on $\omega$.

{{< proof-end >}}
