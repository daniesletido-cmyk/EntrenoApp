"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { weekStartOf, addDays, todayISO } from "@/lib/dates";
import type { SessionRow } from "@/lib/repo/sessions";

export type MuscleId =
  | "hombros"
  | "pectoral"
  | "biceps"
  | "antebrazos"
  | "core"
  | "cuadriceps"
  | "aductores"
  | "tibiales"
  | "trapecio"
  | "dorsal"
  | "triceps"
  | "lumbar"
  | "gluteos"
  | "isquios"
  | "gemelos";

interface MuscleMeta {
  id: MuscleId;
  name: string;
  view: "frontal" | "dorsal";
}

const MUSCLE_CATALOG: Record<MuscleId, MuscleMeta> = {
  hombros: { id: "hombros", name: "Hombros (Deltoides)", view: "frontal" },
  pectoral: { id: "pectoral", name: "Pectoral", view: "frontal" },
  biceps: { id: "biceps", name: "Bíceps", view: "frontal" },
  antebrazos: { id: "antebrazos", name: "Antebrazos", view: "frontal" },
  core: { id: "core", name: "Core / Abdomen", view: "frontal" },
  cuadriceps: { id: "cuadriceps", name: "Cuádriceps", view: "frontal" },
  aductores: { id: "aductores", name: "Aductores", view: "frontal" },
  tibiales: { id: "tibiales", name: "Tibiales", view: "frontal" },
  trapecio: { id: "trapecio", name: "Trapecio y Espalda Alta", view: "dorsal" },
  dorsal: { id: "dorsal", name: "Dorsal Ancho", view: "dorsal" },
  triceps: { id: "triceps", name: "Tríceps", view: "dorsal" },
  lumbar: { id: "lumbar", name: "Zona Lumbar", view: "dorsal" },
  gluteos: { id: "gluteos", name: "Glúteos", view: "dorsal" },
  isquios: { id: "isquios", name: "Isquiosurales", view: "dorsal" },
  gemelos: { id: "gemelos", name: "Gemelos / Sóleos", view: "dorsal" },
};

interface MuscleLoadEntry {
  meta: MuscleMeta;
  loadScore: number;
  stimuliCount: number;
  sessions: { id: number; date: string; title: string; discipline: string; status: string }[];
  status: "none" | "optimal" | "moderate" | "high";
  statusLabel: string;
  fillColor: string;
  badgeClass: string;
}

function detectMusclesForSession(s: SessionRow): { muscle: MuscleId; weight: number }[] {
  if (s.discipline === "descanso") return [];
  const text = `${s.planned_code || ""} ${s.notes || ""}`.toLowerCase();
  const isDone = s.status === "realizada" || s.status === "parcial";
  const baseFactor = isDone ? 1.0 : 0.8;
  const map = new Map<MuscleId, number>();

  const add = (m: MuscleId, w: number) => {
    const prev = map.get(m) ?? 0;
    map.set(m, Math.max(prev, w * baseFactor));
  };

  if (s.discipline === "carrera" || s.discipline === "caminata") {
    const isHardOrLong =
      (s.distance_km ?? 0) >= 13 ||
      /cuesta|serie|interval|vam|umbral|r3|r4|r5|tirada\s*larga/i.test(text);
    const runW = isHardOrLong ? 1.35 : 0.95;
    add("gemelos", runW);
    add("cuadriceps", runW);
    add("isquios", isHardOrLong ? 1.2 : 0.9);
    add("gluteos", runW);
    add("tibiales", isHardOrLong ? 1.0 : 0.7);
    add("core", 0.6);
    add("lumbar", 0.6);
  } else if (s.discipline === "natacion") {
    add("dorsal", 1.1);
    add("hombros", 1.1);
    add("triceps", 0.9);
    add("pectoral", 0.7);
    add("core", 0.8);
  } else if (s.discipline === "ciclismo") {
    add("cuadriceps", 1.2);
    add("gluteos", 1.0);
    add("gemelos", 0.7);
  } else {
    // CrossFit / Gimnasio / Otro
    if (/deadlift|peso\s*muerto|clean|cargada|snatch|arrancada|kettlebell|swing|ghd/i.test(text)) {
      const heavy = /deadlift|peso\s*muerto|clean|snatch/i.test(text) ? 1.35 : 1.0;
      add("lumbar", heavy);
      add("isquios", heavy);
      add("gluteos", heavy);
      add("trapecio", 1.0);
      add("antebrazos", 0.9);
    }
    if (/squat|sentadilla|lunge|zancada|wall\s*ball|box|caj[oó]n|step-up|thruster|run|carrera/i.test(text)) {
      add("cuadriceps", 1.15);
      add("gluteos", 1.0);
      add("aductores", 0.85);
      add("gemelos", 0.85);
    }
    if (/press|banca|bench|push-?up|flexi[oó]n|fondo|dip|jerk|handstand|hspu/i.test(text)) {
      add("pectoral", 1.15);
      add("hombros", 1.1);
      add("triceps", 1.0);
    }
    if (/pull-?up|dominada|row|remo|rope|cuerda|toes\s*to\s*bar|t2b/i.test(text)) {
      add("dorsal", 1.15);
      add("biceps", 1.0);
      add("trapecio", 0.95);
      add("antebrazos", 0.9);
    }
    if (/core|abdom|plancha|hollow|t2b|toes\s*to\s*bar|ghd|sit-?up/i.test(text)) {
      add("core", 1.1);
    }
    if (map.size === 0) {
      add("hombros", 0.8);
      add("core", 0.8);
      add("cuadriceps", 0.8);
    }
  }

  return Array.from(map.entries()).map(([muscle, weight]) => ({ muscle, weight }));
}

