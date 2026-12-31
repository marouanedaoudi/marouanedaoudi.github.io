---
title: "Descente de gradient projetée et FISTA sur la boule L1"
latexTitle: 'Descente de gradient projetée et FISTA sur la boule $\ell_1$'
date: 2025-05-20
lastmod: "2026-12-31"
weight: 1
period: "2025–2026"
description: "Package Python/NumPy d’optimisation convexe du premier ordre implémentant PGD et FISTA pour les moindres carrés sous contrainte L1, avec projection euclidienne exacte en O(p log p) et validation face à scikit-learn."
summary: 'Solveurs du premier ordre (PGD et FISTA) pour le Lasso contraint avec projection euclidienne exacte en $\mathcal{O}(p\log p)$.'
cardLatexSummary: 'Solveurs du premier ordre pour $\min_{\|\beta\|_1 \le \tau} \frac{1}{2}\|X\beta - y\|_2^2$ associant projection euclidienne exacte en $\mathcal{O}(p \log p)$ sur la boule $\ell_1$ et accélération de Nesterov en $\mathcal{O}(1/k^2)$, validés à $3{,}2 \times 10^{-8}$ près face à `scikit-learn` ($p = 200 > n = 100$).'
authorsNote: 'Marouane Daoudi · Package Python/NumPy personnel (CI pytest, mypy, ruff)'
paperAuthors: "Marouane Daoudi"
paperContext: "Université de Montpellier · Optimisation convexe du premier ordre · 2025–2026"
abstract: |
  Nous étudions le problème du Lasso sous contrainte primale $\min_{\|\beta\|_1 \le \tau} \frac{1}{2}\|X\beta - y\|_2^2$ en grande dimension ($p > n$), régime dans lequel la hessienne $X^\top X$ est singulière et dépourvue de forte convexité globale. Plutôt que de pénaliser la norme $\ell_1$ par descente par coordonnées, nous garantissons l’admissibilité exacte de chaque itéré en couplant des pas de gradient du premier ordre avec la projection euclidienne exacte en $\mathcal{O}(p\log p)$ sur le polytope $\mathcal{B}_1(\tau)$ (Duchi et al., 2008). Nous implémentons et comparons la descente de gradient projetée ($\mathcal{O}(1/k)$) et l’algorithme accéléré FISTA ($\mathcal{O}(1/k^2)$, Beck & Teboulle, 2009) au sein d’un package Python/NumPy typé et testé (`L1BallPGD`), atteignant une concordance à $3{,}20\times 10^{-8}$ (PGD) et $3{,}12\times 10^{-7}$ (FISTA) face à `scikit-learn` pour $n=100, p=200$.
tags: ["Optimisation", "Python", "NumPy", "FISTA"]
math: true
code: "https://github.com/marouanedaoudi/L1BallPGD"
projectType: "Optimisation convexe du premier ordre"
figures: ["pgd"]
preview: "pgd"
---

## 1. Formulation du problème

Pour une matrice de design $X \in \mathbb{R}^{n \times p}$, un vecteur d’observations $y \in \mathbb{R}^n$ et un rayon $\tau \ge 0$, on considère le problème de moindres carrés sous contrainte $\ell_1$ :

$$
\min_{\beta \in \mathcal{B}_1(\tau)} f(\beta) := \frac{1}{2}\|X\beta - y\|_2^2,
\qquad
\mathcal{B}_1(\tau) = \left\{\beta \in \mathbb{R}^p : \|\beta\|_1 = \sum_{j=1}^p |\beta_j| \le \tau\right\}.
$$

La fonction objectif $f$ est convexe et $L$-lisse sur $\mathbb{R}^p$, de gradient $\nabla f(\beta) = X^\top(X\beta - y)$ et de constante de Lipschitz exacte $L = \|X\|_{\mathrm{op}}^2 = \lambda_{\max}(X^\top X)$. En grande dimension ($p > n$), $\operatorname{rang}(X^\top X) \le n < p$ : la courbure s’annule sur $\ker(X)$ ($\mu = 0$). La formulation contrainte sur le polytope croisé $\mathcal{B}_1(\tau)$ met directement en lumière l’origine géométrique de la parcimonie : les lignes de niveau quadratiques rencontrent génériquement $\mathcal{B}_1(\tau)$ sur ses sommets ou ses arêtes de faible dimension.

## 2. Dynamiques du premier ordre et projection exacte sur la boule ℓ₁

En notant $\iota_{\mathcal{B}_1(\tau)}$ l’indicatrice convexe de la boule $\ell_1$, son opérateur proximal $\operatorname{prox}_{\eta \iota_{\mathcal{B}_1(\tau)}}(v)$ coïncide avec la projection euclidienne orthogonale $P_\tau(v) = \arg\min_{\|w\|_1 \le \tau} \frac{1}{2}\|w - v\|_2^2$. Avec le pas constant $\eta = 1/L$ et l’initialisation $\beta_0 = z_0 = 0$, la descente de gradient projetée (PGD) itère

