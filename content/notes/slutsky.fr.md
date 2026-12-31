---
title: "Théorème de Slutsky pour les sommes"
summary: "Deux variables parfaitement corrélées."
description: "Deux variables parfaitement corrélées."
abstract: "Dans la preuve, on peut contrôler la somme sans connaître la loi jointe des deux termes. Le point utile est de séparer les petites perturbations des grandes."
date: 2025-02-14
tags: ["Slutsky", "Convergence étroite"]
math: true
paperContext: "Université de Montpellier · Probabilités & convergence étroite"
lastmod: "2026-12-31"
subject: "Convergence étroite"
figures: ["math-notes"]
mathFigure: "slutsky"
---

{{< statement kind="theorem" id="statement" >}}
Si $X_n\xrightarrow{\mathcal L} X$ et $Y_n\xrightarrow{\mathbb P}0$, alors $X_n+Y_n\xrightarrow{\mathcal L} X$. Les deux suites peuvent être dépendantes.
{{< /statement >}}

## Une seule source d’aléa

Utilisons deux fois la même variable gaussienne standard $Z$. Pour $X_n=Z$ et $Y_n=Z/n$, la corrélation vaut un pour tout $n$. Sur l’événement $|Y_n|\le\varepsilon$, la somme se situe entre $X_n-\varepsilon$ et $X_n+\varepsilon$. La probabilité restante élargit la bande sur la figure.

{{< explorable "math-notes" >}}

## Preuve par les fonctions tests

Soit $\phi\in C_c(\mathbb R)$ une fonction continue à support compact. Ces fonctions tests suffisent pour établir la convergence en loi vers une probabilité. Puisque $\mathbb E\phi(X_n)\to\mathbb E\phi(X)$, il reste à contrôler

$$
D_n=\mathbb E[\phi(X_n+Y_n)-\phi(X_n)].
$$

Fixons $\delta>0$. Par continuité uniforme, il existe $\eta>0$ tel qu’un déplacement d’au plus $\eta$ modifie $\phi$ d’au plus $\delta$. Si $|Y_n|>\eta$, on se contente de la borne $2\|\phi\|_\infty$. Ainsi

$$
|D_n|\le\delta+2\|\phi\|_\infty P(|Y_n|>\eta).
$$

À $\eta$ fixé, la convergence en probabilité fait tendre le second terme vers zéro. On a donc $\limsup_n|D_n|\le\delta$ pour tout $\delta>0$, ce qui conclut la preuve.

{{< proof-end >}}