export function WeeklyMuscleMap() {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleId>("gemelos");

  useEffect(() => {
    const today = todayISO();
    const start = weekStartOf(today);
    const end = addDays(start, 6);
    fetch(`/api/sessions?start=${start}&end=${end}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.sessions)) {
          setSessions(d.sessions);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const muscleMap = useMemo(() => {
    const acc: Record<MuscleId, { loadScore: number; stimuliCount: number; sessions: MuscleLoadEntry["sessions"] }> = {
      hombros: { loadScore: 0, stimuliCount: 0, sessions: [] },
      pectoral: { loadScore: 0, stimuliCount: 0, sessions: [] },
      biceps: { loadScore: 0, stimuliCount: 0, sessions: [] },
      antebrazos: { loadScore: 0, stimuliCount: 0, sessions: [] },
      core: { loadScore: 0, stimuliCount: 0, sessions: [] },
      cuadriceps: { loadScore: 0, stimuliCount: 0, sessions: [] },
      aductores: { loadScore: 0, stimuliCount: 0, sessions: [] },
      tibiales: { loadScore: 0, stimuliCount: 0, sessions: [] },
      trapecio: { loadScore: 0, stimuliCount: 0, sessions: [] },
      dorsal: { loadScore: 0, stimuliCount: 0, sessions: [] },
      triceps: { loadScore: 0, stimuliCount: 0, sessions: [] },
      lumbar: { loadScore: 0, stimuliCount: 0, sessions: [] },
      gluteos: { loadScore: 0, stimuliCount: 0, sessions: [] },
      isquios: { loadScore: 0, stimuliCount: 0, sessions: [] },
      gemelos: { loadScore: 0, stimuliCount: 0, sessions: [] },
    };

    for (const s of sessions) {
      const hits = detectMusclesForSession(s);
      for (const h of hits) {
        acc[h.muscle].loadScore += h.weight;
        acc[h.muscle].stimuliCount += 1;
        acc[h.muscle].sessions.push({
          id: s.id,
          date: s.date,
          title: s.planned_code || s.discipline,
          discipline: s.discipline,
          status: s.status,
        });
      }
    }

    const result = {} as Record<MuscleId, MuscleLoadEntry>;
    (Object.keys(MUSCLE_CATALOG) as MuscleId[]).forEach((id) => {
      const item = acc[id];
      const score = item.loadScore;
      let status: MuscleLoadEntry["status"] = "none";
      let statusLabel = "Sin carga esta semana";
      let fillColor = "#A1A1AA";
      let badgeClass = "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800";

      if (item.stimuliCount === 0 || score <= 0) {
        status = "none";
      } else if (score >= 3.0 || item.stimuliCount >= 4) {
        status = "high";
        statusLabel = "Alta carga · Prioridad Descarga";
        fillColor = "#EF4444";
        badgeClass = "bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800/80";
      } else if (score > 2.0 || item.stimuliCount >= 3) {
        status = "moderate";
        statusLabel = "Fatiga media · Vigilar";
        fillColor = "#F97316";
        badgeClass = "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/80";
      } else {
        status = "optimal";
        statusLabel = "Óptimo · Carga asimilable";
        fillColor = "#22C55E";
        badgeClass = "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/80";
      }

      result[id] = {
        meta: MUSCLE_CATALOG[id],
        loadScore: Number(score.toFixed(1)),
        stimuliCount: item.stimuliCount,
        sessions: item.sessions,
        status,
        statusLabel,
        fillColor,
        badgeClass,
      };
    });

    return result;
  }, [sessions]);

  const activeEntry = muscleMap[selectedMuscle];
  const highLoadMuscles = useMemo(
    () => Object.values(muscleMap).filter((m) => m.status === "high"),
    [muscleMap]
  );

  const renderMuscleAttrs = (id: MuscleId) => {
    const entry = muscleMap[id];
    const isSelected = selectedMuscle === id;
    const isNone = entry.status === "none";
    const gradId =
      entry.status === "high"
        ? "url(#grad-high)"
        : entry.status === "moderate"
        ? "url(#grad-moderate)"
        : entry.status === "optimal"
        ? "url(#grad-optimal)"
        : undefined;
    return {
      fill: isNone ? undefined : gradId,
      strokeWidth: isSelected ? 1.8 : 0.9,
      className: `cursor-pointer transition-opacity duration-150 hover:opacity-90 ${
        isNone ? "fill-zinc-200 dark:fill-zinc-800" : ""
      } ${
        isSelected
          ? "stroke-zinc-900 dark:stroke-white"
          : isNone
          ? "stroke-zinc-400 dark:stroke-zinc-600"
          : "stroke-black/25 dark:stroke-white/25"
      }`,
      onMouseEnter: () => setSelectedMuscle(id),
      onClick: () => setSelectedMuscle(id),
    };
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 animate-pulse space-y-3">
        <div className="h-5 bg-zinc-100 dark:bg-zinc-800 rounded w-1/3" />
        <div className="h-56 bg-zinc-100 rounded-xl" />
      </div>
    );
  }

  return (
    <section className="bg-white dark:bg-[#121215] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-6 space-y-5">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/70 text-red-600 flex items-center justify-center shrink-0">
            <Activity size={20} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-50 leading-snug">
              Mapa Muscular Semanal
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Carga acumulada de lunes a domingo (toca o pasa el cursor por cada zona)
            </p>
          </div>
        </div>

        {/* Semáforo leyenda */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-600 border border-zinc-400 dark:border-zinc-500" />
            Sin carga
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Óptimo
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
            Fatiga media
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800/80">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
            Alta carga
          </span>
        </div>
      </div>

      {/* Siluetas Anatómicas Vectoriales Continuas (Frontal y Dorsal) + Inspector Lateral */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lienzo limpio adaptable a Modo Claro (#FFFFFF) / Modo Noche (#121215) */}
        <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-[#09090B]/60 p-4 sm:p-6">
          <svg
            viewBox="0 0 460 460"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Mapa muscular anatómico vectorial vistas frontal y dorsal"
          >
            <defs>
              <linearGradient id="grad-optimal" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#22C55E" />
                <stop offset="100%" stopColor="#16A34A" />
              </linearGradient>
              <linearGradient id="grad-moderate" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#EA580C" />
              </linearGradient>
              <linearGradient id="grad-high" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#EF4444" />
                <stop offset="100%" stopColor="#DC2626" />
              </linearGradient>
            </defs>

            {/* Etiquetas discretas superiores */}
            <text
              x="115"
              y="16"
              textAnchor="middle"
              className="fill-zinc-500 dark:fill-zinc-400 font-mono text-[10px] font-semibold tracking-[0.22em]"
            >
              FRONTAL
            </text>
            <text
              x="345"
              y="16"
              textAnchor="middle"
              className="fill-zinc-500 dark:fill-zinc-400 font-mono text-[10px] font-semibold tracking-[0.22em]"
            >
              DORSAL
            </text>

            {/* ===================== SILUETA CONTINUA FRONTAL (x: 15..215) ===================== */}
            <g transform="translate(15, 22)">
              {/* Contorno humano continuo cabeza a pies */}
              <path
                d="M100,10 C110,10 116,18 115,30 C114,39 110,45 107,48 L109,57 C118,60 132,64 141,69 C152,75 157,86 159,102 L164,142 C166,158 168,178 169,196 L172,213 C172,221 167,227 162,225 C159,224 158,216 157,209 L154,198 C150,180 146,158 143,142 L139,112 C136,116 132,129 130,144 C128,162 129,176 134,191 C140,211 143,238 140,266 L135,304 C139,326 139,352 135,378 L133,399 C138,406 141,414 136,418 C131,422 120,420 117,414 L115,398 L112,356 C109,336 108,318 108,303 L103,240 L100,231 L97,240 L92,303 C92,318 91,336 88,356 L85,398 L83,414 C80,420 69,422 64,418 C59,414 62,406 67,399 L65,378 C61,352 61,326 65,304 L60,266 C57,238 60,211 66,191 C71,176 72,162 70,144 C68,129 64,116 61,112 L57,142 C54,158 50,180 46,198 L43,209 C42,216 41,224 38,225 C33,227 28,221 28,213 L31,196 C32,178 34,158 36,142 L41,102 C43,86 48,75 59,69 C68,64 82,60 91,57 L93,48 C90,45 86,39 85,30 C84,18 90,10 100,10 Z"
                className="fill-zinc-100 dark:fill-zinc-900 stroke-zinc-400 dark:stroke-zinc-600"
                strokeWidth="1.25"
                strokeLinejoin="round"
              />

              {/* Clavículas sutiles */}
              <path
                d="M78,66 Q89,70 100,68 Q111,70 122,66"
                fill="none"
                className="stroke-zinc-400/70 dark:stroke-zinc-600/70 pointer-events-none"
                strokeWidth="0.9"
              />

              {/* Deltoides (Hombros) */}
              <path d="M67,67 C53,70 45,81 44,98 C50,101 58,99 63,92 C66,85 68,75 67,67 Z" {...renderMuscleAttrs("hombros")} />
              <path d="M133,67 C147,70 155,81 156,98 C150,101 142,99 137,92 C134,85 132,75 133,67 Z" {...renderMuscleAttrs("hombros")} />

              {/* Pectorales */}
              <path d="M70,69 L98,71 L98,108 C84,111 71,107 66,97 C64,87 66,77 70,69 Z" {...renderMuscleAttrs("pectoral")} />
              <path d="M130,69 L102,71 L102,108 C116,111 129,107 134,97 C136,87 134,77 130,69 Z" {...renderMuscleAttrs("pectoral")} />

              {/* Bíceps */}
              <path d="M44,102 C51,103 57,100 60,96 L56,140 C51,142 45,141 41,137 C40,124 41,112 44,102 Z" {...renderMuscleAttrs("biceps")} />
              <path d="M156,102 C149,103 143,100 140,96 L144,140 C149,142 155,141 159,137 C160,124 159,112 156,102 Z" {...renderMuscleAttrs("biceps")} />

              {/* Antebrazos */}
              <path d="M40,143 C46,146 52,146 55,144 L48,195 C43,196 38,195 34,191 C34,173 36,157 40,143 Z" {...renderMuscleAttrs("antebrazos")} />
              <path d="M160,143 C154,146 148,146 145,144 L152,195 C157,196 162,195 166,191 C166,173 164,157 160,143 Z" {...renderMuscleAttrs("antebrazos")} />

              {/* Recto Abdominal + Oblicuos (Core) */}
              <path d="M84,113 L116,113 L114,189 C105,193 95,193 86,189 Z" {...renderMuscleAttrs("core")} />
              <path d="M70,115 C75,116 80,116 82,115 L83,186 C76,184 71,176 70,165 C69,147 69,130 70,115 Z" {...renderMuscleAttrs("core")} />
              <path d="M130,115 C125,116 120,116 118,115 L117,186 C124,184 129,176 130,165 C131,147 131,130 130,115 Z" {...renderMuscleAttrs("core")} />
              <line x1="100" y1="115" x2="100" y2="189" className="stroke-black/20 dark:stroke-white/20 pointer-events-none" strokeWidth="0.9" />
              <path d="M87,131 Q100,134 113,131 M87,150 Q100,153 113,150 M88,169 Q100,172 112,169" fill="none" className="stroke-black/20 dark:stroke-white/20 pointer-events-none" strokeWidth="0.85" />

              {/* Cuádriceps (Vasto externo + recto femoral) */}
              <path d="M67,208 C75,213 84,218 90,224 L87,298 C78,300 70,298 64,292 C59,264 60,234 67,208 Z" {...renderMuscleAttrs("cuadriceps")} />
              <path d="M133,208 C125,213 116,218 110,224 L113,298 C122,300 130,298 136,292 C141,264 140,234 133,208 Z" {...renderMuscleAttrs("cuadriceps")} />

              {/* Aductores */}
              <path d="M90,225 L98,231 L95,286 C92,288 89,288 87,285 Z" {...renderMuscleAttrs("aductores")} />
              <path d="M110,225 L102,231 L105,286 C108,288 111,288 113,285 Z" {...renderMuscleAttrs("aductores")} />

              {/* Tibiales */}
              <path d="M66,315 C73,315 80,315 85,317 L82,390 C76,392 71,391 67,387 C64,362 63,337 66,315 Z" {...renderMuscleAttrs("tibiales")} />
              <path d="M134,315 C127,315 120,315 115,317 L118,390 C124,392 129,391 133,387 C136,362 137,337 134,315 Z" {...renderMuscleAttrs("tibiales")} />
            </g>

            {/* ===================== SILUETA CONTINUA DORSAL (x: 245..445) ===================== */}
            <g transform="translate(245, 22)">
              {/* Contorno humano continuo cabeza a pies */}
              <path
                d="M100,10 C110,10 116,18 115,30 C114,39 110,45 107,48 L109,57 C118,60 132,64 141,69 C152,75 157,86 159,102 L164,142 C166,158 168,178 169,196 L172,213 C172,221 167,227 162,225 C159,224 158,216 157,209 L154,198 C150,180 146,158 143,142 L139,112 C136,116 132,129 130,144 C128,162 129,176 134,191 C140,211 143,238 140,266 L135,304 C139,326 139,352 135,378 L133,399 C138,406 141,414 136,418 C131,422 120,420 117,414 L115,398 L112,356 C109,336 108,318 108,303 L103,240 L100,231 L97,240 L92,303 C92,318 91,336 88,356 L85,398 L83,414 C80,420 69,422 64,418 C59,414 62,406 67,399 L65,378 C61,352 61,326 65,304 L60,266 C57,238 60,211 66,191 C71,176 72,162 70,144 C68,129 64,116 61,112 L57,142 C54,158 50,180 46,198 L43,209 C42,216 41,224 38,225 C33,227 28,221 28,213 L31,196 C32,178 34,158 36,142 L41,102 C43,86 48,75 59,69 C68,64 82,60 91,57 L93,48 C90,45 86,39 85,30 C84,18 90,10 100,10 Z"
                className="fill-zinc-100 dark:fill-zinc-900 stroke-zinc-400 dark:stroke-zinc-600"
                strokeWidth="1.25"
                strokeLinejoin="round"
              />

              {/* Trapecio y Espalda Alta */}
              <path d="M90,54 L110,54 L132,74 L100,106 L68,74 Z" {...renderMuscleAttrs("trapecio")} />

              {/* Deltoides Posterior */}
              <path d="M66,68 C52,71 45,82 44,98 C50,99 58,96 62,89 C65,83 67,75 66,68 Z" {...renderMuscleAttrs("hombros")} />
              <path d="M134,68 C148,71 155,82 156,98 C150,99 142,96 138,89 C135,83 133,75 134,68 Z" {...renderMuscleAttrs("hombros")} />

              {/* Dorsal Ancho */}
              <path d="M64,85 L98,108 L98,151 L73,147 C65,128 62,106 64,85 Z" {...renderMuscleAttrs("dorsal")} />
              <path d="M136,85 L102,108 L102,151 L127,147 C135,128 138,106 136,85 Z" {...renderMuscleAttrs("dorsal")} />

              {/* Tríceps */}
              <path d="M44,102 C51,103 57,100 60,96 L56,140 C51,142 45,141 41,137 C40,124 41,112 44,102 Z" {...renderMuscleAttrs("triceps")} />
              <path d="M156,102 C149,103 143,100 140,96 L144,140 C149,142 155,141 159,137 C160,124 159,112 156,102 Z" {...renderMuscleAttrs("triceps")} />

              {/* Antebrazos dorsales */}
              <path d="M40,143 C46,146 52,146 55,144 L48,195 C43,196 38,195 34,191 C34,173 36,157 40,143 Z" {...renderMuscleAttrs("antebrazos")} />
              <path d="M160,143 C154,146 148,146 145,144 L152,195 C157,196 162,195 166,191 C166,173 164,157 160,143 Z" {...renderMuscleAttrs("antebrazos")} />

              {/* Zona Lumbar */}
              <path d="M74,152 L126,152 L124,185 L76,185 Z" {...renderMuscleAttrs("lumbar")} />
              <line x1="100" y1="154" x2="100" y2="184" className="stroke-black/20 dark:stroke-white/20 pointer-events-none" strokeWidth="0.9" />

              {/* Glúteos */}
              <path d="M71,187 L99,187 L99,227 C84,230 69,224 66,212 C64,200 67,193 71,187 Z" {...renderMuscleAttrs("gluteos")} />
              <path d="M129,187 L101,187 L101,227 C116,230 131,224 134,212 C136,200 133,193 129,187 Z" {...renderMuscleAttrs("gluteos")} />

              {/* Isquiosurales */}
              <path d="M67,225 L97,229 L92,299 C82,301 72,299 65,293 C60,270 62,246 67,225 Z" {...renderMuscleAttrs("isquios")} />
              <path d="M133,225 L103,229 L108,299 C118,301 128,299 135,293 C140,270 138,246 133,225 Z" {...renderMuscleAttrs("isquios")} />

              {/* Gemelos / Sóleos */}
              <path d="M65,309 C74,307 83,308 90,311 C91,338 85,367 81,391 L68,391 C61,361 60,333 65,309 Z" {...renderMuscleAttrs("gemelos")} />
              <path d="M135,309 C126,307 117,308 110,311 C109,338 115,367 119,391 L132,391 C139,361 140,333 135,309 Z" {...renderMuscleAttrs("gemelos")} />
            </g>
          </svg>
        </div>

        {/* Panel Inspector + Selector rápido móvil */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Vista {activeEntry.meta.view}
                </span>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                  {activeEntry.meta.name}
                </h3>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${activeEntry.badgeClass}`}>
                {activeEntry.statusLabel}
              </span>
            </div>

            {activeEntry.status === "high" && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-800/80 text-xs text-red-800 dark:text-red-300 flex items-start gap-2">
                <AlertTriangle size={15} className="text-red-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Alerta Fisio:</strong> Sobrecarga acumulada ({activeEntry.stimuliCount} estímulos esta semana). Prioriza descarga, rodillo/estiramientos o reduce impacto en esta zona.
                </span>
              </div>
            )}

            {activeEntry.sessions.length > 0 ? (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Entrenos que lo cargan esta semana ({activeEntry.sessions.length})
                </div>
                <div className="divide-y divide-zinc-200/80 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-900 overflow-hidden">
                  {activeEntry.sessions.map((s) => (
                    <div key={`${activeEntry.meta.id}-${s.id}`} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">{s.title}</span>
                      <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 shrink-0">
                        {s.date.slice(5)} · {s.status === "realizada" ? "Hecho" : "Plan"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                <Info size={14} />
                <span>Sin carga directa registrada esta semana en este grupo muscular.</span>
              </div>
            )}
          </div>

          {/* Alerta global si hay zonas rojas */}
          {highLoadMuscles.length > 0 && (
            <div className="p-3.5 rounded-xl bg-red-50/70 dark:bg-red-950/70 border border-red-200 dark:border-red-800/80 text-xs text-red-900 dark:text-red-200 flex items-start gap-2">
              <AlertTriangle size={15} className="text-red-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block">Prioridad Descarga esta semana:</strong>
                <span>{highLoadMuscles.map((m) => m.meta.name).join(", ")}</span>
              </div>
            </div>
          )}

          {/* Píldoras táctiles rápidas para 390px */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Selección rápida por músculo
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(MUSCLE_CATALOG) as MuscleId[]).map((id) => {
                const m = muscleMap[id];
                const isSel = selectedMuscle === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedMuscle(id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors duration-150 cursor-pointer inline-flex items-center gap-1.5 ${
                      isSel
                        ? "border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                        : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: m.fillColor }}
                    />
                    <span>{m.meta.name.split(" (")[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
