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
      let fillColor = "#3F3F46";
      let badgeClass = "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800";

      if (item.stimuliCount === 0 || score <= 0) {
        status = "none";
      } else if (score >= 3.0 || item.stimuliCount >= 4) {
        status = "high";
        statusLabel = "Alta carga · Prioridad Descarga";
        fillColor = "#991B1B";
        badgeClass = "bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800/80";
      } else if (score > 2.0 || item.stimuliCount >= 3) {
        status = "moderate";
        statusLabel = "Fatiga media · Vigilar";
        fillColor = "#D97706";
        badgeClass = "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/80";
      } else {
        status = "optimal";
        statusLabel = "Óptimo · Carga asimilable";
        fillColor = "#4D7C0F";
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
    const gradId =
      entry.status === "high"
        ? "url(#resin-high)"
        : entry.status === "moderate"
        ? "url(#resin-moderate)"
        : entry.status === "optimal"
        ? "url(#resin-optimal)"
        : "url(#resin-neutral)";
    return {
      fill: gradId,
      strokeWidth: isSelected ? 1.8 : 0.85,
      filter: isSelected ? "url(#resin-selected-glow)" : "url(#resin-depth)",
      className: `cursor-pointer transition-opacity duration-150 hover:opacity-95 ${
        isSelected
          ? "stroke-zinc-100 dark:stroke-white"
          : "stroke-zinc-900/75 dark:stroke-zinc-950/90"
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
    <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-6 space-y-5">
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
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-600 border border-zinc-700" />
            Sin carga
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80">
            <span className="w-2.5 h-2.5 rounded-full bg-lime-700" />
            Óptimo
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
            Fatiga media
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800/80">
            <span className="w-2.5 h-2.5 rounded-full bg-red-800" />
            Alta carga
          </span>
        </div>
      </div>

      {/* Siluetas Anatómicas 3D en Resina Mate (Frontal y Dorsal) + Inspector Lateral */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Escenario de estudio interior sutil con maniquíes 3D */}
        <div className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-gradient-to-b from-zinc-200/75 via-zinc-100/70 to-stone-200/80 dark:from-zinc-900 dark:via-zinc-900/95 dark:to-zinc-950 p-4 sm:p-6">
          {/* Iluminación sutil de estudio deportivo al fondo */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-radial from-white/55 via-transparent to-transparent dark:from-white/[0.04]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 border-t border-zinc-300/60 dark:border-zinc-800/70 bg-gradient-to-b from-stone-300/40 to-stone-400/25 dark:from-zinc-950/60 dark:to-black/40"
          />

          {/* SVG compartido con definiciones 3D de resina, relieve e iluminación natural */}
          <svg
            viewBox="0 0 460 465"
            className="relative z-10 w-full h-auto select-none"
            role="img"
            aria-label="Mapa muscular anatómico tridimensional vistas frontal y dorsal"
          >
            <defs>
              {/* Gradientes 3D de resina mate con iluminación superior izquierda */}
              <radialGradient id="resin-neutral" cx="38%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#71717A" />
                <stop offset="48%" stopColor="#3F3F46" />
                <stop offset="100%" stopColor="#18181B" />
              </radialGradient>

              <radialGradient id="resin-high" cx="36%" cy="26%" r="74%">
                <stop offset="0%" stopColor="#DC2626" />
                <stop offset="45%" stopColor="#991B1B" />
                <stop offset="100%" stopColor="#450A0A" />
              </radialGradient>

              <radialGradient id="resin-moderate" cx="36%" cy="26%" r="74%">
                <stop offset="0%" stopColor="#F59E0B" />
                <stop offset="48%" stopColor="#B45309" />
                <stop offset="100%" stopColor="#451A03" />
              </radialGradient>

              <radialGradient id="resin-optimal" cx="36%" cy="26%" r="74%">
                <stop offset="0%" stopColor="#84CC16" />
                <stop offset="48%" stopColor="#4D7C0F" />
                <stop offset="100%" stopColor="#1A2E05" />
              </radialGradient>

              {/* Sombra de contacto en suelo de estudio */}
              <radialGradient id="floor-shadow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#09090B" stopOpacity="0.42" />
                <stop offset="65%" stopColor="#09090B" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
              </radialGradient>

              {/* Relieve e iluminación especular suave sobre resina */}
              <filter id="resin-depth" x="-8%" y="-8%" width="116%" height="116%">
                <feDropShadow dx="1.5" dy="2.5" stdDeviation="2" floodColor="#09090B" floodOpacity="0.35" />
              </filter>
              <filter id="resin-selected-glow" x="-12%" y="-12%" width="124%" height="124%">
                <feDropShadow dx="0" dy="2" stdDeviation="3.5" floodColor="#DC2626" floodOpacity="0.45" />
              </filter>
            </defs>

            {/* Etiquetas discretas superiores */}
            <text
              x="115"
              y="16"
              textAnchor="middle"
              className="fill-zinc-500 dark:fill-zinc-400 font-mono text-[10px] font-semibold tracking-[0.24em]"
            >
              FRONTAL
            </text>
            <text
              x="345"
              y="16"
              textAnchor="middle"
              className="fill-zinc-500 dark:fill-zinc-400 font-mono text-[10px] font-semibold tracking-[0.24em]"
            >
              DORSAL
            </text>

            {/* Sombras de suelo bajo ambos maniquíes */}
            <ellipse cx="115" cy="442" rx="56" ry="11" fill="url(#floor-shadow)" />
            <ellipse cx="345" cy="442" rx="56" ry="11" fill="url(#floor-shadow)" />

            {/* ===================== MANIQUÍ FRONTAL (x: 15..215) ===================== */}
            <g transform="translate(15, 24)">
              {/* Cabeza y cuello esculpidos */}
              <path
                d="M100,8 C111,8 118,17 117,29 C116,40 109,48 100,48 C91,48 84,40 83,29 C82,17 89,8 100,8 Z"
                fill="url(#resin-neutral)"
                stroke="#18181B"
                strokeWidth="0.9"
                filter="url(#resin-depth)"
              />
              <path
                d="M90,46 L110,46 L114,63 L86,63 Z"
                fill="url(#resin-neutral)"
                stroke="#18181B"
                strokeWidth="0.85"
              />
              {/* Clavículas */}
              <path
                d="M72,64 Q86,68 100,66 Q114,68 128,64"
                fill="none"
                stroke="#18181B"
                strokeWidth="1.2"
                strokeOpacity="0.55"
                className="pointer-events-none"
              />
              {/* Hombros (Deltoides) */}
              <path d="M67,64 C52,66 43,78 43,96 L60,100 L68,78 Z" {...renderMuscleAttrs("hombros")} />
              <path d="M133,64 C148,66 157,78 157,96 L140,100 L132,78 Z" {...renderMuscleAttrs("hombros")} />
              {/* Pectorales */}
              <path d="M68,66 L99,67 L99,111 C84,113 70,109 65,98 C62,88 64,74 68,66 Z" {...renderMuscleAttrs("pectoral")} />
              <path d="M132,66 L101,67 L101,111 C116,113 130,109 135,98 C138,88 136,74 132,66 Z" {...renderMuscleAttrs("pectoral")} />
              {/* Bíceps */}
              <path d="M44,98 L60,101 C61,118 59,134 55,146 L41,142 C39,126 40,111 44,98 Z" {...renderMuscleAttrs("biceps")} />
              <path d="M156,98 L140,101 C139,118 141,134 145,146 L159,142 C161,126 160,111 156,98 Z" {...renderMuscleAttrs("biceps")} />
              {/* Antebrazos + manos neutras */}
              <path d="M41,144 L55,147 C54,167 49,187 46,204 L35,200 C35,180 37,161 41,144 Z" {...renderMuscleAttrs("antebrazos")} />
              <path d="M159,144 L145,147 C146,167 151,187 154,204 L165,200 C165,180 163,161 159,144 Z" {...renderMuscleAttrs("antebrazos")} />
              <ellipse cx="39" cy="212" rx="5.5" ry="9" fill="url(#resin-neutral)" stroke="#18181B" strokeWidth="0.8" />
              <ellipse cx="161" cy="212" rx="5.5" ry="9" fill="url(#resin-neutral)" stroke="#18181B" strokeWidth="0.8" />
              {/* Core / Abdomen + líneas anatómicas */}
              <path d="M72,113 L128,113 L124,187 C110,192 90,192 76,187 Z" {...renderMuscleAttrs("core")} />
              <line x1="100" y1="115" x2="100" y2="186" stroke="#18181B" strokeWidth="1" strokeOpacity="0.45" className="pointer-events-none" />
              <path d="M81,131 Q100,134 119,131" fill="none" stroke="#18181B" strokeWidth="0.9" strokeOpacity="0.4" className="pointer-events-none" />
              <path d="M81,150 Q100,153 119,150" fill="none" stroke="#18181B" strokeWidth="0.9" strokeOpacity="0.4" className="pointer-events-none" />
              <path d="M83,169 Q100,172 117,169" fill="none" stroke="#18181B" strokeWidth="0.9" strokeOpacity="0.4" className="pointer-events-none" />
              {/* Cadera / Pelvis */}
              <path d="M75,188 L125,188 L131,210 L100,222 L69,210 Z" fill="url(#resin-neutral)" stroke="#18181B" strokeWidth="0.85" />
              {/* Cuádriceps */}
              <path d="M68,211 L89,219 L87,303 L64,299 C58,270 60,238 68,211 Z" {...renderMuscleAttrs("cuadriceps")} />
              <path d="M132,211 L111,219 L113,303 L136,299 C142,270 140,238 132,211 Z" {...renderMuscleAttrs("cuadriceps")} />
              {/* Aductores */}
              <path d="M89,220 L99,223 L95,294 L87,294 Z" {...renderMuscleAttrs("aductores")} />
              <path d="M111,220 L101,223 L105,294 L113,294 Z" {...renderMuscleAttrs("aductores")} />
              {/* Rodillas neutras */}
              <ellipse cx="76" cy="306" rx="10" ry="7" fill="url(#resin-neutral)" stroke="#18181B" strokeWidth="0.8" />
              <ellipse cx="124" cy="306" rx="10" ry="7" fill="url(#resin-neutral)" stroke="#18181B" strokeWidth="0.8" />
              {/* Tibiales */}
              <path d="M66,313 L86,313 C86,342 84,370 81,394 L68,394 C64,366 64,338 66,313 Z" {...renderMuscleAttrs("tibiales")} />
              <path d="M134,313 L114,313 C114,342 116,370 119,394 L132,394 C136,366 136,338 134,313 Z" {...renderMuscleAttrs("tibiales")} />
              {/* Pies */}
              <path d="M67,395 L82,395 L84,412 C76,415 66,414 63,408 Z" fill="url(#resin-neutral)" stroke="#18181B" strokeWidth="0.85" />
              <path d="M133,395 L118,395 L116,412 C124,415 134,414 137,408 Z" fill="url(#resin-neutral)" stroke="#18181B" strokeWidth="0.85" />
            </g>

            {/* ===================== MANIQUÍ DORSAL (x: 245..445) ===================== */}
            <g transform="translate(245, 24)">
              {/* Cabeza posterior */}
              <path
                d="M100,8 C111,8 118,17 117,29 C116,40 109,48 100,48 C91,48 84,40 83,29 C82,17 89,8 100,8 Z"
                fill="url(#resin-neutral)"
                stroke="#18181B"
                strokeWidth="0.9"
                filter="url(#resin-depth)"
              />
              {/* Trapecio y Espalda Alta */}
              <path d="M87,47 L113,47 L139,75 L100,106 L61,75 Z" {...renderMuscleAttrs("trapecio")} />
              {/* Hombros posteriores */}
              <path d="M61,75 C49,77 43,86 43,97 L60,99 L66,81 Z" {...renderMuscleAttrs("hombros")} />
              <path d="M139,75 C151,77 157,86 157,97 L140,99 L134,81 Z" {...renderMuscleAttrs("hombros")} />
              {/* Dorsal Ancho */}
              <path d="M64,81 L99,107 L99,153 L72,148 C65,127 62,102 64,81 Z" {...renderMuscleAttrs("dorsal")} />
              <path d="M136,81 L101,107 L101,153 L128,148 C135,127 138,102 136,81 Z" {...renderMuscleAttrs("dorsal")} />
              {/* Tríceps */}
              <path d="M43,99 L60,101 C60,119 58,134 55,146 L41,142 C39,126 40,112 43,99 Z" {...renderMuscleAttrs("triceps")} />
              <path d="M157,99 L140,101 C140,119 142,134 145,146 L159,142 C161,126 160,112 157,99 Z" {...renderMuscleAttrs("triceps")} />
              {/* Antebrazos dorsales + manos */}
              <path d="M41,144 L55,147 C54,167 49,187 46,204 L35,200 C35,180 37,161 41,144 Z" {...renderMuscleAttrs("antebrazos")} />
              <path d="M159,144 L145,147 C146,167 151,187 154,204 L165,200 C165,180 163,161 159,144 Z" {...renderMuscleAttrs("antebrazos")} />
              <ellipse cx="39" cy="212" rx="5.5" ry="9" fill="url(#resin-neutral)" stroke="#18181B" strokeWidth="0.8" />
              <ellipse cx="161" cy="212" rx="5.5" ry="9" fill="url(#resin-neutral)" stroke="#18181B" strokeWidth="0.8" />
              {/* Zona Lumbar */}
              <path d="M73,150 L127,150 L124,187 L76,187 Z" {...renderMuscleAttrs("lumbar")} />
              <line x1="100" y1="152" x2="100" y2="186" stroke="#18181B" strokeWidth="1" strokeOpacity="0.45" className="pointer-events-none" />
              {/* Glúteos */}
              <path d="M71,188 L99,188 L99,231 C83,233 69,227 66,214 C64,202 67,194 71,188 Z" {...renderMuscleAttrs("gluteos")} />
              <path d="M129,188 L101,188 L101,231 C117,233 131,227 134,214 C136,202 133,194 129,188 Z" {...renderMuscleAttrs("gluteos")} />
              {/* Isquiosurales */}
              <path d="M67,228 L97,232 L92,302 L65,299 C60,275 62,250 67,228 Z" {...renderMuscleAttrs("isquios")} />
              <path d="M133,228 L103,232 L108,302 L135,299 C140,275 138,250 133,228 Z" {...renderMuscleAttrs("isquios")} />
              {/* Gemelos / Sóleos */}
              <path d="M65,307 L91,307 C92,336 86,366 82,394 L68,394 C60,362 59,332 65,307 Z" {...renderMuscleAttrs("gemelos")} />
              <path d="M135,307 L109,307 C108,336 114,366 118,394 L132,394 C140,362 141,332 135,307 Z" {...renderMuscleAttrs("gemelos")} />
              {/* Pies */}
              <path d="M67,395 L82,395 L84,412 C76,415 66,414 63,408 Z" fill="url(#resin-neutral)" stroke="#18181B" strokeWidth="0.85" />
              <path d="M133,395 L118,395 L116,412 C124,415 134,414 137,408 Z" fill="url(#resin-neutral)" stroke="#18181B" strokeWidth="0.85" />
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
