"use client";

import React, { useState } from "react";
import Link from "next/link";
import { HelpCircle, X, HeartPulse, Activity, Moon, Thermometer } from "lucide-react";

export interface RecoveryRingProps {
  score: number | null | undefined;
  hrvMs?: number | null;
  restingHr?: number | null;
  sleepHours?: number | null;
  sleepScore?: number | null;
  respRate?: number | null;
  tempDeltaC?: number | null;
  morningBaseScore?: number | null;
  trainingStrainPct?: number | null;
  fatiguePenaltyPct?: number | null;
  strainBreakdown?: { label: string; pct: number }[];
  lastSyncDate?: string | null;
  variant?: "compact" | "full";
  headerExtra?: React.ReactNode;
}

export function getRecoveryZone(score: number) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  if (clamped >= 67) {
    return {
      score: clamped,
      zone: "green" as const,
      ringColor: "#10B981",
      trackColor: "#E4E4E7",
      badgeClass: "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/80",
      textClass: "text-emerald-700 dark:text-emerald-300",
      shortLabel: "Bien recuperado · Listo para esfuerzo alto",
      zoneName: "Verde (67–100%)",
    };
  }
  if (clamped >= 34) {
    return {
      score: clamped,
      zone: "amber" as const,
      ringColor: "#F59E0B",
      trackColor: "#E4E4E7",
      badgeClass: "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/80",
      textClass: "text-amber-700",
      shortLabel: "Nivel estable · Apto para carga moderada",
      zoneName: "Amarillo (34–66%)",
    };
  }
  return {
    score: clamped,
    zone: "red" as const,
    ringColor: "#DC2626",
    trackColor: "#E4E4E7",
    badgeClass: "bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800/80",
    textClass: "text-red-700",
    shortLabel: "Recuperando · Prioriza descanso o sesión suave",
    zoneName: "Rojo (0–33%)",
  };
}

