---
title: "Atoms of a Borel Probability Measure and CDF Discontinuities"
date: 2025-02-14
tags: ["CDF", "Measure Theory"]
math: true
summary: 'Exact jump identity $F(a) - F(a^-) = p(\{a\})$ via monotone continuity of Borel probability measures on $\mathcal{B}(\mathbb{R})$.'
description: "Characterization of continuity points of a cumulative distribution function via the point-mass jump identity F(a) - F(a-) = p({a})."
abstract: 'Using upward and downward monotone continuity of finite Borel measures on $(\mathbb{R}, \mathcal{B}(\mathbb{R}))$, we establish the exact jump identity $F(a) - F(a^-) = p(\{a\})$ for every $a \in \mathbb{R}$, characterizing atomless probability measures by global continuity of their cumulative distribution function.'
paperContext: "Université de Montpellier · Measure Theory & Borel Probability"
lastmod: "2026-12-31"
subject: "Measure theory"
figures: ["math-notes"]
mathFigure: "cdf"
---

{{< statement kind="proposition" id="statement" >}}
Let $p$ be a probability measure on $\mathcal{B}(\mathbb{R})$, let $F$ be the cumulative distribution function of $p$, and let $a \in \mathbb{R}$. Show that $F$ is continuous at $a$ if and only if $p(\{a\})=0$. Deduce that $F$ is continuous on $\mathbb{R}$ if $p$ assigns no mass to individual points.
{{< /statement >}}

## Illustration

{{< explorable "math-notes" >}}

## Proof

{{< proof-start >}}

 By theorem, the CDF $F$ is right-continuous. We examine its left limit.
Choose $a_n=a-1/(n+1)$, so that $a_n<a$ for every $n$ and $a_n\uparrow a$.
Then

$$ \bigcup_{n \in \mathbb{N}} ]-\infty,a_n]=]-\infty,a[ $$


{{< sidenote id="cdf-1" n="1" >}}
The union excludes $a$: every $a_n$ is strictly below $a$. This is exactly the difference between $F(a-)$ and $F(a)$.
{{< /sidenote >}}

Hence, by the upward continuity of measure,

$$ \lim\limits_{n \rightarrow +\infty} F(a_n)=\lim\limits_{n \rightarrow +\infty}p(]-\infty,a_n])=p(]-\infty,a[) $$


{{< sidenote id="cdf-2" n="2" >}}
Right continuity is proved separately: if $b_n\downarrow a$, the sets $(-\infty,b_n]$ decrease to $(-\infty,a]$. The total measure is finite.
{{< /sidenote >}}

The disjoint-union decomposition gives

$$
F(a)=p((-\infty,a])=p((-\infty,a))+p(\{a\}),
$$


so $F(a)-F(a-)=p(\{a\})$. Thus $F$ is left-continuous at $a$ if and only if $p(\{a\})=0$. Together with right continuity, this is equivalent to continuity at $a$. If $p$ has no atoms, $F$ is continuous on all of $\mathbb R$.

{{< proof-end >}}
