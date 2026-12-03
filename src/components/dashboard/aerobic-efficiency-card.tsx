"use client";

import { useEffect, useState } from "react";
import {
  Heart,
  TrendingUp,
  TrendingDown,
  Activity,
  Zap,
  Clock,
  ShieldCheck,
  Stethoscope,
  Info,
  ChevronRight,
  Flame,
} from "lucide-react";
import type { AerobicEfficiencySummary } from "@/lib/aerobic-efficiency";

interface AerobicEfficiencyCardProps {
  initialData?: AerobicEfficiencySummary | null;
}

export function AerobicEfficiencyCard({ initialData }: AerobicEfficiencyCardProps) {
  const [data, setData] = useState<AerobicEfficiencySummary | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [showAllSessions, setShowAllSessions] = useState(false);

  useEffect(() => {
    if (!initialData) {
      fetch("/api/aerobic-efficiency")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) setData(d);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [initialData]);

  if (loading) {
    return (
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl animate-pulse space-y-4">
        <div className="h-6 bg-zinc-100 dark:bg-zinc-800 rounded w-1/3"></div>
        <div className="h-20 bg-zinc-100 dark:bg-zinc-800 rounded"></div>
      </div>
    );
  }

  if (!data) return null;

  const isImproving = data.trend === "improving";
  const isFatigued = data.trend === "fatigued";
  const visibleSessions = showAllSessions ? data.sessions : data.sessions.slice(0, 4);

  return (
    <section
      id="eficiencia-aerobica"
      className="bg-white dark:bg-zinc-900 p-4 sm:p-6 rounded-2xl space-y-5 border border-zinc-200 dark:border-zinc-800"
    >
      {/* Cabecera limpia y directa */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/70 text-red-600 flex items-center justify-center shrink-0">
            <Heart size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px] font-semibold uppercase tracking-wider">
                Métrica Suunto
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  isImproving
                    ? "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/80"
                    : isFatigued
                    ? "bg-red-50 text-red-800 border-red-200 dark:border-red-800/80"
                    : "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/80"
                }`}
              >
                {data.trendLabel}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50 mt-1 leading-snug">
              Eficiencia Aeróbica (EF)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Relación velocidad / pulso medio en rodajes continuos (Últimos {data.analyzedDays} días)
            </p>
          </div>
        </div>

        {/* Indicador de Desacople */}
        <div className="flex items-center sm:flex-col sm:items-end justify-between bg-zinc-50 dark:bg-zinc-800/70 sm:bg-transparent px-3 py-2.5 sm:p-0 rounded-xl border border-zinc-200 dark:border-zinc-800 sm:border-0">
          <div className="sm:text-right">
            <div className="text-2xl font-extrabold font-mono tabular-nums text-zinc-900 dark:text-zinc-50">
              {data.avgDecouplingPct}%
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
              Desacople medio (Pa:HR)
            </div>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] sm:mt-1 font-semibold border ${
              data.decouplingStatus === "optimo"
                ? "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/80"
                : "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/80"
            }`}
          >
            {data.decouplingStatus === "optimo" ? "Óptimo (< 5%)" : "Atención"}
          </span>
        </div>
      </div>

      {/* 3 Tarjetas KPI Luminosas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Métrica 1: Factor de Eficiencia (EF) */}
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200/90 dark:border-zinc-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-2">
            <span>Factor de Eficiencia (EF)</span>
            <Activity size={15} className="text-red-600" />
          </div>
          <div className="text-3xl font-extrabold font-mono tabular-nums text-zinc-900 dark:text-zinc-50">
            {data.currentEF}{" "}
            <span className="text-xs font-normal text-zinc-500">m/min/lpm</span>
          </div>
          <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-1.5 flex items-center gap-1 flex-wrap">
            {isImproving ? (
              <span className="text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-0.5">
                <TrendingUp size={12} /> +{data.deltaPct}%
              </span>
            ) : isFatigued ? (
              <span className="text-red-600 font-semibold flex items-center gap-0.5">
                <TrendingDown size={12} /> {data.deltaPct}%
              </span>
            ) : (
              <span className="text-amber-700 dark:text-amber-300 font-medium">Estable</span>
            )}{" "}
            <span>vs 15 días previos ({data.previousEF})</span>
          </div>
        </div>

        {/* Métrica 2: Ritmo Medio Aeróbico */}
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200/90 dark:border-zinc-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-2">
            <span>Ritmo Medio Aeróbico</span>
            <Clock size={15} className="text-red-600" />
          </div>
          <div className="text-3xl font-extrabold font-mono tabular-nums text-red-600">
            {data.avgPaceRecent}
          </div>
          <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-1.5">
            Zona R1/R2 continua
          </div>
        </div>

        {/* Métrica 3: Pulso Medio Reciente */}
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200/90 dark:border-zinc-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-2">
            <span>Pulso Medio Reciente</span>
            <Heart size={15} className="text-red-600" />
          </div>
          <div className="text-3xl font-extrabold font-mono tabular-nums text-zinc-900 dark:text-zinc-50">
            {data.avgHeartRateRecent}{" "}
            <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">lpm</span>
          </div>
          <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium mt-1.5">
            {isImproving ? "Mismo ritmo con menor pulso" : "FC dentro de rango objetivo"}
          </div>
        </div>
      </div>

      {/* Sesiones Analizadas + Criterio Técnico en 2 columnas en PC */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* Listado Limpio de Sesiones Analizadas */}
      {data.sessions.length > 0 && (
        <div className="space-y-2 min-w-0">
          <div className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider flex items-center justify-between gap-2">
            <span>Sesiones Analizadas ({data.sessions.length})</span>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
              EF = Velocidad (m/min) ÷ FC
            </span>
          </div>
          <div className="divide-y divide-zinc-200/80 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-900 overflow-hidden">
            {visibleSessions.map((s) => (
              <div
                key={s.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-zinc-900 dark:text-zinc-50 truncate">
                    {s.plannedCode}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
                    {s.date} · {s.distanceKm} km · {s.paceFormatted} · {s.avgHeartRate} lpm
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono font-bold text-sm text-zinc-900 dark:text-zinc-50">
                    {s.efficiencyFactor} EF
                  </div>
                  <div
                    className={`text-xs font-medium font-mono mt-0.5 ${
                      s.decouplingPct < 5 ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700"
                    }`}
                  >
                    {s.decouplingPct}% desacople
                  </div>
                </div>
              </div>
            ))}
          </div>
          {data.sessions.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAllSessions(!showAllSessions)}
              className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 px-3 py-1.5 rounded-lg hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              {showAllSessions ? "Mostrar menos" : `Ver todas (${data.sessions.length})`}
            </button>
          )}
        </div>
      )}

      {/* Bloque Criterio Técnico Claro (Preparador & Fisioterapeuta) */}
      <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-50 uppercase tracking-wider">
          <ShieldCheck size={15} className="text-red-600" />
          <span>Criterio Técnico (Preparador &amp; Fisioterapeuta)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Preparador Físico */}
          <div className="p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 border-l-4 border-l-red-600 space-y-1">
            <div className="font-bold text-xs text-zinc-900 dark:text-zinc-50 flex items-center gap-1.5">
              <Activity size={13} className="text-red-600" />
              <span>Preparador Físico de Élite</span>
            </div>
            <p className="text-zinc-700 dark:text-zinc-300 text-xs leading-relaxed">
              {data.recommendations.preparador}
            </p>
          </div>

          {/* Fisioterapeuta Deportivo */}
          <div className="p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 border-l-4 border-l-emerald-600 space-y-1">
            <div className="font-bold text-xs text-zinc-900 dark:text-zinc-50 flex items-center gap-1.5">
              <Stethoscope size={13} className="text-emerald-600" />
              <span>Fisioterapeuta Deportivo</span>
            </div>
            <p className="text-zinc-700 dark:text-zinc-300 text-xs leading-relaxed">
              {data.recommendations.fisioterapeuta}
            </p>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
