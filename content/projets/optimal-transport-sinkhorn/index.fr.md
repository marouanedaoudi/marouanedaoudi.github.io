---
title: "Transport optimal discret et algorithme de Sinkhorn"
short: "Une expérience sur deux nuages de points"
summary: "J’ai résolu le problème de Kantorovich pour deux nuages de dix points. En faisant varier la régularisation dans Sinkhorn, on voit la masse d’un point se répartir entre plusieurs destinations."
description: "J’ai résolu le problème de Kantorovich pour deux nuages de dix points. En faisant varier la régularisation dans Sinkhorn, on voit la masse d’un point se répartir entre plusieurs destinations."
abstract: "Il y a cent façons de relier un point du premier nuage à un point du second. Le plan optimal que j’obtiens en utilise dix. Je garde les mêmes points pour voir ce que change la régularisation entropique."
date: "2026-12-02"
lastmod: "2026-12-31"
weight: 2
period: "2026 (en cours)"
paperAuthors: "Marouane Daoudi"
paperContext: "Université de Montpellier · Transport optimal numérique · 2026 (en cours)"
tags: ["Transport optimal", "Programmation linéaire", "Sinkhorn", "NumPy"]
projectType: "Transport optimal"
code: "https://github.com/marouanedaoudi/sinkhorn-from-scratch"
math: true
figures: ["ot"]
preview: "ot"
---

## 1. Quand la masse doit se partager

