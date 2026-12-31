---
title: "Gradient projeté et FISTA sur la boule L1"
latexTitle: "Gradient projeté et FISTA sur la boule $\\ell_1$"
short: "L1BallPGD, en Python"
summary: "J’ai comparé le gradient projeté et FISTA à la descente par coordonnées de scikit-learn. Sur mes données simulées, les trois méthodes gardent 45 variables de bruit."
description: "J’ai comparé le gradient projeté et FISTA à la descente par coordonnées de scikit-learn. Sur mes données simulées, les trois méthodes gardent 45 variables de bruit."
abstract: "Dans mon exemple à deux variables, un coefficient s’annule dès que le rayon passe sous $7/9$. On peut lire ce seuil sur le dessin et le retrouver en minimisant un polynôme du second degré."
date: 2025-05-20
lastmod: "2026-12-31"
weight: 1
period: "2025–2026"
paperAuthors: "Marouane Daoudi"
paperContext: "Université de Montpellier · Optimisation convexe du premier ordre · 2025–2026"
tags: ["Optimisation", "Python", "NumPy", "FISTA"]
math: true
code: "https://github.com/marouanedaoudi/L1BallPGD"
projectType: "Optimisation convexe"
figures: ["pgd"]
preview: "pgd"
---

## 1. Une projection à la main

Prenons $v=(3,1)$ et imposons $\|w\|_1\le 1$. En divisant $v$ par sa norme $\ell_1$, on obtient $(3/4,1/4)$, à une distance au carré de $45/8$. Le sommet $(1,0)$ est plus proche, à une distance au carré de $5$. Comment le trouver en dimension $p$ ?

Pour $\tau>0$, on minimise $\tfrac12\|w-v\|_2^2$ sur la boule $B_1(\tau)$. Si $v$ est admissible, on le garde. Sinon la contrainte est saturée. Pour un multiplicateur $\lambda\ge 0$, le lagrangien se sépare coordonnée par coordonnée. Il suffit de minimiser une quadratique augmentée de $\lambda|w_j|$, ce qui donne

{{< equations >}}
$$P_\tau(v)_j = \operatorname{sign}(v_j)(|v_j|-\lambda)_+,$$
$$\sum_{j=1}^p (|v_j|-\lambda)_+ = \tau.$$
{{< /equations >}}

La somme décroît strictement jusqu’à $\max_j |v_j|$. La racine est donc unique. Ici $\lambda=2$ annule la seconde coordonnée. En triant les points de rupture, on trouve le seuil en $O(p\log p)$ opérations.

{{< algorithm n="1" title="Projection euclidienne exacte en $\mathcal{O}(p\log p)$ sur $B_1(\tau)$ (Duchi et al., 2008)" input="Vecteur $v \in \mathbb{R}^p$ et rayon $\tau \ge 0$." output="Projection $w = P_\tau(v) \in B_1(\tau)$." >}}
1. Si $\tau = 0$, renvoyer $0 \in \mathbb{R}^p$ ; si $\|v\|_1 \le \tau$, renvoyer $v$.
2. Calculer $u_j = |v_j|$, trier $u_{(1)} \ge \dots \ge u_{(p)}$ et former les sommes cumulées $S_j = \sum_{i=1}^j u_{(i)}$.
3. Déterminer le cardinal actif $\rho = \max\{1 \le j \le p : u_{(j)} > (S_j - \tau)/j\}$ puis $\lambda^\star = (S_\rho - \tau)/\rho$.
4. Renvoyer $w_j = \operatorname{sign}(v_j)\max(|v_j| - \lambda^\star, 0)$ pour $j = 1,\dots,p$.
{{< /algorithm >}}

## 2. Le pas de FISTA

J’utilise cette projection pour ajuster un modèle de moindres carrés avec une contrainte sur les coefficients.

$$
\min_{\|\beta\|_1\le\tau} f(\beta),
\qquad f(\beta)=\tfrac12\|X\beta-y\|_2^2.
$$

Posons $L=\|X\|_{\mathrm{op}}^2>0$ et $z_0=\beta_0=0$. Les deux méthodes effectuent le même pas

$$
\beta_{k+1}=P_\tau\!\left(z_k-\tfrac1L X^\top(Xz_k-y)\right).
$$

PGD prend $z_{k+1}=\beta_{k+1}$. FISTA extrapole à partir des deux derniers itérés, avec $\theta_0=1$.

