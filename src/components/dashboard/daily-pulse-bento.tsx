"use client";

import { useMemo } from "react";
import { Compass, Moon, Activity, CheckCircle2, Clock, Droplets } from "lucide-react";
import type { DailyReadiness } from "@/lib/readiness";

interface TodaySessionSummary {
  discipline: string;
  status: string;
  distance_km?: number | null;
  duration_min?: number | null;
}

interface SleepSummary {
  hours?: number | null;
  score?: number | null;
  sleep_start?: string | null;
  sleep_end?: string | null;
  hrv_rmssd?: number | null;
  resting_hr?: number | null;
}

interface DailyPulseBentoProps {
  readiness: DailyReadiness | null;
  sleep: SleepSummary | null;
  todaySession: TodaySessionSummary | null;
}

export function DailyPulseBento({ readiness, sleep, todaySession }: DailyPulseBentoProps) {
  const { score, sleepPts, readinessPts, workoutPts, label } = useMemo(() => {
    // 100% determinista: Sueño (35 pts) + Readiness (35 pts) + Cumplimiento Sesión (30 pts)
    const sleepScoreRaw = typeof sleep?.score === "number" ? sleep.score : typeof sleep?.hours === "number" ? Math.min(100, Math.round((sleep.hours / 8) * 100)) : 0;
    const sPts = Math.round((Math.max(0, Math.min(100, sleepScoreRaw)) / 100) * 35);

    const readinessRaw = typeof readiness?.score === "number" ? readiness.score : 0;
    const rPts = Math.round((Math.max(0, Math.min(100, readinessRaw)) / 100) * 35);

    let wPts = 0;
    if (todaySession?.status === "realizada") {
      wPts = 30;
    } else if (todaySession?.discipline === "descanso") {
      wPts = 30;
    } else if (todaySession?.status === "parcial") {
      wPts = 18;
    } else if (todaySession) {
      wPts = 10; // Sesión planificada lista para ejecutar
    }

    const total = Math.max(0, Math.min(100, sPts + rPts + wPts));
    const statusLabel =
      total >= 80 ? "Día Óptimo" : total >= 60 ? "En Objetivo" : total >= 40 ? "En Progreso" : "Recuperación";

    return { score: total, sleepPts: sPts, readinessPts: rPts, workoutPts: wPts, label: statusLabel };
  }, [readiness, sleep, todaySession]);

  // Semi-circle SVG arc (radius 44, circumference ~ 138.23)
  const radius = 44;
  const arcLength = Math.PI * radius;
  const dashOffset = arcLength - (score / 100) * arcLength;
  const gaugeColor =
    score >= 80 ? "var(--color-success)" : score >= 55 ? "var(--color-brand)" : "var(--color-warning)";

  const timelineItems = useMemo(() => {
    const items: Array<{
      id: string;
      time: string;
      title: string;
      detail: string;
      Icon: typeof Moon;
      accent: string;
      bg: string;
    }> = [];

    if (sleep && (sleep.hours || sleep.score)) {
      const timeRange =
        sleep.sleep_start && sleep.sleep_end ? `${sleep.sleep_start} - ${sleep.sleep_end}` : "Madrugada";
      items.push({
        id: "sleep",
        time: timeRange,
        title: "Sueño & Recuperación",
        detail: `${sleep.hours ? `${sleep.hours.toFixed(2)} h` : "--"} · Score ${sleep.score ?? "--"}${sleep.hrv_rmssd ? ` · HRV ${sleep.hrv_rmssd} ms` : ""}`,
        Icon: Moon,
        accent: "var(--color-info)",
        bg: "var(--color-info-bg)",
      });
    }

    if (readiness) {
      items.push({
        id: "readiness",
        time: "08:00",
        title: "Readiness Matutino",
        detail: `${readiness.score}/100 · ${readiness.level || "Estado listo"}`,
        Icon: Activity,
        accent: "var(--color-brand)",
        bg: "var(--color-brand-subtle)",
      });
    }

    if (todaySession) {
      const isDone = todaySession.status === "realizada";
      items.push({
        id: "workout",
        time: isDone ? "Completado" : "Programado",
        title: `Entreno: ${todaySession.discipline.toUpperCase()}`,
        detail: todaySession.distance_km
          ? `${todaySession.distance_km} km · ${todaySession.duration_min ?? "--"} min`
          : `${todaySession.duration_min ?? "--"} min`,
        Icon: isDone ? CheckCircle2 : Clock,
        accent: isDone ? "var(--color-success)" : "var(--color-warning)",
        bg: isDone ? "var(--color-success-bg)" : "var(--color-warning-bg)",
      });
    }

    items.push({
      id: "hydration",
      time: "Todo el día",
      title: "Objetivo Hidratación",
      detail: todaySession?.distance_km && todaySession.distance_km >= 10 ? "2.8 - 3.2 L agua + sales" : "2.2 - 2.5 L agua",
      Icon: Droplets,
      accent: "var(--color-info)",
      bg: "var(--color-info-bg)",
    });

    return items;
  }, [sleep, readiness, todaySession]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Puntaje de Progreso Diario (0-100) */}
      <section
        className="rounded-3xl p-6 flex flex-col justify-between gap-4 transition-colors duration-200"
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: "var(--color-brand-subtle)", color: "var(--color-brand)" }}
            >
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>
                Puntaje de Progreso Diario
              </h3>
              <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                Brújula determinista (0–100)
              </p>
            </div>
          </div>
          <span
            className="text-xs font-semibold px-2.5 py-1 rounded-full"
            style={{ background: "var(--color-surface-raised)", color: gaugeColor }}
          >
            {label}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center py-1">
          <svg viewBox="0 0 110 62" className="w-44 h-24 overflow-visible" aria-label={`Puntaje diario ${score} de 100`}>
            <path
              d="M 11 54 A 44 44 0 0 1 99 54"
              fill="none"
              stroke="var(--color-border)"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M 11 54 A 44 44 0 0 1 99 54"
              fill="none"
              stroke={gaugeColor}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={arcLength}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 200ms ease-out" }}
            />
            <text
              x="55"
              y="50"
              textAnchor="middle"
              className="tabular-nums font-bold"
              style={{ fill: "var(--color-text)", fontSize: "22px" }}
            >
              {score}
            </text>
          </svg>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl p-2" style={{ background: "var(--color-surface-raised)" }}>
            <div className="text-[11px]" style={{ color: "var(--color-text-muted)" }}>Sueño</div>
            <div className="text-xs font-bold tabular-nums" style={{ color: "var(--color-text)" }}>{sleepPts}/35</div>
          </div>
          <div className="rounded-xl p-2" style={{ background: "var(--color-surface-raised)" }}>
            <div className="text-[11px]" style={{ color: "var(--color-text-muted)" }}>Readiness</div>
            <div className="text-xs font-bold tabular-nums" style={{ color: "var(--color-text)" }}>{readinessPts}/35</div>
          </div>
          <div className="rounded-xl p-2" style={{ background: "var(--color-surface-raised)" }}>
            <div className="text-[11px]" style={{ color: "var(--color-text-muted)" }}>Entreno</div>
            <div className="text-xs font-bold tabular-nums" style={{ color: "var(--color-text)" }}>{workoutPts}/30</div>
          </div>
        </div>
      </section>

      {/* 2. Calendario de Registros · Hoy */}
      <section
        className="rounded-3xl p-6 flex flex-col gap-4 transition-colors duration-200"
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>
              Calendario de Registros · Hoy
            </h3>
            <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
              Línea de tiempo real unificada
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {timelineItems.map((item) => {
            const Icon = item.Icon;
            return (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-xl p-2.5"
                style={{ background: "var(--color-surface-raised)" }}
              >
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: item.bg, color: item.accent }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate" style={{ color: "var(--color-text)" }}>
                      {item.title}
                    </span>
                    <span className="text-[11px] tabular-nums shrink-0" style={{ color: "var(--color-text-muted)" }}>
                      {item.time}
                    </span>
                  </div>
                  <p className="text-xs truncate" style={{ color: "var(--color-text-secondary)" }}>
                    {item.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
