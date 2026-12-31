---
title: 'Audit reproductible d’un pipeline d’appariement et de score nutritionnel'
date: 2024-02-10
lastmod: "2026-12-31"
weight: 6
tier: "archive"
period: "2024–2025"
description: "Projet logiciel Python de licence croisant recettes et base USDA FoodData Central, comprenant tests pytest, recherche par intersection d’ensembles et audit numérique des règles de seuillage."
summary: 'Pipeline Python/Flask d’appariement USDA FoodData Central, tests `pytest` et analyse de sensibilité aux seuils.'
cardLatexSummary: 'Pipeline logiciel Python/Flask reliant listes d’ingrédients et tables USDA FoodData Central par clé lexicale, agrégation barycentrique pour $100\,\mathrm{g}$ ($v_{100} = \sum_i w_i v_i / \sum_i w_i$), recherche par intersection d’ensembles et suite de tests `pytest`.'
authorsNote: 'Akram El Mahzoum, Marouane Daoudi, Chams-Eddine Bouaziz & Moussa Diagne · Projet logiciel L3'
paperAuthors: "Akram El Mahzoum, Marouane Daoudi, Chams-Eddine Bouaziz, Moussa Diagne"
paperContext: "Université de Montpellier · Projet d’ingénierie logicielle de Licence · 2024–2025"
abstract: |
  `Recip Score` est un projet logiciel Python/Flask réalisé en équipe de quatre étudiants visant à relier des listes d’ingrédients non structurées aux tables de référence USDA FoodData Central afin d’estimer un profil nutritionnel pondéré pour $100\,\mathrm{g}$ et d’exposer un moteur de recherche par ingrédients. Plutôt que de présenter le code historique comme une boîte noire, cette note audite de bout en bout la chaîne numérique — de la clé d’appariement lexical et du barycentre massique jusqu’au plafonnement des protéines et à la sensibilité aux arrondis CSV — tout en documentant mes contributions personnelles (suite de tests `pytest`, recherche par intersection d’ingrédients, documentation Sphinx et vues Flask).
tags: ["Python", "Pipeline de données", "Génie logiciel", "pytest"]
math: true
figures: ["recip"]
code: "https://github.com/akram3409/recip_score"
projectType: "Archive d’ingénierie logicielle"
preview: "recip"
---

## 1. Appariement lexical et agrégation barycentrique pour 100 g

Le croisement d’ingrédients textuels avec la base [USDA FoodData Central](https://fdc.nal.usda.gov/download-datasets) associe chaque requête normalisée $q$ à une entrée candidate $d \in \mathcal{D}$. Dans [`backend/database_joint.py`](https://github.com/akram3409/recip_score/blob/555fd16f85f032bfe999311d2bb26f5a57f88f35/backend/database_joint.py#L238), les descriptions partageant au moins un lemme avec $q$ sont ordonnées lexicographiquement selon la première position commune, la position moyenne et le nombre de mots partagés :

$$
k(q, d) = \big(\min I(q,d),\ \operatorname{moy} I(q,d),\ -|I(q,d)|\big).
$$

À partir des vecteurs nutritionnels appariés $v_i \in \mathbb{R}_+^6$ (pour $100\,\mathrm{g}$) et des masses converties $w_i = q_i u_i \ge 0$ (`quantity_num` $\times$ `grams_per_unit`, avec conversion du sodium en sel via le facteur $2{,}5 \times 10^{-3}$), le profil normalisé de la recette est le barycentre massique

$$
v_{100} = \frac{1}{W}\sum_{i=1}^K w_i v_i,
\qquad
W = \sum_{i=1}^K w_i > 0{,}1\,\mathrm{g}.
$$

## 2. Discrétisation par fonctions en escalier et audit d’implémentation

{{< algorithm title="Calcul du score par seuils (backend/nutriscore_calculation.py)" n="1" input="Vecteur normalisé $v_{100} \in \mathbb{R}_+^6$ et masse totale $W$." output="Score entier $S = A - C$ et classe $\in \{\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D},\mathrm{E},?\}$." >}}
1. Si $W \le 0{,}1\,\mathrm{g}$, renvoyer la classe indéterminée `?`.
2. Compter les seuils franchis $p_m = \sum_{r=1}^{10} \mathbf{1}_{\{v_{100,m} \ge \tau_{m,r}\}}$ pour l’énergie, les sucres, les lipides et le sel ; poser $A = p_{\mathrm{énergie}} + p_{\mathrm{sucres}} + p_{\mathrm{lipides}} + p_{\mathrm{sel}}$.
3. Évaluer $p_{\mathrm{fibres}}, p_{\mathrm{protéines}} \in \{0,\dots,5\}$ (part fruits/légumes fixée à $0$) et appliquer la règle d’exclusion des protéines $C = p_{\mathrm{fibres}} + \mathbf{1}_{\{A < 11\}}\,p_{\mathrm{protéines}}$.
4. Projeter $S = A - C$ sur `A` ($S \le -1$), `B` ($0 \le S \le 2$), `C` ($3 \le S \le 10$), `D` ($11 \le S \le 18$) ou `E` ($S \ge 19$).
{{< /algorithm >}}

La Figure 1 inspecte trois recettes réelles issues des fichiers CSV du dépôt à travers les quatre étapes du pipeline :

{{< explorable "recip" >}}

L’audit rigoureux du code source (`commit 555fd16f`) met en évidence trois enseignements d’ingénierie des données :
1. **Sémantique des unités et des colonnes :** Les seuils officiels exprimés en kilojoules ($335, 670, \dots, 3350\,\mathrm{kJ}$) ont été appliqués directement à la colonne `Energy_kcal`, et les lipides totaux (`Fat_g`) ont remplacé les acides gras saturés. La figure reproduit fidèlement le comportement réel du dépôt sans masquer ces choix historiques.
2. **Sensibilité aux arrondis près des discontinuités :** L’indicatrice $\mathbf{1}_{\{v \ge \tau\}}$ étant discontinue en chaque seuil $\tau$, le recalcul du score après arrondi CSV au centième peut décaler d’une classe les recettes proches d’une frontière.
3. **Contributions personnelles (historique `git`) :** Au sein de notre équipe de quatre étudiants, j’ai développé la suite de tests unitaires `pytest` du chargement de données, l’endpoint de recherche par intersection exacte d’ingrédients $\bigcap_{g \in Q} \mathcal{R}(g)$ dans [`app.py`](https://github.com/akram3409/recip_score/blob/555fd16f85f032bfe999311d2bb26f5a57f88f35/app.py#L226), la documentation technique Sphinx et les gabarits Flask.
