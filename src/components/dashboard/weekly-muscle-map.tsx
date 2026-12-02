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
      let fillColor = "#E4E4E7";
      let badgeClass = "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800";

      if (item.stimuliCount === 0 || score <= 0) {
        status = "none";
      } else if (score >= 3.0 || item.stimuliCount >= 4) {
        status = "high";
        statusLabel = "Alta carga · Prioridad Descarga";
        fillColor = "#DC2626";
        badgeClass = "bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800/80";
      } else if (score > 2.0 || item.stimuliCount >= 3) {
        status = "moderate";
        statusLabel = "Fatiga media · Vigilar";
        fillColor = "#F59E0B";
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
    return {
      fill: isNone ? undefined : entry.fillColor,
      strokeWidth: isSelected ? 2.2 : 1.1,
      className: `cursor-pointer transition-all duration-150 hover:opacity-90 ${
        isNone ? "fill-zinc-200 dark:fill-zinc-800" : ""
      } ${
        isSelected
          ? "stroke-zinc-900 dark:stroke-zinc-100"
          : "stroke-zinc-500 dark:stroke-zinc-600"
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
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 border border-zinc-400" />
            Sin carga
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Óptimo
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            Fatiga media
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800/80">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
            Alta carga
          </span>
        </div>
      </div>

      {/* Siluetas Anatómicas SVG (Frontal y Dorsal) + Inspector Lateral */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Figuras SVG */}
        <div className="lg:col-span-7 grid grid-cols-2 gap-3 sm:gap-5 bg-zinc-50/70 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-3 sm:p-5">
          {/* VISTA FRONTAL */}
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
              Frontal
            </span>
            <svg viewBox="0 0 200 420" className="w-full max-w-[175px] h-auto select-none">
              {/* Cabeza y cuello */}
              <circle cx="100" cy="30" r="18" className="fill-zinc-200 stroke-zinc-500 dark:fill-zinc-800 dark:stroke-zinc-600" strokeWidth="1.2" />
              <rect x="90" y="48" width="20" height="14" rx="4" className="fill-zinc-200 stroke-zinc-500 dark:fill-zinc-800 dark:stroke-zinc-600" strokeWidth="1.1" />
              {/* Hombros (Deltoides) */}
              <path d="M68,66 Q50,70 46,92 L62,96 L68,78 Z" {...renderMuscleAttrs("hombros")} />
              <path d="M132,66 Q150,70 154,92 L138,96 L132,78 Z" {...renderMuscleAttrs("hombros")} />
              {/* Pectoral */}
              <path d="M68,66 L99,66 L99,112 L68,108 Q64,88 68,66 Z" {...renderMuscleAttrs("pectoral")} />
              <path d="M132,66 L101,66 L101,112 L132,108 Q136,88 132,66 Z" {...renderMuscleAttrs("pectoral")} />
              {/* Bíceps */}
              <path d="M46,94 L62,98 L58,142 L43,138 Z" {...renderMuscleAttrs("biceps")} />
              <path d="M154,94 L138,98 L142,142 L157,138 Z" {...renderMuscleAttrs("biceps")} />
              {/* Antebrazos */}
              <path d="M43,144 L57,146 L50,198 L38,194 Z" {...renderMuscleAttrs("antebrazos")} />
              <path d="M157,144 L143,146 L150,198 L162,194 Z" {...renderMuscleAttrs("antebrazos")} />
              {/* Core / Abdomen */}
              <rect x="74" y="114" width="52" height="72" rx="10" {...renderMuscleAttrs("core")} />
              <line x1="100" y1="116" x2="100" y2="184" stroke="#71717A" strokeWidth="0.8" strokeOpacity="0.45" className="pointer-events-none" />
              <line x1="76" y1="138" x2="124" y2="138" stroke="#71717A" strokeWidth="0.8" strokeOpacity="0.45" className="pointer-events-none" />
              <line x1="76" y1="160" x2="124" y2="160" stroke="#71717A" strokeWidth="0.8" strokeOpacity="0.45" className="pointer-events-none" />
              {/* Pelvis neutra */}
              <path d="M72,188 L128,188 L122,212 L100,218 L78,212 Z" className="fill-zinc-200 stroke-zinc-500 dark:fill-zinc-800 dark:stroke-zinc-600" strokeWidth="1.1" />
              {/* Cuádriceps */}
              <path d="M68,212 L88,216 L86,298 L64,295 Q60,254 68,212 Z" {...renderMuscleAttrs("cuadriceps")} />
              <path d="M132,212 L112,216 L114,298 L136,295 Q140,254 132,212 Z" {...renderMuscleAttrs("cuadriceps")} />
              {/* Aductores */}
              <path d="M88,218 L99,220 L95,288 L86,288 Z" {...renderMuscleAttrs("aductores")} />
              <path d="M112,218 L101,220 L105,288 L114,288 Z" {...renderMuscleAttrs("aductores")} />
              {/* Tibiales */}
              <path d="M66,306 L86,306 L82,386 L68,386 Z" {...renderMuscleAttrs("tibiales")} />
              <path d="M134,306 L114,306 L118,386 L132,386 Z" {...renderMuscleAttrs("tibiales")} />
              {/* Pies */}
              <ellipse cx="75" cy="396" rx="10" ry="6" className="fill-zinc-200 stroke-zinc-500 dark:fill-zinc-800 dark:stroke-zinc-600" strokeWidth="1" />
              <ellipse cx="125" cy="396" rx="10" ry="6" className="fill-zinc-200 stroke-zinc-500 dark:fill-zinc-800 dark:stroke-zinc-600" strokeWidth="1" />
            </svg>
          </div>

          {/* VISTA DORSAL */}
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
              Dorsal
            </span>
            <svg viewBox="0 0 200 420" className="w-full max-w-[175px] h-auto select-none">
              {/* Cabeza y cuello */}
              <circle cx="100" cy="30" r="18" className="fill-zinc-200 stroke-zinc-500 dark:fill-zinc-800 dark:stroke-zinc-600" strokeWidth="1.2" />
              {/* Trapecio y Espalda Alta */}
              <path d="M86,50 L114,50 L138,76 L100,104 L62,76 Z" {...renderMuscleAttrs("trapecio")} />
              {/* Dorsal Ancho */}
              <path d="M64,82 L99,106 L99,152 L72,146 Z" {...renderMuscleAttrs("dorsal")} />
              <path d="M136,82 L101,106 L101,152 L128,146 Z" {...renderMuscleAttrs("dorsal")} />
              {/* Tríceps */}
              <path d="M46,84 L62,88 L58,142 L43,138 Z" {...renderMuscleAttrs("triceps")} />
              <path d="M154,84 L138,88 L142,142 L157,138 Z" {...renderMuscleAttrs("triceps")} />
              {/* Antebrazos dorsales */}
              <path d="M43,144 L57,146 L50,198 L38,194 Z" {...renderMuscleAttrs("antebrazos")} />
              <path d="M157,144 L143,146 L150,198 L162,194 Z" {...renderMuscleAttrs("antebrazos")} />
              {/* Zona Lumbar */}
              <path d="M74,150 L126,150 L124,186 L76,186 Z" {...renderMuscleAttrs("lumbar")} />
              {/* Glúteos */}
              <path d="M70,188 L99,188 L99,228 L68,224 Q64,205 70,188 Z" {...renderMuscleAttrs("gluteos")} />
              <path d="M130,188 L101,188 L101,228 L132,224 Q136,205 130,188 Z" {...renderMuscleAttrs("gluteos")} />
              {/* Isquiosurales */}
              <path d="M68,230 L96,232 L92,298 L65,295 Z" {...renderMuscleAttrs("isquios")} />
              <path d="M132,230 L104,232 L108,298 L135,295 Z" {...renderMuscleAttrs("isquios")} />
              {/* Gemelos / Sóleos */}
              <path d="M66,306 L90,306 L84,382 L68,382 Q60,340 66,306 Z" {...renderMuscleAttrs("gemelos")} />
              <path d="M134,306 L110,306 L116,382 L132,382 Q140,340 134,306 Z" {...renderMuscleAttrs("gemelos")} />
              {/* Pies */}
              <ellipse cx="75" cy="396" rx="10" ry="6" className="fill-zinc-200 stroke-zinc-500 dark:fill-zinc-800 dark:stroke-zinc-600" strokeWidth="1" />
              <ellipse cx="125" cy="396" rx="10" ry="6" className="fill-zinc-200 stroke-zinc-500 dark:fill-zinc-800 dark:stroke-zinc-600" strokeWidth="1" />
            </svg>
          </div>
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
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                      isSel
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100"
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
