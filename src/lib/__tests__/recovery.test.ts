import assert from "node:assert/strict";
import { calcularBaseMatutina } from "../readiness";

const INPUT = {
  hrv: 44,
  rhr: 65,
  sleepHours: 8.5,
  sleepScore: 82,
  respRate: 15.4,
  baselineHrv: 50,
  baselineRhr: 59,
  baselineResp: 15.0,
};

const first = calcularBaseMatutina(INPUT);
assert.ok(first >= 0 && first <= 100, `Expected valid 0-100 score, got ${first}%`);

for (let i = 0; i < 100; i++) {
  const res = calcularBaseMatutina(INPUT);
  assert.equal(res, first, `Iteration ${i + 1} drifted: expected ${first}, got ${res}`);
}

console.log(`PASS: calcularBaseMatutina returned ${first}% identically across 100 consecutive runs.`);
