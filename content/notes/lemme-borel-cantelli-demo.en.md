---
title: "The two Borel–Cantelli lemmas"
summary: "Where the second lemma uses independence."
description: "Where the second lemma uses independence."
abstract: "How likely are we to see another event after index $N$? For the second lemma it is easier to compute the probability that none occur."
date: 2025-02-14
tags: ["Borel-Cantelli", "Independence", "Measure Continuity"]
math: true
paperContext: "Université de Montpellier · Probability & Zero-One Limit Laws"
lastmod: "2026-12-31"
subject: "Zero-one laws"
figures: ["math-notes"]
mathFigure: "borel"
---

{{< statement kind="theorem" id="statement" >}}
Let $A_n$ be events and $A$ the event that infinitely many of them occur. If $\sum_n P(A_n)<\infty$, then $P(A)=0$. If the sum diverges and the events are mutually independent, then $P(A)=1$.
{{< /statement >}}

## The tail events

For each $N$, let $B_N$ mean that at least one event occurs from index $N$ onward. Requiring this for every $N$ gives exactly $A$.

$$
B_N=\bigcup_{k\ge N} A_k,\qquad
 B_N\downarrow A=\limsup_n A_n.
$$

By continuity from above, $P(A)=\lim_N P(B_N)$. The figure stops the union at a finite $M$. Increase $N$ and compare the two choices of $P(A_k)$.

{{< explorable "math-notes" >}}

## A convergent sum

Countable subadditivity gives a bound that works for any dependence structure.

$$
0\le P(B_N)\le\sum_{k\ge N}P(A_k)
 \xrightarrow[N\to\infty]{}0.
$$

The last expression is the tail of a convergent series.

## A divergent sum

Fix $N$. Independence turns the probability of no occurrence into a product. Using $1-u\le e^{-u}$, we get

$$
\begin{aligned}
 P\!\left(\bigcap_{k=N}^M A_k^c\right)
 &= \prod_{k=N}^M(1-P(A_k))\\
 &\le \exp\!\left(-\sum_{k=N}^M P(A_k)\right).
\end{aligned}
$$

As $M\to\infty$ the bound tends to zero, hence $P(B_N^c)=0$. Every $B_N$ has probability one, so their countable intersection has probability one too.

{{< sidenote id="borel-2" n="1" >}}Take $A_n=B$ for every $n$ with $P(B)=1/2$. The sum diverges but $P(\limsup A_n)=1/2$.{{< /sidenote >}}

{{< proof-end >}}