export function RecoveryRing({
  score,
  hrvMs = null,
  restingHr = null,
  sleepHours = null,
  sleepScore = null,
  respRate = null,
  tempDeltaC = null,
  morningBaseScore = null,
  trainingStrainPct = 0,
  fatiguePenaltyPct = 0,
  strainBreakdown = [],
  lastSyncDate = null,
  variant = "compact",
  headerExtra,
}: RecoveryRingProps) {
  const [infoOpen, setInfoOpen] = useState(false);
  const hasScore = typeof score === "number" && Number.isFinite(score);
  const resolvedScore = hasScore ? score : 0;
  const meta = getRecoveryZone(resolvedScore);
  const baseVal = morningBaseScore ?? resolvedScore;
  const strainVal = trainingStrainPct ?? 0;
  const fatigueVal = fatiguePenaltyPct ?? 0;

  if (variant === "compact") {
    const r = 16;
    const c = 2 * Math.PI * r;
    const offset = c - (meta.score / 100) * c;

    return (
      <>
        <button
          type="button"
          onClick={() => setInfoOpen(true)}
          className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full border cursor-pointer transition-opacity hover:opacity-90 ${meta.badgeClass}`}
          title="Ver desglose de Recuperación"
        >
          <div className="relative w-7 h-7 flex items-center justify-center shrink-0">
            <svg className="w-7 h-7 -rotate-90" viewBox="0 0 40 40">
              <circle cx="20" cy="20" r={r} stroke={meta.trackColor} strokeWidth="4" fill="none" />
              <circle
                cx="20"
                cy="20"
                r={r}
                stroke={meta.ringColor}
                strokeWidth="4"
                fill="none"
                strokeDasharray={c}
                strokeDashoffset={offset}
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute text-[9px] font-extrabold font-mono tabular-nums text-zinc-900 dark:text-zinc-50">
              {hasScore ? meta.score : "—"}
            </span>
          </div>
          <div className="flex flex-col leading-none pr-0.5 text-left">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Recuperación</span>
            <span className="text-xs font-extrabold font-mono tabular-nums">{hasScore ? `${meta.score}%` : "—"}</span>
          </div>
        </button>

        {infoOpen && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
            onClick={(e) => {
              if (e.target === e.currentTarget) setInfoOpen(false);
            }}
          >
            <div className="w-full max-w-sm bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-3.5 shadow-xl text-left">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  Desglose de Recuperación ({meta.score}%)
                </h3>
                <button
                  type="button"
                  onClick={() => setInfoOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                  aria-label="Cerrar"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50/70 dark:bg-zinc-800/60 text-xs">
                <div className="px-3.5 py-2.5 flex items-center justify-between">
                  <span className="text-zinc-600 dark:text-zinc-400">Base matutina (Sueño + HRV)</span>
                  <span className="font-mono font-bold text-zinc-900 dark:text-zinc-50">{baseVal}%</span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-zinc-600 dark:text-zinc-400">
                    Desgaste por entrenos hoy
                    {strainBreakdown.length > 0 && (
                      <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                        {strainBreakdown.map((b) => `${b.pct}% por ${b.label}`).join(", ")}
                      </span>
                    )}
                  </span>
                  <span className="font-mono font-bold text-red-600 dark:text-red-400 shrink-0">
                    {strainVal > 0 ? `-${strainVal}%` : "0%"}
                  </span>
                </div>
                {fatigueVal > 0 && (
                  <div className="px-3.5 py-2.5 flex items-center justify-between">
                    <span className="text-zinc-600 dark:text-zinc-400">Fatiga acumulada (3+ días)</span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">-{fatigueVal}%</span>
                  </div>
                )}
                <div className="px-3.5 py-2.5 flex items-center justify-between bg-white dark:bg-zinc-900">
                  <span className="font-bold text-zinc-900 dark:text-zinc-50">Recuperación actual</span>
                  <span className={`font-mono font-extrabold ${meta.textClass}`}>{meta.score}%</span>
                </div>
              </div>

              {lastSyncDate && (
                <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                  Última lectura nocturna: {lastSyncDate}
                </div>
              )}

              <Link
                href="/progreso"
                onClick={() => setInfoOpen(false)}
                className="w-full h-9 rounded-xl bg-zinc-900 dark:bg-zinc-800 hover:bg-zinc-800 dark:hover:bg-zinc-700 text-white text-xs font-semibold inline-flex items-center justify-center no-underline"
              >
                Ver análisis completo en Estado
              </Link>
            </div>
          </div>
        )}
      </>
    );
  }

  // Variant: "full" (para /estado)
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (meta.score / 100) * circumference;

  return (
    <>
      <div className="@container surface p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              1. Recuperación Hoy
            </span>
          </div>
          <button
            type="button"
            onClick={() => setInfoOpen(true)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 px-2 py-1 rounded-lg hover:bg-zinc-100 transition-colors cursor-pointer"
            aria-label="Explicación de rangos de Recuperación"
          >
            <HelpCircle size={15} />
            <span className="hidden sm:inline">Rangos</span>
          </button>
        </div>

        <div className="flex flex-col @[460px]:flex-row @[460px]:items-center gap-4">
          {/* Anillo grande */}
          <div className="flex items-center gap-4">
            <div className="relative w-24 h-24 @[460px]:w-28 @[460px]:h-28 flex items-center justify-center shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 112 112">
                <circle cx="56" cy="56" r={radius} stroke={meta.trackColor} strokeWidth="9" fill="none" />
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  stroke={meta.ringColor}
                  strokeWidth="9"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                  style={{ transition: "stroke-dashoffset 0.6s cubic-bezier(0.16, 1, 0.3, 1)" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-extrabold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 leading-none">
                  {hasScore ? `${meta.score}%` : "—"}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mt-1">
                  Recovery
                </span>
              </div>
            </div>

            <div className="space-y-1.5 @[460px]:hidden min-w-0">
              <span className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full border ${meta.badgeClass}`}>
                {meta.zoneName}
              </span>
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-50 leading-snug">{meta.shortLabel}</p>
            </div>
          </div>

          <div className="flex-1 min-w-0 space-y-3">
            <div className="hidden @[460px]:flex items-center justify-between gap-2.5 flex-wrap">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${meta.badgeClass}`}>
                  {meta.zoneName}
                </span>
                <span className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{meta.shortLabel}</span>
              </div>
              {headerExtra}
            </div>

            {headerExtra && <div className="@[460px]:hidden">{headerExtra}</div>}

            {/* 4 micro-tarjetas nocturnas limpias (2x2 en columnas estrechas, 4 en ancho) */}
            <div className="grid grid-cols-2 @[520px]:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 min-w-0">
                <div className="flex items-center gap-1 text-[10px] font-mono uppercase text-zinc-500 dark:text-zinc-400">
                  <Activity size={11} className="text-zinc-500 dark:text-zinc-400 shrink-0" />
                  <span>HRV</span>
                </div>
                <div className="text-lg font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
                  {hrvMs != null ? `${Math.round(hrvMs)} ms` : "—"}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 min-w-0">
                <div className="flex items-center gap-1 text-[10px] font-mono uppercase text-zinc-500 dark:text-zinc-400">
                  <HeartPulse size={11} className="text-red-600 shrink-0" />
                  <span>FC Reposo</span>
                </div>
                <div className="text-lg font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
                  {restingHr != null ? `${Math.round(restingHr)} lpm` : "—"}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 min-w-0">
                <div className="flex items-center gap-1 text-[10px] font-mono uppercase text-zinc-500">
                  <Moon size={11} className="text-zinc-600 dark:text-zinc-400 shrink-0" />
                  <span>Sueño</span>
                </div>
                <div className="text-lg font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
                  {sleepHours != null ? `${sleepHours.toFixed(1)} h` : "—"}
                  {sleepScore != null && (
                    <span className="text-[10px] font-normal text-zinc-500 dark:text-zinc-400 ml-1">({sleepScore})</span>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 min-w-0">
                <div className="flex items-center gap-1 text-[10px] font-mono uppercase text-zinc-500 dark:text-zinc-400">
                  <Thermometer size={11} className="text-zinc-500 dark:text-zinc-400 shrink-0" />
                  <span>Resp / Temp</span>
                </div>
                <div className="text-lg font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5 truncate">
                  {respRate != null
                    ? `${respRate} rpm`
                    : tempDeltaC != null
                    ? `${tempDeltaC > 0 ? "+" : ""}${tempDeltaC.toFixed(1)}°C`
                    : "Normal"}
                </div>
              </div>
            </div>

            {morningBaseScore != null && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-zinc-600 dark:text-zinc-400 pt-1">
                <span>
                  Base matutina: <strong className="text-zinc-900 dark:text-zinc-100">{baseVal}%</strong>
                </span>
                <span>
                  Desgaste hoy:{" "}
                  <strong className={strainVal > 0 ? "text-red-600 dark:text-red-400" : "text-zinc-900 dark:text-zinc-100"}>
                    {strainVal > 0 ? `-${strainVal}%` : "0%"}
                  </strong>
                  {strainBreakdown.length > 0 && ` (${strainBreakdown.map((b) => `${b.pct}% ${b.label}`).join(", ")})`}
                </span>
                {fatigueVal > 0 && (
                  <span>
                    Fatiga acumulada: <strong className="text-amber-600 dark:text-amber-400">-{fatigueVal}%</strong>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal limpio explicando los 3 rangos */}
      {infoOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInfoOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-4 text-zinc-900 dark:text-zinc-50">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Zonas de Recuperación (0–100%)</h3>
              <button
                type="button"
                onClick={() => setInfoOpen(false)}
                className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 cursor-pointer"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Calculado comparando tu noche (HRV, FC en reposo, rendimiento del sueño y carga reciente) frente a tu línea base.
            </p>
            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/80 text-emerald-900">
                <div className="font-bold">Verde (67% – 100%)</div>
                <div className="mt-0.5">Bien recuperado · Listo para esfuerzo alto o series clave.</div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800/80 text-amber-900">
                <div className="font-bold">Amarillo (34% – 66%)</div>
                <div className="mt-0.5">Nivel estable · Apto para carga aeróbica moderada (R1/R2).</div>
              </div>
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-800/80 text-red-900 dark:text-red-200">
                <div className="font-bold">Rojo (0% – 33%)</div>
                <div className="mt-0.5">Recuperando · Prioriza descanso, movilidad o sesión muy suave.</div>
              </div>
            </div>

            {morningBaseScore != null && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-zinc-600 dark:text-zinc-400 pt-1">
                <span>
                  Base matutina: <strong className="text-zinc-900 dark:text-zinc-100">{baseVal}%</strong>
                </span>
                <span>
                  Desgaste hoy:{" "}
                  <strong className={strainVal > 0 ? "text-red-600 dark:text-red-400" : "text-zinc-900 dark:text-zinc-100"}>
                    {strainVal > 0 ? `-${strainVal}%` : "0%"}
                  </strong>
                  {strainBreakdown.length > 0 && ` (${strainBreakdown.map((b) => `${b.pct}% ${b.label}`).join(", ")})`}
                </span>
                {fatigueVal > 0 && (
                  <span>
                    Fatiga acumulada: <strong className="text-amber-600 dark:text-amber-400">-{fatigueVal}%</strong>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