{{< equations >}}
$$\theta_{k+1}=\tfrac12\left(1+\sqrt{1+4\theta_k^2}\right),$$
$$z_{k+1}=\beta_{k+1} +\frac{\theta_k-1}{\theta_{k+1}}(\beta_{k+1}-\beta_k).$$
{{< /equations >}}

Chaque $\beta_k$ appartient à la boule fermée, souvent à son bord. Le point extrapolé $z_k$ peut en sortir. FISTA améliore la borne sur l’écart à l’optimum de $O(1/k)$ à $O(1/k^2)$, même lorsque $p>n$ et que $X^\top X$ est singulière. La perte peut pourtant augmenter d’une itération à l’autre.

## 3. Le seuil de 7/9

Dans la figure, ramenez le rayon à $0{,}70$. Le minimum est sur l’axe vertical. Augmentez ensuite le rayon jusqu’à $0{,}80$. Le premier coefficient vient de quitter zéro et vaut $0{,}02$. On peut calculer l’instant précis où il apparaît.

Ici $X=\operatorname{diag}(1,3)$ et $y=(2,3)$. Changer un coefficient négatif en son opposé réduit la perte sans changer la norme. Tant que $\tau<3$, le minimum libre $(2,1)$ est hors du losange. Il suffit donc de parcourir l’arête du premier quadrant en posant $\beta=(b,\tau-b)$, avec $0\le b\le\tau$.

$$
\begin{aligned}
g(b)&=\tfrac12(b-2)^2+\tfrac92(\tau-b-1)^2,\\
g'(b)&=10b+7-9\tau.
\end{aligned}
$$

Au sommet, $g'(0)=7-9\tau$. Si ce nombre est positif ou nul, avancer sur l’arête ne peut qu’augmenter la perte. Dès qu’il devient négatif, le minimum glisse sur l’arête jusqu’à $b=(9\tau-7)/10$. Voilà pourquoi le coefficient reste exactement nul sur tout l’intervalle $[0,7/9]$.

C’est cette possibilité d’obtenir des zéros exacts qui donne au [Lasso de Tibshirani (1996)](https://doi.org/10.1111/j.2517-6161.1996.tb02080.x) son rôle en sélection de variables. Dans la vue [Convergence](#pgd-convergence), je passe à 200 variables pour voir lesquelles sont éliminées à rayon fixé.

{{< explorable "pgd" >}}

## 4. Les variables retenues

J’ai simulé une matrice gaussienne standardisée avec $n=100$, $p=200$, dix coefficients non nuls et un bruit gaussien d’écart type $0{,}5$ (graine 42). J’ai d’abord ajusté le Lasso de scikit-learn avec $\alpha=0{,}05$, sans constante. Sa solution fixe le rayon $\tau=\|\hat\beta_{\rm sk}\|_1\approx12{,}730656$. Ce choix rend les formulations comparables. Le critère pénalisé est $f/n+\alpha\|\beta\|_1$, donc le multiplicateur associé à $f$ vaut $n\alpha=5$.

| Méthode | Pas | $f(\hat\beta)$ | $\|\hat\beta-\hat\beta_{\rm sk}\|_2$ |
|---|---:|---:|---:|
| PGD | 1 250 | 7.223605 | $3.20\times10^{-8}$ |
| FISTA | 1 137 | 7.223605 | $3.12\times10^{-7}$ |

J’ai arrêté les itérations quand la variation relative des coefficients est passée sous $10^{-10}$. Au seuil de $10^{-8}$, les deux méthodes gardent 54 variables, dont seulement neuf des dix variables du signal. L’accord numérique renseigne sur l’optimisation. Le choix du rayon pour sélectionner les variables reste ouvert.

## Références

- **Marouane Daoudi** (2025–2026), [Dépôt `L1BallPGD` et script de benchmark](https://github.com/marouanedaoudi/L1BallPGD/blob/3001c0510716078ee3d1117bbef456f54ec5b2fc/scripts/benchmark.py#L27), commit `3001c05`.
- **John Duchi, Shai Shalev-Shwartz, Yoram Singer et Tushar Chandra** (2008), [*Efficient Projections onto the $\ell_1$-Ball for Learning in High Dimensions*](https://doi.org/10.1145/1390156.1390191), ICML, pp. 272–279.
- **Amir Beck et Marc Teboulle** (2009), [*A Fast Iterative Shrinkage-Thresholding Algorithm for Linear Inverse Problems*](https://doi.org/10.1137/080716542), SIAM Journal on Imaging Sciences, 2(1), pp. 183–202.
