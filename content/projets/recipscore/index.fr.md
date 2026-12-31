---
title: "Associer les ingrédients à une base alimentaire"
summary: "Pour ce projet de licence à quatre, j’ai écrit la recherche par ingrédients, des tests de chargement des données, des vues Flask et la documentation."
description: "Pour ce projet de licence à quatre, j’ai écrit la recherche par ingrédients, des tests de chargement des données, des vues Flask et la documentation."
abstract: "Un même ingrédient peut avoir plusieurs entrées dans la base alimentaire. Voici comment notre programme en choisit une et ce que cette décision change pour le score de la recette."
date: 2024-02-10
lastmod: "2026-12-31"
weight: 6
tier: "archive"
period: "2024–2025"
paperAuthors: "Akram El Mahzoum, Marouane Daoudi, Chams-Eddine Bouaziz, Moussa Diagne"
paperContext: "Université de Montpellier · Projet d’ingénierie logicielle de Licence · 2024–2025"
tags: ["Python", "Pipeline de données", "Génie logiciel", "pytest"]
math: true
figures: ["recip"]
code: "https://github.com/akram3409/recip_score"
projectType: "Python et Flask"
preview: "recip"
---

## 1. Deux recherches différentes

Pour retrouver les recettes qui contiennent à la fois du riz et des tomates, j’ai pris l’intersection des deux ensembles de recettes. C’est le principe de la [recherche par ingrédients](https://github.com/akram3409/recip_score/blob/555fd16f85f032bfe999311d2bb26f5a57f88f35/app.py#L226) que j’ai écrite dans Flask. J’ai aussi travaillé sur les vues, les tests de chargement avec pytest et la documentation Sphinx.

Le calcul de la note pose un autre problème. À quelle fiche de la [base alimentaire](https://fdc.nal.usda.gov/download-datasets) rattacher une ligne de la recette ? [Notre programme](https://github.com/akram3409/recip_score/blob/555fd16f85f032bfe999311d2bb26f5a57f88f35/backend/database_joint.py#L238) privilégie la fiche où un premier mot commun apparaît le plus tôt. En cas d’égalité, il compare la position moyenne des mots communs, puis leur nombre, en préférant la fiche qui en a le plus.

## 2. Ramener la recette à 100 grammes

Prenons un exemple fictif. L’ingrédient A contient 4 g de sucre pour 100 g, l’ingrédient B en contient 20 g. Avec 300 g de A et 100 g de B, on obtient $3\times4+20=32$ g de sucre dans 400 g, soit **8 g pour 100 g**. Une moyenne simple aurait donné 12 g.

La fiche donne six valeurs pour 100 g, réunies dans un vecteur $v_i$. On multiplie la quantité par la masse d’une unité pour obtenir $w_i$ en grammes. Le profil de la recette est alors une moyenne pondérée

$$
v_{100}=\frac{1}{W}\sum_i w_i v_i,\qquad W=\sum_i w_i.
$$

J’en tire un test simple pour le calcul. Doubler toutes les quantités doit laisser la note inchangée dès que la masse dépasse le seuil minimal du programme. Le facteur deux disparaît entre le numérateur et le dénominateur.

On convertit les milligrammes de sodium en grammes de sel avec le facteur $2{,}5\times10^{-3}$. Pour suivre le calcul, choisissez l’une des trois recettes du dépôt.

{{< explorable "recip" >}}

## 3. Ce que vaut la note

En relisant le code, j’ai repéré deux écarts qui changent l’interprétation du résultat. Le programme compare des kilocalories à des seuils prévus pour des kilojoules. Il utilise aussi les lipides totaux à la place des acides gras saturés. La lettre affichée est donc celle de notre programme et ne permet pas de déduire le Nutri-Score du plat.

{{< algorithm title="Barème utilisé dans le projet" n="1" input="Vecteur normalisé $v_{100} \in \mathbb{R}_+^6$ et masse totale $W$." output="Score entier $S = A - C$ et classe $\in \{\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D},\mathrm{E},?\}$." >}}
1. Si $W \le 0{,}1\,\mathrm{g}$, renvoyer la classe indéterminée `?`.
2. Compter les seuils franchis $p_m = \sum_{r=1}^{10} \mathbf{1}_{\{v_{100,m} \ge \tau_{m,r}\}}$ pour l’énergie, les sucres, les lipides et le sel ; poser $A = p_{\mathrm{énergie}} + p_{\mathrm{sucres}} + p_{\mathrm{lipides}} + p_{\mathrm{sel}}$.
3. Évaluer $p_{\mathrm{fibres}}, p_{\mathrm{protéines}} \in \{0,\dots,5\}$ (part fruits/légumes fixée à $0$) et appliquer la règle d’exclusion des protéines $C = p_{\mathrm{fibres}} + \mathbf{1}_{\{A < 11\}}\,p_{\mathrm{protéines}}$.
4. Attribuer à $S = A - C$ la classe `A` ($S \le -1$), `B` ($0 \le S \le 2$), `C` ($3 \le S \le 10$), `D` ($11 \le S \le 18$) ou `E` ($S \ge 19$).
{{< /algorithm >}}

L’arrondi dans le fichier CSV a aussi son importance. Une valeur de $9{,}999$ enregistrée comme $10{,}00$ franchit un seuil fixé à $10$. Si le score se trouvait à la limite entre deux classes, la lettre change.