{{< plate "monge" >}}
En [1781](https://math.univ-lyon1.fr/~gentil/web-these.pdf#page=105), Gaspard Monge pose une question de terrassement. On connaît le relief du terrain et celui qu’on veut obtenir. Où déposer chaque pelletée pour minimiser le travail total ?

Imaginons maintenant toute la terre concentrée en un point, avec deux trous de même volume à remplir. Une application $T$ ne peut donner qu’une destination à ce point. Un plan de transport peut lui attribuer deux destinations, chacune avec la moitié de la masse.

Dans la matrice de Kantorovich, cette différence tient sur une ligne. Pour passer de $\delta_0$ à $(\delta_{-1}+\delta_1)/2$, la seule ligne possible est $(1/2,1/2)$.
{{< /plate >}}

La figure de la [page d’accueil](/fr/) associe les quantiles de même rang. Si $U$ est uniforme sur $(0,1)$, les points $Q_0(U)$ et $Q_1(U)$ suivent les lois voulues. Sur la droite, ce couplage minimise la distance quadratique moyenne. Dans le plan, on perd cet ordre. J’ai donc commencé par un problème assez petit pour examiner chaque coefficient de la solution.

Écrivons $\mu=\sum_i a_i\delta_{x_i}$ et $\nu=\sum_j b_j\delta_{y_j}$, avec des poids strictement positifs de somme un de chaque côté. Le coefficient $\pi_{ij}$ est la masse envoyée de $x_i$ vers $y_j$. Avec $C_{ij}=\|x_i-y_j\|_2^2$, le problème s’écrit

{{< equations >}}
$$W_2^2(\mu,\nu)=\min_{\pi\in\Pi(a,b)} \sum_{i,j} C_{ij}\pi_{ij},$$
$$\Pi(a,b)=\{\pi\ge 0\mid \pi\mathbf1=a,\ \pi^\top\mathbf1=b\}.$$
{{< /equations >}}

Je déroule la matrice ligne par ligne. Le premier bloc ci-dessous additionne des entrées consécutives, le second des entrées espacées de $m$ positions.

$$
\begin{pmatrix}
 I_n\otimes\mathbf1_m^\top \\
 \mathbf1_n^\top\otimes I_m
\end{pmatrix}
\operatorname{vec}_{\rm row}(\pi)
=\begin{pmatrix}a\\ b\end{pmatrix}.
$$

Dans le [premier carnet](https://github.com/marouanedaoudi/sinkhorn-from-scratch/blob/dea349f403ace00dbdfa438d09f614832234db1e/notebooks/01_exact_ot.ipynb), j’ai tiré dix points dans chacune des lois $\mathcal N(0,I_2)$ et $\mathcal N((3,3)^\top,I_2)$ avec la graine 0. HiGHS et POT donnent tous deux $W_2^2\approx21{,}386766$. On compte 100 variables et 20 équations. Une équation est redondante puisque les deux blocs imposent la même masse totale.

## 2. Pourquoi dix coefficients non nuls ?

Tous les poids valent $1/10$, donc $10\pi$ est bistochastique. D’après le théorème de Birkhoff–von Neumann, cette matrice est une combinaison convexe de matrices de permutation. Le coût étant linéaire, il est lui aussi une moyenne pondérée. Une permutation au moins atteint donc le minimum. En cas d’égalité, des plans plus denses peuvent aussi être optimaux.

## 3. Ajouter de l’entropie

Dans la figure, j’ai rangé les colonnes pour que les dix trajets du plan exact tombent sur la diagonale. À l’autre extrême, si chaque départ choisissait sa destination indépendamment de sa position, les cent cases vaudraient toutes $1/100$. C’est ce second plan, $ab^\top$, qui sert de référence dans le logarithme ci-dessous.

Pour laisser chaque point répartir sa masse entre plusieurs destinations, j’ajoute une pénalité avec $\varepsilon>0$.

$$
\min_{\pi\in\Pi(a,b)}\left\{
 \langle C,\pi\rangle+
 \varepsilon\sum_{i,j}\pi_{ij}\log\frac{\pi_{ij}}{a_i b_j}
 \right\}.
$$

Les termes en $\log a_i$ et $\log b_j$ sont constants sur l’ensemble admissible. En les absorbant dans les potentiels duaux, on obtient $\pi_{ij}=\exp((f_i+g_j-C_{ij})/\varepsilon)$. Sinkhorn corrige alternativement les lignes et les colonnes. En notant $\operatorname{LSE}(v)=\log\sum_j e^{v_j}$, un tour s’écrit

{{< equations >}}
$$f_i \gets \varepsilon\left[\log a_i-\operatorname{LSE}_j\left(\frac{g_j-C_{ij}}{\varepsilon}\right)\right],$$
$$g_j \gets \varepsilon\left[\log b_j-\operatorname{LSE}_i\left(\frac{f_i-C_{ij}}{\varepsilon}\right)\right].$$
{{< /equations >}}

Je retranche le plus grand argument avant l’exponentielle et le rajoute après le logarithme. Cela évite de calculer directement les très petites entrées de $\exp(-C/\varepsilon)$.

## 4. Lire le résidu

Dans la vue [Matrice](#ot-matrix), diminuez $\varepsilon$ et observez la diagonale se dessiner. Le navigateur s’arrête après 120 tours. La dernière mise à jour ajuste les colonnes. Il faut donc regarder le [résidu des lignes](#ot-sinkhorn-contraction) avant de comparer les coûts. Un itéré non admissible peut coûter moins cher que l’optimum exact.

Dans la vue *Transport*, je fais suivre à chaque particule le segment $(1-t)x_i+ty_j$. Avec le plan exact, ces trajectoires décrivent une géodésique de Wasserstein. Le plan de Sinkhorn peut répartir la masse de $x_i$ entre plusieurs destinations. Le coût quadratique de ce plan ne donne alors plus nécessairement $W_2^2$.

{{< explorable "ot" >}}

Au commit `dea349f`, le dépôt contient le programme linéaire. J’ai ajouté la comparaison avec Sinkhorn sur cette page. Les carnets sur la régularisation, les potentiels duaux, la divergence de Sinkhorn et les flots de gradient bruités sont prévus.

## Références

- **Marouane Daoudi** (2026), [`sinkhorn-from-scratch` — `notebooks/01_exact_ot.ipynb`](https://github.com/marouanedaoudi/sinkhorn-from-scratch/blob/dea349f403ace00dbdfa438d09f614832234db1e/notebooks/01_exact_ot.ipynb), commit `dea349f`.
- **Marco Cuturi** (2013), *Sinkhorn Distances: Lightspeed Computation of Optimal Transport*, Advances in Neural Information Processing Systems (NeurIPS), 26.
- **Gabriel Peyré et Marco Cuturi** (2019), [*Computational Optimal Transport*](https://arxiv.org/abs/1803.00567), Foundations and Trends in Machine Learning, 11(5–6), pp. 355–607.
- **Jean Feydy, Thibault Séjourné, François-Xavier Vialard, Shun-ichi Amari, Alain Trouvé et Gabriel Peyré** (2019), *Interpolating between Optimal Transport and MMD using Sinkhorn Divergences*, AISTATS, PMLR 89, pp. 2681–2690.
