---
title: "Atoms and jumps of a distribution function"
summary: "Reading a point mass from the graph."
description: "Reading a point mass from the graph."
abstract: "The distinction between $X<a$ and $X\\le a$ accounts for the entire jump."
date: 2025-02-14
tags: ["CDF", "Measure Theory"]
math: true
paperContext: "Université de Montpellier · Measure Theory & Borel Probability"
lastmod: "2026-12-31"
subject: "Measure theory"
figures: ["math-notes"]
mathFigure: "cdf"
---

{{< statement kind="proposition" id="statement" >}}
Let $F(x)=\mathbb P(X\le x)$. At any real number $a$, the jump of $F$ equals $\mathbb P(X=a)$.
{{< /statement >}}

## A distribution with one atom

With probability $w$ we take zero. Otherwise we draw a point uniformly from $[-2,2]$. At $w=0.36$, the open circle sits at $0.32$ and the filled dot at $0.68$. The difference is exactly $w$.

{{< explorable "math-notes" >}}

## The left limit

Take $a_n=a-1/n$ for $n\ge1$. If $X<a$, eventually $X\le a_n$. If $X=a$, this never happens. Thus

$$
\{X\le a_n\}\uparrow\{X<a\}.
$$

By continuity from below, $F(a^-)=\mathbb P(X<a)$. Subtracting gives

$$
F(a)-F(a^-)=\mathbb P(X=a).
$$

From the right, the events $\{X\le a+1/n\}$ decrease to $\{X\le a\}$. The endpoint stays in the set, so $F$ is always right-continuous. It is continuous at $a$ precisely when $\mathbb P(X=a)=0$, and everywhere if the law of $X$ has no atoms.

{{< proof-end >}}
