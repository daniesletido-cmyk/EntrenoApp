import assert from "node:assert/strict";
import { buildUnifiedSessionDiagnostics } from "../fit-feedback";
import type { SessionRow } from "../repo/sessions";

function makeSession(discipline: string, notes: string): SessionRow {
  return {
    id: 999,
    date: "2026-12-04",
    discipline,
    planned_code: discipline,
    notes,
    status: "realizada",
    duration_min: 47,
    distance_km: null,
    rpe: 5,
    is_long_run: 0,
    user_notes: null,
    fit_data: null,
    fit_backup: null,
    created_at: "2026-12-04T08:00:00Z",
    updated_at: "2026-12-04T08:00:00Z",
  } as unknown as SessionRow;
}

for (const disc of ["otro", "gimnasio", "crossfit", "carrera", "ciclismo", "caminata"]) {
  const diag = buildUnifiedSessionDiagnostics(makeSession(disc, "[Suunto Cloud] Tipo: gimnasio · Carga: 35.2 TSS · FC: 113 ppm"));
  const serialized = JSON.stringify(diag.coachFeedback).toLowerCase();
  assert.ok(!serialized.includes("acuático"), `${disc} leaked acuático`);
  assert.ok(!serialized.includes("piscina"), `${disc} leaked piscina`);
  assert.ok(!serialized.includes("brazada"), `${disc} leaked brazada`);
}

const swimDiag = buildUnifiedSessionDiagnostics(makeSession("natacion", "1900m crol"));
assert.ok(JSON.stringify(swimDiag.coachFeedback).toLowerCase().includes("piscina"));

console.log("PASS: fit-feedback.test.ts verified 0 swimming copy leaks across all non-swim disciplines.");
