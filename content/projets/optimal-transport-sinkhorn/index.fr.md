---
title: 'Transport optimal numérique : programme linéaire de Kantorovich et Sinkhorn entropique'
date: "2026-12-02"
lastmod: "2026-12-31"
weight: 2
period: "2026 (en cours)"
description: "Transport optimal discret de Kantorovich résolu par programmation linéaire via contraintes marginales de Kronecker et validé à la précision machine face à POT, accompagné d’une étude de Sinkhorn en domaine logarithmique."
summary: 'Programmation linéaire exacte de Kantorovich validée face à POT et régularisation entropique de Sinkhorn.'
cardLatexSummary: 'Résolution exacte du programme linéaire de Kantorovich $\min_{\pi \in \Pi(a,b)} \langle C, \pi \rangle$ par contraintes de Kronecker vérifiée à la précision machine ($W_2^2 = 21{,}386766$) face à POT, couplée à l’algorithme de Sinkhorn en domaine logarithmique $\pi_\varepsilon$ et à l’interpolation de McCann.'
authorsNote: 'Marouane Daoudi · Cahiers de recherche personnels (étape 1 publiée ; étapes 2–5 en cours)'
paperAuthors: "Marouane Daoudi"
paperContext: "Université de Montpellier · Transport optimal numérique · 2026 (en cours)"
abstract: |
  Cette série de cahiers de recherche (`sinkhorn-from-scratch`) reconstruit les algorithmes du transport optimal numérique en NumPy et SciPy en préparation de mon stage de recherche à Taïwan sur le transport optimal et la géométrie de l’information pour l’intelligence artificielle (mars–août 2027). Nous formulons la relaxation discrète de Kantorovich sur le polytope $\Pi(a,b)$ comme un programme linéaire explicite structuré par produits de Kronecker, vérifiant une concordance exacte à $15$ chiffres significatifs ($W_2^2(\mu,\nu) = 21.386765751526347$) et la parcimonie de Birkhoff–von Neumann face à la bibliothèque `POT`. Ce solveur exact est associé à un laboratoire interactif de Sinkhorn–Knopp en domaine logarithmique analysant le lissage entropique $\varepsilon > 0$, les potentiels duaux de Gibbs et la vitesse de contraction marginale.
tags: ["Transport optimal", "Programmation linéaire", "Sinkhorn", "NumPy"]
projectType: "Transport optimal numérique"
code: "https://github.com/marouanedaoudi/sinkhorn-from-scratch"
math: true
figures: ["ot"]
preview: "ot"
---

## 1. Relaxation discrète de Kantorovich et structure de Kronecker

Soient $\mu = \sum_{i=1}^n a_i \delta_{x_i}$ et $\nu = \sum_{j=1}^m b_j \delta_{y_j}$ deux mesures de probabilité discrètes sur $\mathbb{R}^d$, de poids $(a, b) \in \Delta_n \times \Delta_m$, munies du coût quadratique euclidien $C_{ij} = \|x_i - y_j\|_2^2$. La relaxation de Kantorovich recherche un plan de couplage optimal dans le polytope de transport $\Pi(a,b)$ :

$$
W_2^2(\mu, \nu) = \min_{\pi \in \Pi(a, b)} \langle C, \pi \rangle_F = \min_{\pi \in \Pi(a, b)} \sum_{i=1}^n \sum_{j=1}^m C_{ij}\,\pi_{ij},
\qquad
\Pi(a, b) = \left\{\pi \in \mathbb{R}_+^{n \times m} : \pi\,\mathbf{1}_m = a,\ \pi^\top \mathbf{1}_n = b\right\}.
$$

En vectorisant $\pi$ ligne par ligne en $z = \operatorname{vec}(\pi) \in \mathbb{R}_+^{nm}$, le problème se réécrit sous la forme linéaire standard $\min_{z \ge 0} \operatorname{vec}(C)^\top z$ sous la contrainte $A_{\mathrm{eq}} z = b_{\mathrm{eq}}$, où l’opérateur d’incidence marginale s’exprime par produits de Kronecker :{{< sidenote id="ot-rank" n="1" >}}La somme des $n$ équations de lignes coïncidant avec la somme des $m$ équations de colonnes ($(\mathbf{1}_n^\top \otimes \mathbf{1}_m^\top)z = 1$), on a $\operatorname{rang}(A_{\mathrm{eq}}) = n + m - 1$ : tout sommet du polytope $\Pi(a,b)$ possède au plus $n + m - 1$ entrées strictement positives.{{< /sidenote >}}

