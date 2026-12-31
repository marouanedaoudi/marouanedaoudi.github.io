---
title: "Transport optimal discret : programme linéaire de Kantorovich & couplage entropique"
date: "2026-12-02"
lastmod: "2026-12-31"
weight: 2
period: "2026 (en cours)"
description: "Transport optimal discret exact formulé comme programme linéaire avec contraintes marginales de Kronecker et vérifié face à POT, accompagné d’un laboratoire interactif Sinkhorn en domaine logarithmique."
summary: "Programmation linéaire exacte du problème de Kantorovich en NumPy/SciPy vérifiée face à POT, et comparaison avec la régularisation entropique de Sinkhorn."
tags: ["Transport optimal", "Programmation linéaire", "Sinkhorn", "NumPy"]
projectType: "Cahiers de recherche personnels (en cours)"
code: "https://github.com/marouanedaoudi/sinkhorn-from-scratch"
methods: "Programme linéaire primal de Kantorovich, matrice marginale de Kronecker, polytope de Birkhoff, régularisation entropique & Sinkhorn en log-domaine."
contribution: "Projet individuel : formulation mathématique, vérification vectorisée des coûts, construction du programme linéaire et validation face à POT."
outcome: "Étape 1 achevée : accord exact à précision machine avec POT (W₂² = 21,386765751526347) et couplage de permutation à 10 arêtes (graine 0)."
limitation: "Série en cours : l’étape 1 (PL exact) est publiée dans le dépôt ; les étapes 2 à 5 (Sinkhorn, potentiels duaux, divergence S_λ débiaisée, flot bruité) constituent la feuille de route."
math: true
figures: ["ot"]
preview: "ot"
---

