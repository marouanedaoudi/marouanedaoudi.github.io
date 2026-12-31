---
title: "Convergence presque sûre de séries aléatoires par couplage de Borel–Cantelli"
date: 2025-02-14
lastmod: "2026-12-31"
tags: ["Borel-Cantelli", "Convergence presque sûre"]
math: true
summary: 'Couplage trajectoriel de $\sum_n X_n$ avec une série déterministe convergente $\sum_n a_n$ dès que $\sum_n \mathbb{P}(X_n \neq a_n) < \infty$.'
description: "Convergence presque sûre d’une série aléatoire dont les probabilités d’écart terme à terme à une série déterministe convergente sont sommables."
abstract: 'Dès qu’une série réelle $\sum_{n\ge 0} a_n$ converge et que $\sum_{n\ge 0} \mathbb{P}(X_n \neq a_n) < +\infty$, le premier lemme de Borel–Cantelli assure la coïncidence trajectorielle $X_n(\omega) = a_n$ à partir d’un rang aléatoire $N(\omega)$ fini presque sûrement, entraînant la convergence p.s. de $\sum_{n\ge 0} X_n$ sans hypothèse de moment ni d’indépendance.'
paperContext: "Université de Montpellier · Convergence presque sûre & séries aléatoires"
subject: "Convergence presque sûre"
figures: ["math-notes"]
mathFigure: "series"
---

{{< statement kind="proposition" id="statement" >}}
Soit $(X_n)_{n \in \mathbb{N}}$ une suite de variables aléatoires réelles sur un espace probabilisé $(\Omega, \mathcal{A}, P)$. On suppose qu'il existe une suite de réels $(a_n)_{n \in \mathbb{N}}$ telle que les séries

$$\sum_{n \in \mathbb{N}}a_n \quad \text{et} \quad \sum_{n \in \mathbb{N}}P(X_n \neq a_n)$$

soient convergentes. Démontrer que la série $\sum_{n \in \mathbb{N}}X_n$ est p.s. convergente.
{{< /statement >}}

## Illustration

{{< explorable "math-notes" >}}

{{< proof-start >}}

## Solution

La convergence de $\sum P(X_n \neq a_n)$ oriente naturellement vers le lemme de Borel-Cantelli.
Comme $\sum_{n \in \mathbb{N}}P(X_n \neq a_n)<+\infty$, alors $P(\limsup_{n \rightarrow +\infty}\{X_n \neq a_n\})=0$.

Cela signifie que l'ensemble des $\omega \in \Omega$ tel que $X_n(\omega) \neq a_n$ pour une infinité de $n$ est de mesure nulle. Par conséquent, pour presque tout $\omega \in \Omega$, il existe un rang $N(\omega) \in \mathbb{N}$ tel que pour tout $n \geq N(\omega)$, on a $X_n=a_n$.

{{< sidenote id="series-1" n="1" >}}
Le rang $N$ dépend de la trajectoire $\omega$. Borel–Cantelli affirme une égalité éventuelle presque sûre, pas l’existence d’un rang déterministe commun à toutes les trajectoires.
{{< /sidenote >}}

Donc, pour presque tout $\omega$, en décomposant la série au rang $N(\omega)$ :

$$\sum_{n \in \mathbb{N}}X_n(\omega)=\sum_{n < N(\omega)}X_n(\omega)+\sum_{n \geq N(\omega)}a_n$$


{{< sidenote id="series-2" n="2" >}}
On peut modifier un nombre fini de termes sans changer la convergence d’une série. Cela ne préserve pas sa somme, comme l’illustre le décalage de la figure.
{{< /sidenote >}}

Le premier terme est une somme finie de réels, donc fini. Le second converge car $\sum_{n \in \mathbb{N}}a_n$ est convergente par hypothèse, donc son reste $\sum_{n \geq N}a_n$ tend vers $0$ et est en particulier bien défini. La série $\sum_{n \in \mathbb{N}}X_n$ est donc p.s. convergente.

{{< proof-end >}}

Voir aussi la [démonstration des deux lemmes de Borel–Cantelli](/fr/notes/lemme-borel-cantelli-demo/).