$$
A_{\mathrm{eq}} =
\begin{pmatrix}
I_n \otimes \mathbf{1}_m^\top \\
\mathbf{1}_n^\top \otimes I_m
\end{pmatrix} \in \mathbb{R}^{(n+m)\times nm},
\qquad
b_{\mathrm{eq}} = \begin{pmatrix} a \\ b \end{pmatrix}.
$$

Dans [`notebooks/01_exact_ot.ipynb`](https://github.com/marouanedaoudi/sinkhorn-from-scratch/blob/dea349f403ace00dbdfa438d09f614832234db1e/notebooks/01_exact_ot.ipynb), deux nuages uniformes de $n = m = 10$ points dans $\mathbb{R}^2$ sont tirés avec `seed = 0` ($x_i \sim \mathcal{N}(0, I_2)$, $y_j \sim \mathcal{N}(3\mathbf{1}, I_2)$, $a_i = b_j = 1/10$). Après double vérification du calcul tensoriel de $C$, la résolution du système $20 \times 100$ par HiGHS (`scipy.optimize.linprog`) reproduit la valeur de référence `ot.emd2` de [POT](https://pythonot.github.io/) à la précision IEEE-754 :

$$
W_2^2(\mu, \nu)_{\mathrm{HiGHS}} = 21.386765751526347 = W_2^2(\mu, \nu)_{\mathrm{POT}}.
$$

## 2. Régularisation entropique et projections de Bregman en domaine logarithmique

Le simplexe réseau exact présentant un coût sur-quadratique ($\mathcal{O}(n^3 \log n)$) et un support non différentiable vis-à-vis des positions $(x_i, y_j)$, le transport optimal entropique (Cuturi, 2013 ; Peyré & Cuturi, 2019) pénalise l’objectif par la divergence de Kullback–Leibler par rapport à la mesure produit $a \otimes b$ :

$$
W_{2,\varepsilon}^2(\mu, \nu) := \min_{\pi \in \Pi(a,b)} \langle C, \pi \rangle_F + \varepsilon\,\mathrm{KL}(\pi \,\|\, a \otimes b),
\qquad
\mathrm{KL}(\pi \,\|\, a \otimes b) = \sum_{i,j} \pi_{ij}\!\left(\log\frac{\pi_{ij}}{a_i b_j} - 1\right) + 1.
$$

{{< statement kind="proposition" title="Sommets de Birkhoff–von Neumann et dualité entropique de Gibbs" >}}
1. **Limite non régularisée ($\varepsilon = 0$, $n = m$, $a = b = \mathbf{1}_n/n$) :** Par le théorème de Birkhoff–von Neumann, $\Pi(\mathbf{1}_n/n, \mathbf{1}_n/n) = \frac{1}{n}\operatorname{conv}(\mathcal{S}_n)$, de sorte qu’il existe un couplage optimal $P^\star = \frac{1}{n} P_{\sigma^\star}$ porté par exactement $n$ arêtes de permutation.
2. **Régime entropique ($\varepsilon > 0$) :** Le problème est $\varepsilon$-fortement convexe en entropie relative sur $\Pi(a,b)$ et admet un unique minimiseur strictement positif $\pi_\varepsilon \in \mathbb{R}_{++}^{n\times m}$ paramétré par les potentiels duaux $(f_\varepsilon, g_\varepsilon) \in \mathbb{R}^n \times \mathbb{R}^m$ :

$$
(\pi_\varepsilon)_{ij} = \exp\!\left(\frac{f_{\varepsilon,i} + g_{\varepsilon,j} - C_{ij}}{\varepsilon}\right),
$$

avec convergence $\pi_\varepsilon \to P^\star$ lorsque $\varepsilon \downarrow 0$ dès que le sommet optimal $P^\star$ est unique.
{{< /statement >}}

La mise à l’échelle matricielle directe $u \leftarrow a \oslash (K v)$ sur le noyau de Gibbs $K_{ij} = e^{-C_{ij}/\varepsilon}$ provoquant un soupassement numérique dès que $\max_{i,j} C_{ij}/\varepsilon \gtrsim 710$, l’itération s’effectue directement sur les potentiels duaux via l’opérateur Log-Sum-Exp stabilisé ($\operatorname{LSE}$) :{{< sidenote id="ot-hilbert" n="2" >}}Si la stabilisation logarithmique élimine le soupassement flottant, le facteur de contraction linéaire de Sinkhorn dans la métrique projective de Hilbert, borné par $\tanh(\Delta(C)/(4\varepsilon))$, tend néanmoins vers $1$ lorsque $\varepsilon \downarrow 0$.{{< /sidenote >}}

{{< algorithm n="1" title="Itérations de Sinkhorn–Knopp stabilisées en domaine logarithmique" input="Matrice de coût $C \in \mathbb{R}^{n\times m}$, marginales $(a, b) \in \Delta_n \times \Delta_m$, régularisation $\varepsilon > 0$." output="Potentiels duaux $(f, g)$ et couplage $\pi_\varepsilon = \exp((f \oplus g - C)/\varepsilon)$." >}}
1. Initialiser $f^{(0)} = 0 \in \mathbb{R}^n$ et $g^{(0)} = 0 \in \mathbb{R}^m$.
2. Projection sur la marginale ligne : $f_i^{(k+1)} = \varepsilon \log a_i - \varepsilon \operatorname{LSE}_{j=1}^m\!\big((g_j^{(k)} - C_{ij})/\varepsilon\big)$ pour $i = 1,\dots,n$.
3. Projection sur la marginale colonne : $g_j^{(k+1)} = \varepsilon \log b_j - \varepsilon \operatorname{LSE}_{i=1}^n\!\big((f_i^{(k+1)} - C_{ij})/\varepsilon\big)$ pour $j = 1,\dots,m$.
4. Répéter les étapes 2–3 jusqu’à $\|\pi_\varepsilon^{(k)}\mathbf{1}_m - a\|_1 < \text{tol}$, avec $\operatorname{LSE}(u) = u_{\max} + \log \sum_r e^{u_r - u_{\max}}$.
{{< /algorithm >}}

## 3. Laboratoire interactif : couplage spatial, diagonale de Birkhoff et contraction

La Figure 1 charge les nuages exacts (`seed = 0`) ainsi que le sommet optimal $P^\star$ de `01_exact_ot.ipynb` et exécute l’Algorithme 1 en direct. En ordonnant les colonnes de la matrice $\pi_\varepsilon$ selon la permutation optimale $\sigma^\star$ dans le panneau (b), la concentration progressive sur la diagonale principale lorsque $\varepsilon \downarrow 0$ apparaît immédiatement, tandis que l’animation de $t \in [0,1]$ déploie les particules géodésiques de McCann $(1-t)x_i + t y_j$.

{{< explorable "ot" >}}

## 4. État d’avancement du dépôt et feuille de route

Le dépôt `sinkhorn-from-scratch` est organisé en cinq cahiers progressifs préparant mon stage de recherche de mars–août 2027. À la révision actuelle (`dea349f`), l’étape 1 est implémentée et validée dans le dépôt, tandis que les étapes 2 à 5 constituent la feuille de route en cours (avec l’étape 2 prévisualisée interactivement ci-dessus) :

| Étape | Cahier prévu dans `sinkhorn-from-scratch` | Contenu mathématique | État au commit `dea349f` |
|---|---|---|---|
| **1** | `01_exact_ot.ipynb` | PL de Kantorovich, matrice marginale de Kronecker $A_{\mathrm{eq}}$, couplage $P^\star$, validation POT | **Terminé** |
| **2** | `02_sinkhorn.ipynb` | Régularisation entropique $\varepsilon > 0$, Sinkhorn en domaine log, entropie et parcimonie | Planifié (laboratoire interactif ci-dessus) |
| **3** | `03_dual_potentials.ipynb` | Potentiels duaux $(f_\varepsilon, g_\varepsilon)$ et régularité de la $c$-transformée douce selon $\varepsilon$ | Planifié |
| **4** | `04_sinkhorn_divergence.ipynb` | Divergence de Sinkhorn débiaisée $S_\varepsilon(\mu,\nu)$ interpolant entre $W_2^2$ ($\varepsilon\to 0$) et $\mathrm{MMD}^2$ ($\varepsilon\to\infty$) | Planifié |
| **5** | `05_noisy_gradient_flow.ipynb` | Flot de gradient particulaire guidé par $\nabla g_\varepsilon$ sous bruit gaussien et écrêtage | Planifié |

## Références

- **Marouane Daoudi** (2026), [`sinkhorn-from-scratch` — `notebooks/01_exact_ot.ipynb`](https://github.com/marouanedaoudi/sinkhorn-from-scratch/blob/dea349f403ace00dbdfa438d09f614832234db1e/notebooks/01_exact_ot.ipynb), commit `dea349f`.
- **Marco Cuturi** (2013), *Sinkhorn Distances: Lightspeed Computation of Optimal Transport*, Advances in Neural Information Processing Systems (NeurIPS), 26.
- **Gabriel Peyré et Marco Cuturi** (2019), [*Computational Optimal Transport*](https://arxiv.org/abs/1803.00567), Foundations and Trends in Machine Learning, 11(5–6), pp. 355–607.
- **Jean Feydy, Thibault Séjourné, François-Xavier Vialard, Shun-ichi Amari, Alain Trouvé et Gabriel Peyré** (2019), *Interpolating between Optimal Transport and MMD using Sinkhorn Divergences*, AISTATS, PMLR 89, pp. 2681–2690.
