"use client";

import React, { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  BarChart3,
  Calendar,
  Clock,
  Activity,
  Heart,
  Moon,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Award,
  CheckCircle2,
  AlertTriangle,
  Waves,
  Footprints,
  Flame,
  Dumbbell,
  Compass,
  ArrowRight,
  Zap,
  Info,
  ShieldCheck,
  RefreshCw,
  Share2,
} from "lucide-react";
import { WeeklyReportData, DailyReportItem } from "@/lib/weekly-report-generator";

const DISCIPLINE_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  carrera: Footprints,
  natacion: Waves,
  crossfit: Flame,
  gimnasio: Dumbbell,
  caminata: Compass,
  descanso: Moon,
};

const DISCIPLINE_COLORS: Record<string, { text: string; bg: string; border: string }> = {
  carrera: { text: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
  natacion: { text: "text-sky-400", bg: "bg-sky-500/10", border: "border-sky-500/20" },
  crossfit: { text: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  gimnasio: { text: "text-violet-400", bg: "bg-violet-500/10", border: "border-violet-500/20" },
  caminata: { text: "text-teal-400", bg: "bg-teal-500/10", border: "border-teal-500/20" },
  descanso: { text: "text-indigo-400", bg: "bg-indigo-500/10", border: "border-indigo-500/20" },
};

export default function InformeSemanalPage() {
  const [selectedWeek, setSelectedWeek] = useState("2026-10-26"); // Inicia mostrando la semana completada
  const [data, setData] = useState<WeeklyReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  const loadReport = async (week: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/weekly-report?week=${week}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport(selectedWeek);
  }, [selectedWeek]);

  const changeWeek = (direction: -1 | 1) => {
    const current = new Date(selectedWeek);
    current.setDate(current.getDate() + direction * 7);
    const newIso = current.toISOString().split("T")[0];
    setSelectedWeek(newIso);
  };

  return (
    <div className="w-full max-w-5xl mx-auto py-5 sm:py-8 px-3.5 sm:px-6 space-y-6 sm:space-y-8">
      {/* 1. Header con selector de semana y badges */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80">
              Análisis Profesional del Entrenador
            </span>
            {data?.isWeekComplete ? (
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200 flex items-center gap-1">
                <CheckCircle2 size={12} /> Semana 100% Completada
              </span>
            ) : (
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 flex items-center gap-1">
                <Activity size={12} /> Semana en Curso
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight mt-1.5">
            Informe Semanal de Rendimiento
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">
            Balance integral de carga neuromuscular, telemetría de carrera, descanso Zepp y conclusiones tácticas.
          </p>
        </div>

        {/* Selector de semana */}
        <div className="flex items-center gap-2 self-start sm:self-auto bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-1 rounded-2xl shadow-xs">
          <button
            onClick={() => changeWeek(-1)}
            className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
            title="Semana anterior"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="px-3 text-center min-w-[130px]">
            <div className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">Semana</div>
            <div className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-50 font-mono">
              {data ? `${data.weekStart.slice(5)} al ${data.weekEnd.slice(5)}` : selectedWeek}
            </div>
          </div>
          <button
            onClick={() => changeWeek(1)}
            className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
            title="Semana siguiente"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-24 text-center space-y-3">
          <RefreshCw size={28} className="animate-spin text-red-600 mx-auto" />
          <p className="text-sm text-zinc-600 dark:text-zinc-400 font-medium">Analizando métricas de la semana...</p>
        </div>
      ) : data ? (
        <>
          {/* 2. Tarjeta Ejecutiva del Entrenador */}
          <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 sm:p-7 shadow-xs">
            <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-5 border-b border-zinc-200 dark:border-zinc-800 pb-6">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-red-600 flex items-center justify-center text-white font-black text-xl shadow-md shadow-red-500/20 flex-shrink-0">
                  <Award size={28} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-red-700 uppercase tracking-widest">
                      Veredicto del Entrenador
                    </span>
                    <span className="text-zinc-400">·</span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Evaluación Fisiológica</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight mt-0.5">
                    {data.coachWeeklyConclusion.verdictTitle}
                  </h2>
                </div>
              </div>

              {/* Score de Asimilación */}
              <div className="flex items-center gap-3 bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 px-4 py-2.5 rounded-2xl self-stretch md:self-auto justify-between md:justify-start">
                <div>
                  <div className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400">Asimilación Semanal</div>
                  <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 font-mono leading-none mt-0.5">
                    {data.coachWeeklyConclusion.score}<span className="text-xs text-zinc-500 dark:text-zinc-400 font-normal">/100</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/80 flex items-center justify-center text-emerald-800 dark:text-emerald-300 font-bold text-xs">
                  {data.coachWeeklyConclusion.score >= 90 ? "TOP" : "OK"}
                </div>
              </div>
            </div>

            {/* Narrativa del Entrenador */}
            <div className="relative mt-5 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed space-y-4">
              <p>{data.coachWeeklyConclusion.executiveSummary}</p>

              {/* Grid de Puntos Fuertes y Puntos a Vigilar */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/80 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    <Sparkles size={14} /> Puntos Fuertes Conseguidos
                  </div>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                    {data.coachWeeklyConclusion.strengths.map((str, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                        <span>{str}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800/80 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    <AlertTriangle size={14} /> Alertas & Puntos a Vigilar
                  </div>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                    {data.coachWeeklyConclusion.watchOuts.map((w, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-amber-700 dark:text-amber-300 font-bold">•</span>
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Estrategia siguiente */}
              <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 flex items-start gap-2.5">
                <TrendingUp size={16} className="text-purple-700 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-zinc-900 dark:text-zinc-50">Estrategia recomendada: </span>
                  {data.coachWeeklyConclusion.nextWeekStrategy}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Grid de KPIs de Alto Rendimiento */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-medium">Carga Semanal</span>
                <Zap size={15} className="text-amber-500" />
              </div>
              <div className="mt-2">
                <div className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-zinc-50 font-mono">
                  {data.stats.totalLoad}
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 flex items-center gap-1">
                  <span>UA Foster</span>
                  <span className="text-zinc-300">·</span>
                  <span className="text-emerald-700 dark:text-emerald-300 font-semibold">Óptimo</span>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-medium">Volumen Total</span>
                <Footprints size={15} className="text-emerald-600" />
              </div>
              <div className="mt-2">
                <div className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-zinc-50 font-mono">
                  {data.stats.totalKm} <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">km</span>
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {data.stats.totalHours} horas activas
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-medium">Sueño Zepp</span>
                <Moon size={15} className="text-sky-600" />
              </div>
              <div className="mt-2">
                <div className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-zinc-50 font-mono">
                  {data.sleep.avgHours} <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">h/noche</span>
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Score medio: <span className="text-sky-700 dark:text-sky-300 font-bold">{data.sleep.avgScore}/100</span>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-medium">Adherencia al Plan</span>
                <CheckCircle2 size={15} className="text-purple-600" />
              </div>
              <div className="mt-2">
                <div className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-zinc-50 font-mono">
                  {data.stats.compliancePct}%
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {data.stats.completedSessions} de {data.stats.plannedSessions} sesiones
                </div>
              </div>
            </div>
          </div>

          {/* 4. Desglose Ultra Detallado Día a Día */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg sm:text-xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight">
                  Desglose y Conclusiones Día a Día
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Análisis exhaustivo del trabajo ejecutado y veredicto diario individual.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {data.days.map((day) => {
                const Icon = DISCIPLINE_ICONS[day.discipline] || Activity;
                const colors = DISCIPLINE_COLORS[day.discipline] || DISCIPLINE_COLORS.carrera;
                const isRealizada = day.status === "realizada";

                return (
                  <div
                    key={day.id}
                    className="rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs p-4 sm:p-6 space-y-4 hover:border-zinc-300 transition-all duration-150"
                  >
                    {/* Fila superior: Fecha, disciplina, badges y métricas */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3.5">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl ${colors.bg} ${colors.border} border flex items-center justify-center ${colors.text} flex-shrink-0`}>
                          <Icon size={20} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-zinc-900 dark:text-zinc-50 uppercase tracking-wider">
                              {day.dayName} {day.date.slice(5)}
                            </span>
                            <span className="text-zinc-300">·</span>
                            <span className="text-xs text-zinc-500 dark:text-zinc-400 capitalize">{day.discipline}</span>
                            {isRealizada ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80">
                                Completado
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800">
                                Planificado
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-50 mt-0.5">
                            {day.plannedCode || day.discipline}
                          </h4>
                        </div>
                      </div>

                      {/* Métricas del día */}
                      <div className="flex items-center gap-4 text-xs font-mono self-start sm:self-auto">
                        {day.distanceKm ? (
                          <div className="text-right">
                            <div className="text-[10px] text-zinc-500 uppercase font-sans">Distancia</div>
                            <div className="text-zinc-900 dark:text-zinc-50 font-bold">{day.distanceKm.toFixed(2)} km</div>
                          </div>
                        ) : null}
                        {day.durationMin ? (
                          <div className="text-right">
                            <div className="text-[10px] text-zinc-500 uppercase font-sans">Duración</div>
                            <div className="text-zinc-900 dark:text-zinc-50 font-bold">{day.durationMin.toFixed(0)} min</div>
                          </div>
                        ) : null}
                        {day.rpe ? (
                          <div className="text-right">
                            <div className="text-[10px] text-zinc-500 dark:text-zinc-400 uppercase font-sans">RPE</div>
                            <div className="text-amber-700 dark:text-amber-300 font-bold">{day.rpe.toFixed(1)}/10</div>
                          </div>
                        ) : null}
                        {day.load > 0 ? (
                          <div className="text-right">
                            <div className="text-[10px] text-zinc-500 dark:text-zinc-400 uppercase font-sans">Carga</div>
                            <div className="text-emerald-700 dark:text-emerald-300 font-bold">{day.load} UA</div>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Telemetría FIT si está disponible */}
                    {day.fitSummary && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 text-xs font-mono">
                        {day.fitSummary.avgPace && (
                          <div>
                            <span className="text-[10px] text-zinc-500 block font-sans">Ritmo Medio</span>
                            <span className="text-zinc-900 dark:text-zinc-50 font-bold">{day.fitSummary.avgPace}</span>
                          </div>
                        )}
                        {day.fitSummary.avgHr && (
                          <div>
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block font-sans">FC Media / Máx</span>
                            <span className="text-rose-700 font-bold">
                              {day.fitSummary.avgHr} / {day.fitSummary.maxHr ?? "—"} lpm
                            </span>
                          </div>
                        )}
                        {day.fitSummary.elevationGainM !== null && day.fitSummary.elevationGainM !== undefined && (
                          <div>
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block font-sans">Desnivel (+)</span>
                            <span className="text-teal-700 font-bold">+{Math.round(day.fitSummary.elevationGainM)} m</span>
                          </div>
                        )}
                        {day.fitSummary.cadence && (
                          <div>
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block font-sans">Cadencia</span>
                            <span className="text-purple-700 font-bold">{day.fitSummary.cadence} ppm</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* CAJA DESTACADA: Conclusión Diaria del Entrenador */}
                    <div className="p-3.5 sm:p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/80 space-y-2">
                      <div className="flex items-center gap-2">
                        <Sparkles size={14} className="text-emerald-700 dark:text-emerald-300 flex-shrink-0" />
                        <h5 className="text-xs sm:text-sm font-bold text-emerald-950">
                          {day.coachConclusion.title}
                        </h5>
                      </div>
                      <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                        {day.coachConclusion.analysis}
                      </p>
                      <div className="pt-1 text-[11px] sm:text-xs text-emerald-900 font-medium flex items-start gap-1.5">
                        <span className="text-emerald-800 dark:text-emerald-300 font-bold">Clave:</span>
                        <span>{day.coachConclusion.takeaway}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
