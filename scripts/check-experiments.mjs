// Recheck the numerical examples quoted in the articles against their local exports.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import pgd from '../assets/js/fig-pgd.js';

function load(name) {
  return JSON.parse(readFileSync(new URL('../static/data/' + name + '.json', import.meta.url), 'utf8'));
}

const { benchmark, pedagogical } = load('pgd-benchmark');
assert.deepEqual(pgd.projectL1([3, 1], 1), [1, 0]);
assert.equal(benchmark.trueSparsity, 10);
for (const [method, results] of Object.entries(benchmark.solvers)) {
  const err = Math.hypot(...results.beta.map((b, i) => b - benchmark.sklearn.beta[i]));
  assert.ok(Math.abs(err - results.coefficientErrorToSklearn) < 1e-12);
  assert.equal(results.losses.at(-1).toFixed(6), '7.223605');
  const indices = results.beta.map((_, i) => i).filter(i => Math.abs(results.beta[i]) > benchmark.supportThreshold);
  assert.equal(indices.length, 54);
  assert.equal(indices.filter(i => !benchmark.groundTruth[i]).length, 45);
  for (const radius of [0, 0.7, 7/9, 2, 3, 3.4]) {
    const trace = pgd.solveTrace({...pedagogical, radius, method, maxIter: 500});
    const optimum = pgd.exactKkt2D(radius);
    assert.ok(trace.every(({beta}) => Math.abs(beta[0]) + Math.abs(beta[1]) <= radius + 1e-12));
    assert.ok(Math.abs(trace.at(-1).loss - pgd.loss(pedagogical.X, pedagogical.y, optimum)) < 1e-10);
  }
}

const { P_exact, C, a, b, w2_squared_exact } = load('ot-kantorovich');
let cost = 0;
for (const [i, row] of P_exact.entries()) {
  assert.equal(row.reduce((x, y) => x + y), a[i]);
  assert.equal(row.filter(m => m > 0).length, 1);
  row.forEach((mass, j) => { cost += mass * C[i][j]; });
}
b.forEach((mass, j) => assert.equal(P_exact.reduce((s, row) => s + row[j], 0), mass));
// Exported cost entries are rounded to eight decimals.
assert.ok(Math.abs(cost - w2_squared_exact) < 1e-8);
assert.equal(cost.toFixed(6), '21.386766');

const { thresholds, models, n_analyzed, n_events } = load('bicar-benchmark');
for (const model of Object.values(models)) {
  assert.equal(model.sweep.length, thresholds.length);
  for (const [acc, , recall, , tp, fp, tn, fn] of model.sweep) {
    assert.equal(tp + fn, n_events);
    assert.equal(tp + fp + tn + fn, n_analyzed);
    assert.ok(Math.abs(acc - (tp + tn) / n_analyzed) <= 0.000051);
    assert.ok(Math.abs(recall - tp / n_events) <= 0.000051);
  }
}
assert.deepEqual(models.lasso.sweep[thresholds.indexOf(0.50)].slice(4), [2, 1, 292, 104]);
assert.deepEqual(models.lasso.sweep[thresholds.indexOf(0.27)].slice(4), [42, 95, 198, 64]);

const effort = load('bandit-discoveries').datasets.find(d => d.id === 'effort').modes.fixed;
assert.deepEqual(effort.adaptive.curve.find(([, count]) => count === 59), [1950, 59]);
assert.deepEqual(effort.uniform.curve.find(([, count]) => count === 59), [22301, 59]);
console.log('Verified Lasso, transport, BICAR-ICU and EFFORT examples.');