$$
\beta_{k+1} = P_\tau\!\big(\beta_k - \eta \nabla f(\beta_k)\big),
$$

tandis que l’algorithme accéléré FISTA (Beck & Teboulle, 2009) évalue le gradient en une suite extrapolée $(z_k)_{k\ge 0}$ à mémoire d’inertie de Nesterov :

$$
\begin{aligned}
\beta_{k+1} &= P_\tau\!\big(z_k - \eta \nabla f(z_k)\big), \\
\theta_{k+1} &= \frac{1 + \sqrt{1 + 4\theta_k^2}}{2}, \qquad \theta_0 = 1, \\
z_{k+1} &= \beta_{k+1} + \frac{\theta_k - 1}{\theta_{k+1}}(\beta_{k+1} - \beta_k).
\end{aligned}
$$

Tous les itérés $\beta_k$ demeurent exactement admissibles dans $\mathcal{B}_1(\tau)$, alors que les points extrapolés $z_k$ peuvent franchir temporairement la frontière et induire des oscillations non monotones tout en abaissant la complexité pire cas de $\mathcal{O}(1/k)$ à $\mathcal{O}(1/k^2)$.{{< sidenote id="pgd-rates" n="1" >}}Pour $f$ convexe et $L$-lisse, PGD vérifie $f(\beta_k) - f^\star \le \frac{L\|\beta_0 - \beta^\star\|_2^2}{2k}$, tandis que FISTA garantit $f(\beta_k) - f^\star \le \frac{2L\|\beta_0 - \beta^\star\|_2^2}{(k+1)^2}$ sans hypothèse de forte convexité restreinte.{{< /sidenote >}}

{{< statement kind="proposition" title="Caractérisation KKT de la projection euclidienne sur $\mathcal{B}_1(\tau)$" >}}
Soit $v \in \mathbb{R}^p$ tel que $\|v\|_1 > \tau > 0$, et soient $u_{(1)} \ge u_{(2)} \ge \dots \ge u_{(p)} \ge 0$ les modules $(|v_j|)_{j=1}^p$ triés par ordre décroissant. L’unique projection euclidienne $P_\tau(v)$ sur $\mathcal{B}_1(\tau)$ s’obtient par seuillage doux uniforme $P_\tau(v)_j = \operatorname{sign}(v_j)\max(|v_j| - \lambda^\star, 0)$, où le multiplicateur dual $\lambda^\star > 0$ vaut

$$
\rho = \max\left\{j \in \{1,\dots,p\} : u_{(j)} > \frac{1}{j}\left(\sum_{i=1}^j u_{(i)} - \tau\right)\right\},
\qquad
\lambda^\star = \frac{1}{\rho}\left(\sum_{i=1}^\rho u_{(i)} - \tau\right).
$$
{{< /statement >}}

Contrairement à une homothétie radiale $v \mapsto \tau v / \|v\|_1$ — qui ne crée jamais de zéro exact —, le seuil commun $\lambda^\star$ annule exactement toutes les coordonnées vérifiant $|v_j| \le \lambda^\star$. Ainsi, la projection de $v = (3, 1)$ sur $\mathcal{B}_1(1)$ donne $\lambda^\star = 2$ et le sommet parcimonieux $P_1(v) = (1, 0)$ plutôt que $(3/4, 1/4)$.

{{< algorithm n="1" title="Projection euclidienne exacte en $\mathcal{O}(p\log p)$ sur $\mathcal{B}_1(\tau)$ (Duchi et al., 2008)" input="Vecteur $v \in \mathbb{R}^p$ et rayon $\tau \ge 0$." output="Projection $w = P_\tau(v) \in \mathcal{B}_1(\tau)$." >}}
1. Si $\tau = 0$, renvoyer $0 \in \mathbb{R}^p$ ; si $\|v\|_1 \le \tau$, renvoyer $v$.
2. Calculer $u_j = |v_j|$, trier $u_{(1)} \ge \dots \ge u_{(p)}$ et former les sommes cumulées $S_j = \sum_{i=1}^j u_{(i)}$.
3. Déterminer le cardinal actif $\rho = \max\{1 \le j \le p : u_{(j)} > (S_j - \tau)/j\}$ puis $\lambda^\star = (S_\rho - \tau)/\rho$.
4. Renvoyer $w_j = \operatorname{sign}(v_j)\max(|v_j| - \lambda^\star, 0)$ pour $j = 1,\dots,p$.
{{< /algorithm >}}