Ce dépôt personnel en cours de développement prépare mon prochain stage de recherche de fin de master consacré au **transport optimal, à la géométrie de l’information et à leurs applications en intelligence artificielle** (mars–août 2027). L’objectif est d’implémenter chaque brique du transport optimal numérique en NumPy/SciPy sans boîte noire, en vérifiant systématiquement chaque résultat face à la bibliothèque de référence [POT (Python Optimal Transport)](https://pythonot.github.io/).

## 1. Problème de Kantorovich et programmation linéaire

Soient deux mesures de probabilité discrètes portées par des nuages de points dans $\mathbb{R}^d$,

$$
\mu = \sum_{i=1}^n a_i\,\delta_{x_i},
\qquad
\nu = \sum_{j=1}^m b_j\,\delta_{y_j},
\qquad
a \in \Delta_n,\quad b \in \Delta_m,
$$

munies du coût quadratique $C_{ij} = \|x_i - y_j\|_2^2$. La relaxation de Kantorovich minimise le coût moyen de transport sur le polytope des couplages de marginales $a$ et $b$ :

$$
W_2^2(\mu, \nu) = \min_{\pi \in \Pi(a, b)} \langle C, \pi \rangle_F = \min_{\pi \in \Pi(a, b)} \sum_{i=1}^n \sum_{j=1}^m C_{ij}\,\pi_{ij},
$$

où

$$
\Pi(a, b) = \left\{\pi \in \mathbb{R}_+^{n \times m} : \pi\,\mathbf{1}_m = a,\ \pi^\top \mathbf{1}_n = b\right\}.
$$

En vectorisant $\pi$ ligne par ligne en $\operatorname{vec}(\pi) \in \mathbb{R}^{nm}$, le problème se réécrit comme un programme linéaire standard $\min_{z \ge 0} c^\top z$ sous $A_{\mathrm{eq}} z = b_{\mathrm{eq}}$, dont la matrice des contraintes marginales s’exprime par produits de Kronecker :{{< sidenote id="ot-rank" n="1" >}}La somme totale $\sum_{i,j}\pi_{ij}$ étant obtenue à la fois comme somme des $n$ équations de lignes et des $m$ équations de colonnes, $\operatorname{rank}(A_{\mathrm{eq}}) = n + m - 1$. Tout point extrémal de $\Pi(a,b)$ possède donc au plus $n + m - 1$ coefficients strictement positifs — et pour des poids uniformes $n = m$, le théorème de Birkhoff–von Neumann garantit l’existence d’une matrice de permutation optimale pondérée par $1/n$ (exactement $n$ arêtes actives).{{< /sidenote >}}

$$
A_{\mathrm{eq}} =
\begin{pmatrix}
I_n \otimes \mathbf{1}_m^\top \\
\mathbf{1}_n^\top \otimes I_m
\end{pmatrix} \in \mathbb{R}^{(n+m)\times nm},
\qquad
b_{\mathrm{eq}} = \begin{pmatrix} a \\ b \end{pmatrix}.
$$

Dans [`01_exact_ot.ipynb`](https://github.com/marouanedaoudi/sinkhorn-from-scratch/blob/dea349f403ace00dbdfa438d09f614832234db1e/notebooks/01_exact_ot.ipynb), deux nuages uniformes de $10$ points dans $\mathbb{R}^2$ sont tirés avec `np.random.default_rng(0)` ($x_i \sim \mathcal{N}(0, I_2)$, $y_j \sim \mathcal{N}(3\mathbf{1}, I_2)$, $a_i = b_j = 1/10$). La matrice de coût construite par double boucle est vérifiée face à la forme vectorisée par broadcasting avant résolution du système $20 \times 100$ via `scipy.optimize.linprog` (solveur HiGHS) :

$$
\begin{aligned}
W_2^2(\mu, \nu)_{\mathrm{linprog}} &= 21{,}386765751526347,\\
W_2^2(\mu, \nu)_{\mathrm{POT}} &= 21{,}386765751526347.
\end{aligned}
$$

## 2. Régularisation entropique et itérations de Sinkhorn en domaine logarithmique

La résolution exacte par programmation linéaire passe difficilement à grande échelle et produit un sommet non différentiable vis-à-vis des positions des points. L’ajout d’une pénalité entropique de paramètre $\varepsilon > 0$ (Cuturi, 2013 ; Peyré & Cuturi, 2019),

$$
\min_{\pi \in \Pi(a,b)} \langle C, \pi \rangle + \varepsilon \sum_{i,j} \pi_{ij}\!\left(\log \frac{\pi_{ij}}{a_i b_j} - 1\right),
$$

rend l’objectif strictement convexe et caractérise l’unique couplage optimal $\pi_\varepsilon$ à l’aide de deux potentiels duaux $(f_\varepsilon, g_\varepsilon) \in \mathbb{R}^n \times \mathbb{R}^m$ :{{< sidenote id="ot-underflow" n="2" >}}Le rescaling matriciel naïf $u \leftarrow a \oslash (K v)$ sur le noyau de Gibbs $K_{ij} = e^{-C_{ij}/\varepsilon}$ provoque un soupassement numérique (underflow flottant 64 bits) dès que $C_{ij}/\varepsilon \gtrsim 710$. La factorisation Log-Sum-Exp stabilise les itérés à petit $\varepsilon$, bien que le facteur de contraction dans la métrique projective de Hilbert se dégrade lorsque $\varepsilon \downarrow 0$.{{< /sidenote >}}

$$
(\pi_\varepsilon)_{ij} = \exp\!\left(\frac{f_{\varepsilon,i} + g_{\varepsilon,j} - C_{ij}}{\varepsilon}\right).
$$

{{< algorithm n="1" title="Algorithme de Sinkhorn–Knopp en domaine logarithmique" input="Matrice de coût $C \in \mathbb{R}^{n\times m}$, marginales $a \in \Delta_n, b \in \Delta_m$, régularisation $\varepsilon > 0$." output="Potentiels duaux $(f, g)$ et couplage $\pi_\varepsilon = \exp((f \oplus g - C)/\varepsilon)$." >}}
1. Initialiser $f^{(0)} = 0 \in \mathbb{R}^n$ et $g^{(0)} = 0 \in \mathbb{R}^m$.
2. Mettre à jour les potentiels de lignes : $f_i^{(k+1)} = \varepsilon \log a_i - \varepsilon\,\operatorname{LSE}_{j=1}^m\!\big((g_j^{(k)} - C_{ij})/\varepsilon\big)$.
3. Mettre à jour les potentiels de colonnes : $g_j^{(k+1)} = \varepsilon \log b_j - \varepsilon\,\operatorname{LSE}_{i=1}^n\!\big((f_i^{(k+1)} - C_{ij})/\varepsilon\big)$.
4. Itérer jusqu’à convergence du résidu marginal $\|\pi_\varepsilon^{(k)}\mathbf{1}_m - a\|_1$, avec $\operatorname{LSE}(u) = u_{\max} + \log \sum_r e^{u_r - u_{\max}}$.
{{< /algorithm >}}

## 3. Laboratoire interactif : sommet de Kantorovich vs Sinkhorn(ε)

La figure ci-dessous charge l’instance exacte (graine 0) et le plan optimal $P^\star$ de `01_exact_ot.ipynb`, puis exécute l’algorithme 1 en direct dans le navigateur afin d’observer quantitativement la transition entre le couplage de permutation à 10 arêtes ($\varepsilon \to 0^+$) et la diffusion entropique ($\varepsilon$ grand).

{{< explorable "ot" >}}

## 4. État d’avancement du dépôt et feuille de route

Par rigueur scientifique, il convient de distinguer ce qui est d’ores et déjà publié sur le dépôt Git de la suite de la feuille de route et du comparateur interactif intégré à cette page :

| Étape | Cahier prévu dans `sinkhorn-from-scratch` | Contenu mathématique | État du dépôt (`dea349f`) |
|---|---|---|---|
| **1** | `01_exact_ot.ipynb` | PL exact de Kantorovich, matrice de Kronecker, plan $W_2^2$, validation face à POT | **Terminé** |
| **2** | `02_sinkhorn.ipynb` | Transport entropique, Sinkhorn en domaine log, effet de $\varepsilon$ sur le plan | Planifié (aperçu interactif ci-dessus) |
| **3** | `03_dual_potentials.ipynb` | Potentiels duaux $(f_\varepsilon, g_\varepsilon)$ et régularité selon $\varepsilon$ | Planifié |
| **4** | `04_sinkhorn_divergence.ipynb` | Divergence de Sinkhorn débiaisée $S_\varepsilon(\mu,\nu)$ interpolant entre $W_2^2$ et $\mathrm{MMD}^2$ | Planifié |
| **5** | `05_noisy_gradient_flow.ipynb` | Flot de gradient particulaire guidé par $\nabla g_\varepsilon$ sous clipping et bruit gaussien | Planifié |

## Références

- Commit du dépôt [`dea349f`](https://github.com/marouanedaoudi/sinkhorn-from-scratch/commit/dea349f403ace00dbdfa438d09f614832234db1e), [`notebooks/01_exact_ot.ipynb`](https://github.com/marouanedaoudi/sinkhorn-from-scratch/blob/dea349f403ace00dbdfa438d09f614832234db1e/notebooks/01_exact_ot.ipynb).
- Gabriel Peyré et Marco Cuturi (2019), [*Computational Optimal Transport*](https://arxiv.org/abs/1803.00567), Foundations and Trends in Machine Learning, 11(5–6), p. 355–607.
- Jean Feydy, Thibault Séjourné, François-Xavier Vialard, Shun-ichi Amari, Alain Trouvé et Gabriel Peyré (2019), *Interpolating between Optimal Transport and MMD using Sinkhorn Divergences*, AISTATS.
