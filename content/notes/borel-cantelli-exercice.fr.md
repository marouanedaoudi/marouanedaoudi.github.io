---
title: "Séries aléatoires et modifications finies"
summary: "Le dernier terme modifié dépend du tirage."
description: "Le dernier terme modifié dépend du tirage."
abstract: "Le premier lemme de Borel–Cantelli permet de ramener cette question de séries aléatoires à une propriété des sommes partielles."
date: 2025-02-14
lastmod: "2026-12-31"
tags: ["Borel-Cantelli", "Convergence presque sûre"]
math: true
paperContext: "Université de Montpellier · Convergence presque sûre & séries aléatoires"
subject: "Convergence presque sûre"
figures: ["math-notes"]
mathFigure: "series"
---

{{< statement kind="proposition" id="statement" >}}
Soient $(X_n)$ des variables aléatoires réelles et $(a_n)$ des réels. Si $\sum_n a_n$ converge et si $\sum_n \mathbb P(X_n\ne a_n)<\infty$, alors $\sum_n X_n$ converge presque sûrement.
{{< /statement >}}

## Deux termes de la série harmonique alternée

J’ajoute $0{,}6$ au deuxième terme et je retranche $0{,}2$ à un terme ultérieur. Déplacer la seconde correction change le dessin entre les deux indices. Après la correction, l’écart entre les sommes partielles reste égal à $0{,}4$.

{{< explorable "math-notes" >}}

## À partir de quel rang ?

Posons $A_n=\{X_n\ne a_n\}$. D’après le [premier lemme de Borel–Cantelli](/fr/notes/lemme-borel-cantelli-demo/), $\mathbb P(\limsup_n A_n)=0$. Pour presque tout $\omega$, il existe donc un rang $N=N(\omega)$ à partir duquel $X_n(\omega)=a_n$.

Fixons une telle réalisation. Pour tout $m\ge N$,

$$
\sum_{n=1}^{m} X_n(\omega)-\sum_{n=1}^{m} a_n
=\sum_{n<N}\bigl(X_n(\omega)-a_n\bigr).
$$

Le membre de droite ne dépend plus de $m$. Les sommes partielles de la série aléatoire convergent donc vers la somme de la série initiale décalée de cette constante. Le rang $N$ et le décalage peuvent tous deux varier avec $\omega$.

{{< proof-end >}}
