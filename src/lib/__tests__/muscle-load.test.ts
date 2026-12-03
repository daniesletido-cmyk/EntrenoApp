import assert from "node:assert/strict";
import { calcularCargaMuscularSemanal, esEntrenoRealizado } from "../muscle-load";
import type { SessionRow } from "../repo/sessions";

const baseSession = {
  id: 1,
  date: "2026-12-02",
  discipline: "carrera",
  planned_code: "[ADAPTACIÓN] Rodaje Suave R1 (Sin Cuestas)",
  notes: "[Ajuste inteligente] Rodaje Suave R0/R1 sin cuestas ni impacto neuromuscular.",
  status: "realizada",
  duration_min: 43,
  distance_km: 8,
  rpe: 5,
  is_long_run: 0,
  user_notes: null,
  fit_data: null,
  fit_backup: null,
  created_at: "2026-12-02T00:00:00Z",
  updated_at: "2026-12-02T00:00:00Z",
} as unknown as SessionRow;

const pendingToday = {
  ...baseSession,
  id: 2,
  date: "2026-12-03",
  discipline: "crossfit",
  planned_code: "CrossFit Box 19:00h · Deadlifts",
  status: "pendiente",
} as unknown as SessionRow;

const futureSession = {
  ...baseSession,
  id: 3,
  date: "2026-12-06",
  discipline: "carrera",
  planned_code: "R5 (Tirada Larga 16k)",
  distance_km: 19.5,
  status: "realizada",
} as unknown as SessionRow;

assert.equal(esEntrenoRealizado(baseSession, "2026-12-03"), true);
assert.equal(esEntrenoRealizado(pendingToday, "2026-12-03"), false);
assert.equal(esEntrenoRealizado(futureSession, "2026-12-03"), false);

const map = calcularCargaMuscularSemanal([baseSession, pendingToday, futureSession], "2026-12-03");

// Adaptación R1 suave NO debe puntuar como cuestas (gemelos +2.0, no +3.5; lumbar 0, no +1.0)
assert.equal(map.gemelos.loadScore, 2.0);
assert.equal(map.lumbar.loadScore, 0);
assert.equal(map.pectoral.loadScore, 0);
assert.equal(map.biceps.loadScore, 0);

console.log("PASS: muscle-load.test.ts verified esEntrenoRealizado, [ADAPTACIÓN] priority, and 0 phantom points.");
