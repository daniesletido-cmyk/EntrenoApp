"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Activity, TrendingUp, Timer } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { addDays, todayISO } from "@/lib/dates";
import type { SessionRow } from "@/lib/repo/sessions";
import { esEntrenoRealizado } from "@/lib/muscle-load";

export type ProgressTimeframe = "7d" | "30d" | "90d" | "ciclo";

interface FitnessFormCardProps {
  timeframe: ProgressTimeframe;
}

function formatSecToTime(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = Math.round(totalSec % 60);
  if (h > 0) {
    return `${h}h${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatPace(secPerKm: number): string {
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return `${m}:${String(s).padStart(2, "0")} /km`;
}

export function FitnessFormCard({ timeframe }: FitnessFormCardProps) {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const today = useMemo(() => todayISO(), []);

  useEffect(() => {
    const start = addDays(today, -180);
    fetch(`/api/sessions?start=${start}&end=${today}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.sessions)) {
          setSessions(d.sessions);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [today]);

  const { chartData, latestCtl, latestAtl, latestTsb, projections } = useMemo(() => {
    const executed = sessions.filter((s) => esEntrenoRealizado(s, today));
    const loadByDate = new Map<string, number>();

    for (const s of executed) {
      const rpe = s.rpe ?? 5;
      const dur = s.duration_min ?? (s.distance_km ? s.distance_km * 5.5 : 40);
      const load = Math.round(rpe * dur);
      loadByDate.set(s.date, (loadByDate.get(s.date) ?? 0) + load);
    }

    const totalDays = timeframe === "7d" ? 7 : timeframe === "30d" ? 30 : timeframe === "90d" ? 90 : 120;
    const series: { date: string; label: string; fitness: number; fatigue: number; tsb: number }[] = [];

    let ctl = 42;
    let atl = 42;
    const ctlDecay = 1 / 42;
    const atlDecay = 1 / 7;

    // Warm-up 180 días para que CTL/ATL converjan determinísticamente
    for (let offset = -179; offset <= 0; offset++) {
      const d = addDays(today, offset);
      const dayLoad = (loadByDate.get(d) ?? 0) / 8; // escala normalizada UA/día
      ctl = ctl + (dayLoad - ctl) * ctlDecay;
      atl = atl + (dayLoad - atl) * atlDecay;
      const tsb = ctl - atl;

      if (offset > -totalDays) {
        series.push({
          date: d,
          label: d.slice(5),
          fitness: Number(ctl.toFixed(1)),
          fatigue: Number(atl.toFixed(1)),
          tsb: Number(tsb.toFixed(1)),
        });
      }
    }

    // Proyección dinámica 10K / 21K / 42K basada en sesiones reales últimas 4 semanas + VAM (3:59/km = 239s/km)
    const fourWeeksAgo = addDays(today, -28);
    const recentRuns = executed.filter(
      (s) => s.discipline === "carrera" && s.date >= fourWeeksAgo && (s.distance_km ?? 0) > 0 && (s.duration_min ?? 0) > 0
    );
    let base10kPaceSec = 278; // ~4:38/km base realista
    if (recentRuns.length > 0) {
      const avgPaceSec =
        recentRuns.reduce((sum, s) => sum + ((s.duration_min! * 60) / s.distance_km!), 0) /
        recentRuns.length;
      // Ajuste determinista respecto a ritmo medio aeróbico hacia ritmo de competición 10K
      base10kPaceSec = Math.max(245, Math.min(315, Math.round(avgPaceSec * 0.86)));
    }

    const proj = [
      { dist: "10K", km: 10, paceSec: base10kPaceSec },
      { dist: "21K", km: 21.097, paceSec: Math.round(base10kPaceSec * 1.05) },
      { dist: "42K", km: 42.195, paceSec: Math.round(base10kPaceSec * 1.11) },
    ].map((p) => ({
      dist: p.dist,
      pace: formatPace(p.paceSec),
      time: formatSecToTime(p.paceSec * p.km),
    }));

    const last = series[series.length - 1] ?? { fitness: 42, fatigue: 42, tsb: 0 };
    return {
      chartData: series,
      latestCtl: last.fitness,
      latestAtl: last.fatigue,
      latestTsb: last.tsb,
      projections: proj,
    };
  }, [sessions, today, timeframe]);

  if (loading) {
    return (
      <section className="surface p-5 animate-pulse space-y-3">
        <div className="h-5 bg-zinc-100 dark:bg-zinc-800 rounded w-1/3" />
        <div className="h-44 bg-zinc-100 dark:bg-zinc-800 rounded-xl" />
      </section>
    );
  }

  return (
    <section className="surface p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <TrendingUp size={17} className="text-red-600 dark:text-red-400" />
          <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-50">
            Curva de Forma Física (Fitness · Fatiga · TSB)
          </h3>
        </div>
        <span
          className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
            latestTsb >= 0
              ? "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/80"
              : latestTsb >= -15
              ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700"
              : "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/80"
          }`}
        >
          TSB {latestTsb > 0 ? `+${latestTsb}` : latestTsb}
        </span>
      </div>

      {/* 3 KPIs compactos */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800">
          <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Fitness (CTL)
          </div>
          <div className="text-lg font-extrabold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
            {latestCtl}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800">
          <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Fatiga (ATL)
          </div>
          <div className="text-lg font-extrabold font-mono tabular-nums text-red-600 dark:text-red-400 mt-0.5">
            {latestAtl}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800">
          <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Frescura (TSB)
          </div>
          <div className="text-lg font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-0.5">
            {latestTsb > 0 ? `+${latestTsb}` : latestTsb}
          </div>
        </div>
      </div>

      {/* Gráfica vectorial de líneas */}
      <div className="w-full h-48 min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#71717A" strokeOpacity={0.2} />
            <XAxis
              dataKey="label"
              tick={{ fill: "#A1A1AA", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              minTickGap={20}
            />
            <YAxis
              tick={{ fill: "#A1A1AA", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#18181B",
                border: "1px solid #27272A",
                borderRadius: "10px",
                fontSize: "12px",
                color: "#FAFAFA",
              }}
            />
            <ReferenceLine y={0} stroke="#71717A" strokeDasharray="3 3" strokeOpacity={0.4} />
            <Line type="monotone" dataKey="fitness" name="Fitness (CTL)" stroke="#16A34A" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="fatigue" name="Fatiga (ATL)" stroke="#DC2626" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="tsb" name="Frescura (TSB)" stroke="#71717A" strokeWidth={1.5} dot={false} strokeDasharray="4 4" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Proyección Dinámica de Marca (10K / 21K / 42K) */}
      <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            <Timer size={14} className="text-red-600 dark:text-red-400" />
            <span>Proyección Dinámica (4 sem. reales)</span>
          </div>
          <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
            <Activity size={12} /> VAM 3:59/km
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {projections.map((p) => (
            <div
              key={p.dist}
              className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 text-center"
            >
              <div className="text-[11px] font-mono font-bold text-red-600 dark:text-red-400">{p.dist}</div>
              <div className="text-base sm:text-lg font-extrabold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
                {p.time}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">{p.pace}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
