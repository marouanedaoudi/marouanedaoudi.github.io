---
title: "Matching ingredients to a food database"
summary: "In this undergraduate team of four, I worked on ingredient search, data loading tests, Flask views and documentation."
description: "In this undergraduate team of four, I worked on ingredient search, data loading tests, Flask views and documentation."
abstract: "An ingredient can have several entries in a food database. Here is how our program picks one and how the choice affects the score for the whole recipe."
date: 2024-02-10
lastmod: "2026-12-31"
weight: 6
tier: "archive"
period: "2024–2025"
paperAuthors: "Akram El Mahzoum, Marouane Daoudi, Chams-Eddine Bouaziz, Moussa Diagne"
paperContext: "Université de Montpellier · Undergraduate Software Engineering Project · 2024–2025"
tags: ["Python", "Data Pipeline", "Software Engineering", "pytest"]
math: true
figures: ["recip"]
code: "https://github.com/akram3409/recip_score"
projectType: "Python and Flask"
preview: "recip"
---

## 1. Two different searches

To find recipes containing both rice and tomatoes, I took the intersection of the two sets of recipes. That is how the [ingredient search](https://github.com/akram3409/recip_score/blob/555fd16f85f032bfe999311d2bb26f5a57f88f35/app.py#L226) I wrote in Flask works. I also worked on the views, tested the data loader with pytest and wrote Sphinx documentation.

Computing the grade raises another question. Which [food database](https://fdc.nal.usda.gov/download-datasets) entry should we use for each ingredient? [Our program](https://github.com/akram3409/recip_score/blob/555fd16f85f032bfe999311d2bb26f5a57f88f35/backend/database_joint.py#L238) favours the description with the earliest matching word. It breaks ties by comparing the average position of the matching words, then by preferring the description with more matches.

## 2. Scaling the recipe to 100 grams

Take a hypothetical recipe. Ingredient A has 4 g of sugar per 100 g and B has 20 g. Mixing 300 g of A with 100 g of B gives $3\times4+20=32$ g of sugar in 400 g, or **8 g per 100 g**. A simple average would give 12 g.

Each entry gives a vector $v_i$ of six values per 100 g. Multiplying the quantity by the weight of one unit gives the ingredient mass $w_i$ in grams. The recipe profile is a weighted average

$$
v_{100}=\frac{1}{W}\sum_i w_i v_i,\qquad W=\sum_i w_i.
$$

This gives a simple check on the calculation. Once the recipe exceeds the program’s minimum weight, doubling every quantity should leave the grade unchanged. The factor of two cancels between numerator and denominator.

We multiply milligrams of sodium by $2.5\times10^{-3}$ to obtain grams of salt. Pick one of the three recipes below to follow the calculation.

{{< explorable "recip" >}}

## 3. Interpreting the grade

Reading through the code again, I found two discrepancies that affect the result. The program compares kilocalories to thresholds expressed in kilojoules. It also uses total fat in place of saturated fat. The letter shown here describes what our program computed. It cannot establish the dish’s Nutri-Score.

{{< algorithm title="Scoring rules used in the project" n="1" input="Normalized vector $v_{100} \in \mathbb{R}_+^6$ and total recipe mass $W$." output="Score $S = A - C$ and grade $\in \{\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D},\mathrm{E},?\}$." >}}
1. If $W \le 0.1\,\mathrm{g}$, return undetermined grade `?`.
2. Count the thresholds reached $p_m = \sum_{r=1}^{10} \mathbf{1}_{\{v_{100,m} \ge \tau_{m,r}\}}$ across energy, sugars, fat, and salt; form $A = p_{\mathrm{energy}} + p_{\mathrm{sugar}} + p_{\mathrm{fat}} + p_{\mathrm{salt}}$.
3. Compute $p_{\mathrm{fiber}}, p_{\mathrm{protein}} \in \{0,\dots,5\}$ (with fruit/vegetable share fixed to $0$); apply the $A \ge 11$ protein cap $C = p_{\mathrm{fiber}} + \mathbf{1}_{\{A < 11\}}\,p_{\mathrm{protein}}$.
4. Map $S = A - C$ to `A` ($S \le -1$), `B` ($0 \le S \le 2$), `C` ($3 \le S \le 10$), `D` ($11 \le S \le 18$), or `E` ($S \ge 19$).
{{< /algorithm >}}

Rounding in the CSV file matters too. A value of $9.999$ stored as $10.00$ reaches a threshold of $10$. If the score was on a grade boundary, this changes the letter.
