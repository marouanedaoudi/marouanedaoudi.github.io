---
title: "Les deux lemmes de Borel–Cantelli"
summary: "Le rôle de l’indépendance dans le second lemme."
description: "Le rôle de l’indépendance dans le second lemme."
abstract: "Quelle est la probabilité de revoir un événement après le rang $N$ ? Pour le second lemme, il est plus simple de calculer la probabilité de ne plus en voir aucun."
date: 2025-02-14
tags: ["Borel-Cantelli", "Indépendance", "Continuité de la mesure"]
math: true
paperContext: "Université de Montpellier · Probabilités & lois du tout ou rien"
lastmod: "2026-12-31"
subject: "Lois 0–1"
figures: ["math-notes"]
mathFigure: "borel"
---

{{< statement kind="theorem" id="statement" >}}
Soit $A$ l’événement « une infinité des $A_n$ se réalisent ». Si $\sum_n P(A_n)<\infty$, alors $P(A)=0$. Si la série diverge et que les événements sont mutuellement indépendants, alors $P(A)=1$.
{{< /statement >}}

## Les événements de queue

Notons $B_N$ l’événement « au moins un des $A_k$ se réalise à partir du rang $N$ ». Si cela vaut pour chaque $N$, les réalisations sont en nombre infini, et réciproquement.

$$
B_N=\bigcup_{k\ge N} A_k,\qquad
 B_N\downarrow A=\limsup_n A_n.
$$

Par continuité décroissante, $P(A)=\lim_N P(B_N)$. La figure arrête l’union à un rang fini $M$. Augmentez $N$ et comparez les deux choix de $P(A_k)$.

{{< explorable "math-notes" >}}

## Quand la série converge

La sous-additivité dénombrable suffit, quelle que soit la dépendance entre les événements.

$$
0\le P(B_N)\le\sum_{k\ge N}P(A_k)
 \xrightarrow[N\to\infty]{}0.
$$

Le dernier terme est le reste d’une série convergente.

## Quand la série diverge

Fixons $N$. L’indépendance transforme la probabilité qu’aucun événement ne se réalise en un produit. Avec $1-u\le e^{-u}$, on obtient

$$
\begin{aligned}
 P\!\left(\bigcap_{k=N}^M A_k^c\right)
 &= \prod_{k=N}^M(1-P(A_k))\\
 &\le \exp\!\left(-\sum_{k=N}^M P(A_k)\right).
\end{aligned}
$$

Lorsque $M\to\infty$, le majorant tend vers zéro. Ainsi $P(B_N^c)=0$. Chaque $B_N$ est de probabilité un, donc leur intersection dénombrable aussi.

{{< sidenote id="borel-2" n="1" >}}Prenez $A_n=B$ pour tout $n$ avec $P(B)=1/2$. La série diverge mais $P(\limsup A_n)=1/2$.{{< /sidenote >}}

{{< proof-end >}}