Chaque itération dense combine un calcul de gradient en $\mathcal{O}(np)$ et un tri en $\mathcal{O}(p \log p)$, soit une complexité de $\mathcal{O}(np + p \log p)$ par pas.

## 3. Laboratoire numérique interactif

La Figure 1 associe une instance quadratique 2D exacte — où l’optimum analytique $\beta^\star(\tau)$ bascule sur le sommet parcimonieux $(0, \tau)$ dès que $\tau \le 7/9$ — aux trajectoires de convergence en dimension $p = 200$ issues de `scripts/benchmark.py`.

{{< explorable "pgd" >}}

## 4. Validation en grande dimension et portée statistique

Afin de confronter les solveurs primaux à la descente par coordonnées sous forme lagrangienne, `scripts/benchmark.py` génère une matrice gaussienne standardisée $X \in \mathbb{R}^{100 \times 200}$ ($n = 100, p = 200$, graine $42$) avec $s = 10$ coefficients actifs réels et un bruit $\varepsilon \sim \mathcal{N}(0, 0.5^2 I_n)$. L’ajustement de `Lasso(alpha=0.05, fit_intercept=False, tol=1e-10)` dans `scikit-learn` fournit la solution de référence $\hat{\beta}_{\mathrm{sk}}$, dont la norme $\ell_1$ fixe le rayon primal $\tau = \|\hat{\beta}_{\mathrm{sk}}\|_1 \approx 12.730656$.{{< sidenote id="pgd-lagrange" n="2" >}}`scikit-learn` minimisant $\frac{1}{2n}\|X\beta - y\|_2^2 + \alpha\|\beta\|_1$, le paramètre $\alpha = 0.05$ pour $n = 100$ correspond à la pénalité $n\alpha = 5$ devant notre perte non divisée par $n$. Par dualité convexe, fixer $\tau = \|\hat{\beta}_{\mathrm{sk}}\|_1$ cible exactement le même minimiseur.{{< /sidenote >}}

Sous le critère d’arrêt relatif $\|\beta_{k+1} - \beta_k\|_2 / (\|\beta_k\|_2 + 10^{-10}) < 10^{-10}$ :

| Solveur | Coût par itération | Itérations | $\|\hat{\beta} - \hat{\beta}_{\mathrm{sk}}\|_2$ | Objectif final $f(\hat{\beta})$ | Support actif ($\|\hat{\beta}\|_0$ à $10^{-8}$) |
|---|---|---:|---:|---:|---:|
| **PGD** | $\mathcal{O}(np + p\log p)$ | $1\,250$ | $3.20 \times 10^{-8}$ | $13.21495763$ | $54 / 200$ |
| **FISTA** | $\mathcal{O}(np + p\log p)$ | $1\,137$ | $3.12 \times 10^{-7}$ | $13.21495763$ | $54 / 200$ |
| **`scikit-learn` CD** | Mise à jour coordonnée | Référence | $0$ | $13.21495763$ | $54 / 200$ |

Cette expérience illustre deux distinctions essentielles :
1. **Optimalité numérique vs identification du support réel :** Les trois méthodes convergent vers le même minimiseur contraint de support actif $54$ ($9$ vrais positifs sur $10$, accompagnés de $45$ variables de bruit). La concordance à $10^{-8}$ valide l’optimisation convexe primale à $\tau$ fixé, tandis que la récupération exacte du support ($\hat{S} = S^\star$) exigerait une contrainte plus stricte et des hypothèses d’irreprésentabilité sur la matrice de Gram $X^\top X / n$.
2. **Qualité logicielle et reproductibilité :** Le dépôt (`L1BallPGD`, commit `3001c05`) est structuré comme un package Python typé et vérifié par intégration continue (`pytest`, `mypy`, `ruff`) testant les cas limites du simplexe, l’admissibilité stricte $\|\beta_k\|_1 \le \tau + 10^{-12}$ et la décroissance monotone de PGD.

## Références

- **Marouane Daoudi** (2025–2026), [Dépôt `L1BallPGD` et script de benchmark](https://github.com/marouanedaoudi/L1BallPGD/blob/3001c0510716078ee3d1117bbef456f54ec5b2fc/scripts/benchmark.py#L27), commit `3001c05`.
- **John Duchi, Shai Shalev-Shwartz, Yoram Singer et Tushar Chandra** (2008), [*Efficient Projections onto the $\ell_1$-Ball for Learning in High Dimensions*](https://doi.org/10.1145/1390156.1390191), ICML, pp. 272–279.
- **Amir Beck et Marc Teboulle** (2009), [*A Fast Iterative Shrinkage-Thresholding Algorithm for Linear Inverse Problems*](https://doi.org/10.1137/080716542), SIAM Journal on Imaging Sciences, 2(1), pp. 183–202.
