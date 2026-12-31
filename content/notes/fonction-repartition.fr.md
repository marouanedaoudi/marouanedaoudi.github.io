---
title: "Atomes et sauts de la fonction de répartition"
summary: "Lire la masse d’un point sur le graphe."
description: "Lire la masse d’un point sur le graphe."
abstract: "Le saut en $a$ vient de la différence entre $X<a$ et $X\\le a$."
date: 2025-02-14
tags: ["Fonction de répartition", "Théorie de la mesure"]
math: true
paperContext: "Université de Montpellier · Théorie de la mesure & probabilités"
lastmod: "2026-12-31"
subject: "Théorie de la mesure"
figures: ["math-notes"]
mathFigure: "cdf"
---

{{< statement kind="proposition" id="statement" >}}
Soit $F(x)=\mathbb P(X\le x)$. Pour tout réel $a$, le saut de $F$ en $a$ vaut $\mathbb P(X=a)$.
{{< /statement >}}

## Une loi avec un seul atome

On tire zéro avec probabilité $w$. Sinon, on tire un point uniformément sur $[-2,2]$. Pour $w=0{,}36$, on lit $0{,}32$ sur le cercle vide et $0{,}68$ sur le point plein. La hauteur du saut est exactement $w$.

{{< explorable "math-notes" >}}

## La limite à gauche

Prenons $a_n=a-1/n$ pour $n\ge1$. Si $X<a$, on finit par avoir $X\le a_n$. Si $X=a$, cela n’arrive jamais. Ainsi

$$
\{X\le a_n\}\uparrow\{X<a\}.
$$

Par continuité croissante de la probabilité, $F(a^-)=\mathbb P(X<a)$. Il suffit de soustraire pour obtenir

$$
F(a)-F(a^-)=\mathbb P(X=a).
$$

À droite, les événements $\{X\le a+1/n\}$ décroissent vers $\{X\le a\}$. La borne $a$ reste incluse, donc $F$ est toujours continue à droite. Elle est continue en $a$ exactement quand $\mathbb P(X=a)=0$, et partout si la loi de $X$ n’a pas d’atomes.

{{< proof-end >}}
