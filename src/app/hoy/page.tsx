"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Footprints,
  Dumbbell,
  Waves,
  Flame,
  MoreHorizontal,
  BedDouble,
  UtensilsCrossed,
  CheckCircle2,
  ArrowRight,
  Copy,
  Check,
  Zap,
  Activity,
  RefreshCw,
  CalendarRange,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { ReadinessCard, type ReadinessRecentSession } from "@/components/dashboard/readiness-card";
import { DailyPulseBento } from "@/components/dashboard/daily-pulse-bento";
import { FallbackManualModal } from "@/components/suunto/fallback-manual-modal";
import { todayISO, weekStartOf, weekDates } from "@/lib/dates";
import {
  reconcileSessions,
  reconcileSleep,
  getFastCachedSessions,
  saveLocalWeeklySummary,
  getLocalWeeklySummary,
  saveLocalReadiness,
  getLocalReadiness,
} from "@/lib/client-persistence";
import { mutateWithOfflineSync } from "@/lib/offline-sync";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { copyWorkoutToClipboard } from "@/lib/format-workout";
import type { DailyReadiness } from "@/lib/readiness";
import { parseWorkoutModification } from "@/lib/workout-modifications";
import { WorkoutModificationBanner } from "@/components/workout-modification-banner";
import { WorkoutDetailModal } from "@/components/workout-detail-modal";
import { WorkoutStructuredNotes } from "@/components/workout-structured-notes";
import { SessionFeedbackCard } from "@/components/session-feedback-card";
import { RecoveryRing } from "@/components/recovery-ring";
import { SuuntoPushButton, type SuuntoSyncInfo } from "@/components/suunto-push-button";
import { detectVamZoneForSession } from "@/lib/vam-zones";
import { CalendarAgendaBadge } from "@/components/calendar/calendar-agenda-badge";
import { MultidisciplinaryAdaptationCard } from "@/components/multidisciplinary-adaptation-card";
import { MarathonCompactWidget } from "@/components/dashboard/marathon-compact-widget";
import { PhysioAlertBanner } from "@/components/dashboard/physio-alert-banner";
import { CrossfitButtonWidget } from "@/components/crossfit/crossfit-button-widget";
import { WorkoutShareCardModal } from "@/components/modals/workout-share-card-modal";
import type { AdaptedSessionProposal } from "@/lib/adaptive_scheduler";
import { SubstituteWorkoutModal } from "@/components/modals/substitute-workout-modal";
import { ErrorBoundary } from "@/components/ui/error-boundary";

interface SessionRow {
  id: number;
  date: string;
  discipline: string;
  planned_code: string | null;
  is_long_run: number;
  is_extra?: number;
  status: string;
  rpe: number | null;
  duration_min: number | null;
  distance_km: number | null;
  notes: string | null;
  user_notes?: string | null;
}

interface SleepRow {
  date: string;
  hours: number | null;
  quality: number | null;
  score: number | null;
  resting_hr?: number | null;
  hrv_rmssd?: number | null;
  nap_min?: number | null;
}

const DISCIPLINE_LABEL: Record<string, { label: string; Icon: React.ComponentType<{ size?: number }> }> = {
  carrera: { label: "Carrera", Icon: Footprints },
  gimnasio: { label: "Gimnasio", Icon: Dumbbell },
  natacion: { label: "Natación", Icon: Waves },
  crossfit: { label: "CrossFit", Icon: Dumbbell },
  caminata: { label: "Caminata", Icon: Footprints },
  otro: { label: "Entrenamiento", Icon: MoreHorizontal },
  descanso: { label: "Descanso", Icon: BedDouble },
};

const DAY_NAMES_LONG = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MONTH_NAMES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

function formatDateLabel(iso: string): string {
  const d = new Date(iso + "T00:00:00Z");
  const name = DAY_NAMES_LONG[d.getUTCDay()];
  return `${name.charAt(0).toUpperCase() + name.slice(1)}, ${d.getUTCDate()} de ${MONTH_NAMES[d.getUTCMonth()]}`;
}

export default function HoyPage() {
  const today = todayISO();
  const [selectedDate, setSelectedDate] = useState(today);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [weekSessions, setWeekSessions] = useState<SessionRow[]>(() => {
    return getFastCachedSessions(weekStartOf(today));
  });
  const [suuntoSyncMap, setSuuntoSyncMap] = useState<Record<number, SuuntoSyncInfo>>({});
  const [sleep, setSleep] = useState<SleepRow | null>(null);
  const [readiness, setReadiness] = useState<DailyReadiness | null>(null);
  const [sessionViewTab, setSessionViewTab] = useState<Record<number, "plan" | "adaptacion">>({});
  const [weeklySummary, setWeeklySummary] = useState<{
    distanceKm: number;
    durationMin: number;
    realizadas: number;
    parciales: number;
    planificadas: number;
    sleepHoursAvg: number | null;
    recentSessions?: ReadinessRecentSession[];
  } | null>(null);
  const [weeklyAcwr, setWeeklyAcwr] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [applyingAdjustment, setApplyingAdjustment] = useState(false);
  const [detailSessionId, setDetailSessionId] = useState<number | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [calendarProposal, setCalendarProposal] = useState<AdaptedSessionProposal | null>(null);
  const [calendarVersion, setCalendarVersion] = useState<"express" | "original">("express");
  const [substituteModalSession, setSubstituteModalSession] = useState<SessionRow | null>(null);
  const [shareCardSession, setShareCardSession] = useState<SessionRow | null>(null);
  const [sensoryAdaptation, setSensoryAdaptation] = useState<any | null>(null);
  const toast = useToast();

  const load = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    const currentWeekStart = weekStartOf(today);

    // Si no tenemos sesiones en memoria, hidratar inmediatamente desde caché local
    if (weekSessions.length === 0) {
      const cached = await reconcileSessions([], currentWeekStart);
      if (cached && cached.length > 0) setWeekSessions(cached);
      const cachedSummary = await getLocalWeeklySummary(currentWeekStart);
      if (cachedSummary) setWeeklySummary(cachedSummary);
      const cachedReadiness = await getLocalReadiness(today);
      if (cachedReadiness) setReadiness(cachedReadiness);
    }

    try {
      const t = Date.now();
      if (isManual) {
        await Promise.all([
          fetch(`/api/sync/intervals?days=3&t=${t}`, { cache: "no-store" }).catch(() => null),
          fetch(`/api/sync/sleep?t=${t}`, { cache: "no-store" }).catch(() => null),
        ]);
      }
      const [weekSessionsRes, sleepRes, readinessRes, summaryRes, recRes, adaptiveRes] = await Promise.all([
        fetch(`/api/sessions?week=${currentWeekStart}&t=${t}`, { cache: "no-store" })
          .then((r) => r.json())
          .catch(() => ({ sessions: [] })),
        fetch(`/api/sleep?from=${today}&to=${today}&t=${t}`, { cache: "no-store" })
          .then((r) => r.json())
          .catch(() => ({ logs: [] })),
        fetch(`/api/readiness?date=${today}&t=${t}`, { cache: "no-store" })
          .then((r) => r.json())
          .catch(() => ({ readiness: null })),
        fetch(`/api/summary?week=${currentWeekStart}&t=${t}`, { cache: "no-store" })
          .then((r) => r.json())
          .catch(() => null),
        fetch(`/api/recommendations?week=${currentWeekStart}&t=${t}`, { cache: "no-store" })
          .then((r) => r.json())
          .catch(() => null),
        fetch(`/api/adaptive-plan?week=${currentWeekStart}&t=${t}`, { cache: "no-store" })
          .then((r) => r.json())
          .catch(() => null),
      ]);

      const reconciledWeek = await reconcileSessions(weekSessionsRes?.sessions ?? [], currentWeekStart);
      setWeekSessions(reconciledWeek);
      setSuuntoSyncMap(weekSessionsRes?.suuntoSyncMap ?? {});

      if (readinessRes?.readiness) {
        setReadiness(readinessRes.readiness);
        saveLocalReadiness(today, readinessRes.readiness);
      } else {
        const cachedR = await getLocalReadiness(today);
        if (cachedR) setReadiness(cachedR);
      }

      if (summaryRes) {
        setWeeklySummary(summaryRes);
        saveLocalWeeklySummary(currentWeekStart, summaryRes);
      } else {
        const cachedS = await getLocalWeeklySummary(currentWeekStart);
        if (cachedS) setWeeklySummary(cachedS);
      }

      if (recRes && typeof recRes.acwr === "number") setWeeklyAcwr(recRes.acwr);
      if (adaptiveRes?.latestSensoryAdaptation) {
        setSensoryAdaptation(adaptiveRes.latestSensoryAdaptation);
      } else {
        setSensoryAdaptation(null);
      }

      const sleepLogs: SleepRow[] = sleepRes?.logs ?? sleepRes?.sleepLogs ?? [];
      const reconciledSleep = await reconcileSleep(sleepLogs as never, today, today);
      setSleep((reconciledSleep.find((l) => l.date === today) as never) ?? null);
    } catch {
      // En caso de corte de red, recuperar todo desde IndexedDB
      const fallbackSessions = await reconcileSessions([], currentWeekStart);
      if (fallbackSessions.length > 0) setWeekSessions(fallbackSessions);
      const cachedSummary = await getLocalWeeklySummary(currentWeekStart);
      if (cachedSummary) setWeeklySummary(cachedSummary);
      const cachedReadiness = await getLocalReadiness(today);
      if (cachedReadiness) setReadiness(cachedReadiness);
      const fallbackSleep = await reconcileSleep([], today, today);
      setSleep((fallbackSleep.find((l) => l.date === today) as never) ?? null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [today, weekSessions.length]);

  useEffect(() => {
    load(false);
  }, [load]);

  useEffect(() => {
    function onRefresh() {
      load(true);
    }
    function onVisibility() {
      if (document.visibilityState === "visible") {
        load(false);
      }
    }

    window.addEventListener("entrenoapp:refresh", onRefresh);
    window.addEventListener("entrenoapp:sleep-updated", onRefresh);
    window.addEventListener("focus", onVisibility);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("entrenoapp:refresh", onRefresh);
      window.removeEventListener("entrenoapp:sleep-updated", onRefresh);
      window.removeEventListener("focus", onVisibility);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [load]);

  async function copySession(s: SessionRow) {
    const ok = await copyWorkoutToClipboard({
      date: s.date,
      discipline: s.discipline,
      planned_code: s.planned_code,
      is_long_run: s.is_long_run,
      status: s.status,
      rpe: s.rpe,
      duration_min: s.duration_min,
      distance_km: s.distance_km,
      notes: s.notes,
    });
    if (ok) {
      setCopiedId(s.id);
      toast.push("success", "Entreno copiado");
      setTimeout(() => setCopiedId(null), 2200);
    }
  }

  async function handleApplyAdjustment(sessionId?: number) {
    setApplyingAdjustment(true);
    try {
      const res = await mutateWithOfflineSync({
        url: "/api/readiness/adjust",
        method: "POST",
        body: { date: selectedDate, sessionId },
        description: `Adaptar sesión por Readiness (${selectedDate})`,
      });
      if (res.ok) {
        toast.push(
          "success",
          res.offline
            ? "Adaptación guardada en local · Se sincronizará al conectar"
            : "Sesión adaptada correctamente"
        );
        load(false);
      } else {
        toast.push("error", res.error ?? "No se pudo adaptar");
      }
    } finally {
      setApplyingAdjustment(false);
    }
  }

  async function handleRevertAdjustment(sessionId: number) {
    setApplyingAdjustment(true);
    try {
      const res = await mutateWithOfflineSync({
        url: "/api/readiness/adjust",
        method: "POST",
        body: { date: selectedDate, sessionId, action: "revert" },
        description: `Restaurar sesión original (${selectedDate})`,
      });
      if (res.ok) {
        toast.push(
          "success",
          res.offline
            ? "Restauración guardada en local · Se sincronizará al conectar"
            : "Plan original restaurado"
        );
        load(false);
      } else {
        toast.push("error", res.error ?? "No se pudo restaurar");
      }
    } finally {
      setApplyingAdjustment(false);
    }
  }

  const weekDays = weekDates(weekStartOf(today));
  const daySessions = weekSessions.filter((s) => s.date === selectedDate && s.discipline !== "descanso");

  if (loading) {
    return (
      <div className="space-y-4">
        <PageHeader title="Hoy" description={formatDateLabel(selectedDate)} />
        <HoySkeleton />
      </div>
    );
  }

  return (
    <div className="w-full max-w-none mx-auto space-y-4">
      {/* Cabecera mínima (Móvil + Escritorio): Día actual + Anillo compacto en móvil */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight">
            {selectedDate === today ? "Hoy" : "Plan del día"}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
            {formatDateLabel(selectedDate)}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="lg:hidden">
            <RecoveryRing
              score={readiness?.score ?? null}
              morningBaseScore={(readiness as any)?.stats?.morningBaseScore ?? null}
              trainingStrainPct={(readiness as any)?.stats?.trainingStrainPct ?? 0}
              fatiguePenaltyPct={(readiness as any)?.stats?.fatiguePenaltyPct ?? 0}
              strainBreakdown={(readiness as any)?.stats?.strainBreakdown ?? []}
              lastSyncDate={(readiness as any)?.stats?.lastSyncDate ?? null}
              variant="compact"
            />
          </div>
          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn btn-ghost btn-icon harbiz-press"
            aria-label="Actualizar"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Contenido principal: 1 columna en móvil, 2 columnas equilibradas en PC (8/12 Sesión + 4/12 Panel Lateral) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna Izquierda (lg:col-span-8): Tira semanal L-D + Tarjeta de Sesión */}
        <div className="lg:col-span-8 min-w-0 space-y-4">
          {/* 1. Selector de día de la semana (L M X J V S D) */}
          <section className="surface p-3.5 sm:p-4">
            <div className="snap-carousel gap-2 text-center">
              {weekDays.map((dIso, idx) => {
                const isSelected = dIso === selectedDate;
                const isDayToday = dIso === today;
                const dayNum = parseInt(dIso.slice(8), 10);
                const letters = ["L", "M", "X", "J", "V", "S", "D"];
                const daySession = weekSessions.find((s) => s.date === dIso && s.discipline !== "descanso");
                const isCompleted = daySession && (daySession.status === "realizada" || daySession.status === "parcial");

                return (
                  <button
                    key={dIso}
                    type="button"
                    onClick={() => setSelectedDate(dIso)}
                    className="snap-item flex-1 min-w-[40px] min-h-[64px] flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-colors duration-150 harbiz-press cursor-pointer"
                    style={{
                      background: isSelected
                        ? "var(--color-brand)"
                        : "var(--color-surface-raised)",
                      border: isSelected
                        ? "1px solid var(--color-brand)"
                        : isDayToday
                        ? "1.5px solid var(--color-brand)"
                        : "1px solid var(--color-border)",
                      color: isSelected ? "#ffffff" : "var(--color-text)",
                    }}
                  >
                    <span
                      className="text-xs font-semibold uppercase"
                      style={{
                        color: isSelected ? "rgba(255,255,255,0.85)" : "var(--color-text-muted)",
                      }}
                    >
                      {letters[idx]}
                    </span>
                    <span className="text-base font-bold mt-0.5 tabular-nums leading-none">
                      {dayNum}
                    </span>
                    <span
                      className="w-1.5 h-1.5 rounded-full mt-2"
                      style={{
                        background: isSelected
                          ? "#ffffff"
                          : isCompleted
                          ? "var(--color-success)"
                          : daySession
                          ? "var(--color-brand)"
                          : "transparent",
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Sesión Programada del Día */}
          {daySessions.length === 0 ? (
            <EmptyState
              icon={<BedDouble size={24} />}
              title="Día de descanso programado"
              description="No hay entrenamientos asignados para este día. Aprovecha para recuperar."
              action={
                <Link href="/plan-semanal" className="btn btn-secondary">
                  Gestionar plan semanal
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
          {daySessions.map((s) => {
            const isAdaptedExpress = Boolean(
              calendarProposal &&
              calendarProposal.status === "adapted_express" &&
              calendarVersion === "express" &&
              calendarProposal.originalSession.id === s.id
            );

            const effectiveSession = isAdaptedExpress
              ? {
                  ...s,
                  planned_code: calendarProposal!.adaptedSession.planned_code,
                  duration_min: calendarProposal!.adaptedSession.duration_min,
                  distance_km: calendarProposal!.adaptedSession.distance_km,
                  notes: calendarProposal!.adaptedSession.notes,
                }
              : s;

            const meta = DISCIPLINE_LABEL[s.discipline] ?? DISCIPLINE_LABEL.otro;
            const Icon = meta.Icon;
            const modInfo = parseWorkoutModification(s, readiness?.proposedMicroAdjustments, readiness?.score);
            const hasProposal = Boolean(modInfo?.isPendingProposal && modInfo?.adjustedWorkout);
            const currentTab = hasProposal ? (sessionViewTab[s.id] ?? "plan") : "plan";
            const isViewingAdaptation = hasProposal && currentTab === "adaptacion" && modInfo?.adjustedWorkout;

            const displaySession = isViewingAdaptation
              ? {
                  ...effectiveSession,
                  discipline: modInfo!.adjustedWorkout!.discipline || effectiveSession.discipline,
                  planned_code: modInfo!.adjustedWorkout!.title || modInfo!.adjustedPlan || effectiveSession.planned_code,
                  distance_km: modInfo!.adjustedWorkout!.distanceKm ?? effectiveSession.distance_km,
                  duration_min: modInfo!.adjustedWorkout!.durationMin ?? effectiveSession.duration_min,
                  rpe: modInfo!.adjustedWorkout!.rpe ?? effectiveSession.rpe,
                  notes: modInfo!.adjustedWorkout!.structure || effectiveSession.notes,
                }
              : effectiveSession;

            const isCompleted = s.status === "realizada";
            const vamZone = displaySession.discipline === "carrera" ? detectVamZoneForSession(displaySession) : null;

            const cleanNotes = displaySession.notes
              ? displaySession.notes
                  .split("\n")
                  .filter(
                    (line) =>
                      !line.includes("[Ajuste inteligente]") &&
                      !line.includes("- Enfoque Psicológico & Tip Mental:")
                  )
                  .join("\n")
                  .trim()
              : "";

            return (
              <section key={s.id} className="surface p-5 sm:p-6 space-y-5 animate-in">
                {/* Selector segmentado 2 pestañas cuando hay propuesta de adaptación (nunca 2 tarjetas apiladas) */}
                {hasProposal && (
                  <div className="space-y-3">
                    <div className="w-full grid grid-cols-2 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl gap-1 border border-zinc-200 dark:border-zinc-800">
                      <button
                        type="button"
                        onClick={() => setSessionViewTab((prev) => ({ ...prev, [s.id]: "plan" }))}
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer truncate ${
                          currentTab === "plan"
                            ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 shadow-2xs border border-zinc-200 dark:border-zinc-800"
                            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
                        }`}
                      >
                        Plan Hoy
                      </button>
                      <button
                        type="button"
                        onClick={() => setSessionViewTab((prev) => ({ ...prev, [s.id]: "adaptacion" }))}
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 truncate ${
                          currentTab === "adaptacion"
                            ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 shadow-2xs border border-zinc-200 dark:border-zinc-800"
                            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            (readiness?.score ?? 100) < 34 ? "bg-red-600" : "bg-amber-500"
                          }`}
                        />
                        <span className="truncate">
                          Adaptar · {readiness?.score ?? "—"}%
                        </span>
                      </button>
                    </div>

                    {isViewingAdaptation && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800/80 text-xs">
                        <div className="text-amber-950 dark:text-amber-200 font-medium leading-snug">
                          <strong className="font-bold">Motivo:</strong> Recuperación {readiness?.score ?? "—"}% · {modInfo!.reason}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleApplyAdjustment(s.id)}
                          disabled={applyingAdjustment}
                          className="h-8 px-3.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                        >
                          <Check size={13} />
                          <span>{applyingAdjustment ? "Aplicando..." : "Aplicar adaptación"}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Franja compacta si ya se aplicó una adaptación */}
                {!hasProposal && modInfo?.isModified && (
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/80 text-xs text-emerald-900">
                    <span className="font-semibold truncate">
                      Adaptación aplicada · {modInfo.headline}
                    </span>
                    {modInfo.canRevert && (
                      <button
                        type="button"
                        onClick={() => handleRevertAdjustment(s.id)}
                        disabled={applyingAdjustment}
                        className="text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:underline shrink-0 cursor-pointer"
                      >
                        Revertir
                      </button>
                    )}
                  </div>
                )}

                {/* Cabecera limpia de la sesión + iconos discretos arriba a la derecha */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
                      style={{
                        background: isCompleted ? "var(--color-success-bg)" : "var(--color-brand-subtle)",
                        color: isCompleted ? "var(--color-success)" : "var(--color-brand)",
                      }}
                    >
                      <Icon size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={isCompleted ? "badge badge-success" : "badge badge-brand"}>
                          {isCompleted ? "Completado" : meta.label}
                        </span>
                        {isViewingAdaptation && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 text-[11px] font-bold">
                            Vista previa adaptación
                          </span>
                        )}
                        {isAdaptedExpress && (
                          <span className="badge badge-warning flex items-center gap-1">
                            <Zap size={10} />
                            Express
                          </span>
                        )}
                      </div>
                      <h2
                        className="text-base sm:text-xl font-bold tracking-tight mt-1 leading-snug break-words"
                        style={{ color: "var(--color-text)" }}
                      >
                        {displaySession.planned_code || meta.label}
                      </h2>
                    </div>
                  </div>

                  {/* Dos iconos discretos arriba a la derecha: Copiar y Ver detalle */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => copySession(displaySession)}
                      className="w-10 h-10 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 flex items-center justify-center text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
                      aria-label="Copiar entrenamiento"
                      title="Copiar entrenamiento"
                    >
                      {copiedId === s.id ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailSessionId(s.id)}
                      className="w-10 h-10 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 flex items-center justify-center text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
                      aria-label="Ver detalle y telemetría"
                      title="Ver detalle"
                    >
                      <Activity size={16} />
                    </button>
                  </div>
                </div>

                {/* Franja limpia de métricas clave (Estilo WodLab con divisores 1px) */}
                {(displaySession.distance_km != null || displaySession.duration_min != null || displaySession.rpe != null || displaySession.discipline === "crossfit") && (
                  <div
                    className={`grid grid-cols-2 ${displaySession.discipline === "carrera" ? "sm:grid-cols-4" : "sm:grid-cols-3"} rounded-2xl overflow-hidden`}
                    style={{ background: "var(--color-surface-raised)", border: "1px solid var(--color-border)" }}
                  >
                    {displaySession.discipline === "crossfit" ? (
                      <div className="p-3.5 border-b sm:border-b-0 border-r border-zinc-200/80 dark:border-zinc-800/80">
                        <div className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Modalidad</div>
                        <div className="text-sm font-bold mt-1 truncate" style={{ color: "var(--color-text)" }}>
                          Fuerza + WOD
                        </div>
                      </div>
                    ) : (
                      displaySession.distance_km != null && (
                        <div className="p-3.5 border-b sm:border-b-0 border-r border-zinc-200/80 dark:border-zinc-800/80">
                          <div className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Distancia</div>
                          <div className="text-lg font-bold font-mono tabular-nums mt-0.5" style={{ color: "var(--color-text)" }}>
                            {displaySession.distance_km} <span className="text-xs font-sans font-medium text-zinc-500 dark:text-zinc-400">km</span>
                          </div>
                        </div>
                      )
                    )}
                    {(displaySession.duration_min != null || displaySession.discipline === "crossfit") && (
                      <div className="p-3.5 border-b sm:border-b-0 sm:border-r border-zinc-200/80 dark:border-zinc-800/80">
                        <div className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Duración</div>
                        <div className="text-lg font-bold font-mono tabular-nums mt-0.5" style={{ color: "var(--color-text)" }}>
                          {displaySession.duration_min || 60} <span className="text-xs font-sans font-medium text-zinc-500 dark:text-zinc-400">min</span>
                        </div>
                      </div>
                    )}
                    {displaySession.discipline === "carrera" && (
                      <div className="p-3.5 border-r border-zinc-200/80 dark:border-zinc-800/80">
                        <div className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Ritmo Objetivo</div>
                        <div className="text-sm sm:text-base font-bold font-mono tabular-nums mt-1 truncate" style={{ color: "var(--color-brand)" }}>
                          {(() => {
                            const raw = `${displaySession.planned_code || ""} ${displaySession.notes || ""}`;
                            const mainPart = raw.match(/(?:parte\s*principal|bloque\s*principal)[\s\S]*?(?:vuelta\s*a\s*la\s*calma|$)/i)?.[0] || "";
                            const matchPace = mainPart.match(/(\d:\d{2})\s*[-–]\s*(\d:\d{2})/);
                            if (matchPace) return `${matchPace[1]}–${matchPace[2]}`;
                            if (vamZone) return vamZone.rangeLabel.replace(" min/km", "");
                            return "5:10–5:25";
                          })()}
                          <span className="text-[11px] font-sans font-medium text-zinc-500 dark:text-zinc-400 ml-1">/km</span>
                        </div>
                      </div>
                    )}
                    <div className="p-3.5">
                      <div className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Esfuerzo</div>
                      <div className="text-lg font-bold font-mono tabular-nums mt-0.5" style={{ color: "var(--color-text)" }}>
                        RPE {displaySession.rpe || (`${displaySession.planned_code || ""} ${displaySession.notes || ""}`.match(/RPE\s*(\d+(?:\s*[-–]\s*\d+)?)/i)?.[1]?.replace(/\s+/g, "") || "7-8")}
                      </div>
                    </div>
                  </div>
                )}

                {/* Desglose visual de bloques (barra proporcional + tarjetas border-l-4) */}
                {cleanNotes && (
                  <div className="pt-4" style={{ borderTop: "1px solid var(--color-border)" }}>
                    <WorkoutStructuredNotes
                      notes={cleanNotes}
                      discipline={displaySession.discipline}
                      distanceKm={displaySession.distance_km}
                      durationMin={displaySession.duration_min}
                      compactHoy={true}
                      hideSummaryHeader={true}
                    />
                  </div>
                )}

                {/* Feedback del Entrenador (solo cuando la sesión tiene datos reales) */}
                {isCompleted && (
                  <SessionFeedbackCard
                    session={s}
                    onOpenDetail={(id) => setDetailSessionId(id)}
                    compact={true}
                  />
                )}

                {/* Barra inferior compacta de acciones en 1 fila */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-200/80 dark:border-zinc-800/80">
                  <SuuntoPushButton
                    sessionId={s.id}
                    discipline={displaySession.discipline}
                    status={s.status}
                    sessionDate={s.date}
                    sessionCode={displaySession.planned_code}
                    initialSync={suuntoSyncMap[s.id] ?? null}
                    pillMode={true}
                    isAdaptation={Boolean(isViewingAdaptation || modInfo?.isModified)}
                    overrideSession={
                      isViewingAdaptation
                        ? {
                            planned_code: displaySession.planned_code,
                            notes: displaySession.notes,
                            distance_km: displaySession.distance_km,
                            duration_min: displaySession.duration_min,
                            discipline: displaySession.discipline,
                          }
                        : undefined
                    }
                  />

                  <div className="flex items-center gap-2">
                    <Link
                      href="/registro"
                      className="bg-red-600 text-white hover:bg-red-700 h-9 px-4 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 no-underline transition-colors"
                    >
                      {isCompleted ? <CheckCircle2 size={14} /> : <Zap size={14} />}
                      <span>{isCompleted ? "Ver registro" : "Registrar"}</span>
                    </Link>
                    <button
                      type="button"
                      className="bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 h-9 px-3.5 text-xs font-medium rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      onClick={() => setSubstituteModalSession(s)}
                    >
                      <Footprints size={14} className="text-amber-600" />
                      <span>Cambiar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportModalOpen(true)}
                      className="h-9 w-9 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 text-zinc-600 dark:text-zinc-400 inline-flex items-center justify-center transition-colors cursor-pointer"
                      title="Subir .FIT o .CSV manualmente"
                      aria-label="Subir .FIT"
                    >
                      <UploadCloud size={15} />
                    </button>
                  </div>
                </div>
              </section>
            );
          })}
            </div>
          )}
        </div>

        {/* Columna Derecha Sticky en PC (lg:col-span-4): Recuperación ampliada, Pauta Fisio & Nutrición y Semana */}
        <aside className="hidden lg:flex lg:col-span-4 lg:sticky lg:top-6 min-w-0 flex-col gap-4">
          <RecoveryRing
            variant="full"
            score={readiness?.score ?? null}
            hrvMs={(readiness as any)?.stats?.hrvMs ?? null}
            restingHr={(readiness as any)?.stats?.restingHr ?? null}
            sleepHours={(readiness as any)?.stats?.sleepHours ?? null}
            sleepScore={(readiness as any)?.stats?.sleepScore ?? null}
            respRate={(readiness as any)?.stats?.respRate ?? null}
            morningBaseScore={(readiness as any)?.stats?.morningBaseScore ?? null}
            trainingStrainPct={(readiness as any)?.stats?.trainingStrainPct ?? 0}
            fatiguePenaltyPct={(readiness as any)?.stats?.fatiguePenaltyPct ?? 0}
            strainBreakdown={(readiness as any)?.stats?.strainBreakdown ?? []}
            lastSyncDate={(readiness as any)?.stats?.lastSyncDate ?? null}
          />

          {/* Pauta Fisio & Nutrición abierta en PC */}
          <section className="surface p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Pauta Fisio &amp; Nutrición
              </span>
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                {daySessions[0]?.discipline === "crossfit"
                  ? "Box / Fuerza"
                  : daySessions[0]?.discipline === "natacion"
                  ? "Agua"
                  : daySessions[0]?.discipline === "descanso" || daySessions.length === 0
                  ? "Descarga"
                  : "Carrera"}
              </span>
            </div>

            <div className="space-y-2.5 text-xs leading-relaxed">
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 space-y-1">
                <div className="font-bold text-zinc-900 dark:text-zinc-50">Criterio Fisioterapeuta</div>
                <p className="text-zinc-600 dark:text-zinc-300">
                  {daySessions[0]?.discipline === "crossfit"
                    ? "Prioriza técnica limpia y control lumbar en bisagra de cadera; evita fatigar gemelos y sóleos de cara al volumen de carrera."
                    : daySessions[0]?.discipline === "natacion"
                    ? "Mantén la brazada larga y el rolido fluido para descomprimir la cadena posterior sin impacto articular."
                    : daySessions[0]?.discipline === "descanso" || daySessions.length === 0
                    ? "Día clave de supercompensación: 10 min de movilidad de cadera/tobillo y descarga suave de gemelos."
                    : "Respeta el calentamiento R0 (5:45-5:30 min/km) y no aceleres la parte principal por encima del ritmo objetivo."}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 space-y-1">
                <div className="font-bold text-zinc-900 dark:text-zinc-50">Hidratación &amp; Energía</div>
                <p className="text-zinc-600 dark:text-zinc-300">
                  {daySessions[0]?.discipline === "crossfit"
                    ? "Pre-entreno ligero (plátano o avena + dátiles 60 min antes) y 500 ml de agua con electrolitos; post-entreno rico en proteína y semillas de calabaza o chía."
                    : daySessions[0]?.discipline === "descanso" || daySessions.length === 0
                    ? "Prioriza proteína repartida, verdura y grasas limpias (AOVE, aguacate, semillas de calabaza o girasol)."
                    : "Hidratación previa con electrolitos y recuperación en los 30-45 min posteriores con carbohidratos rápidos (plátano, dátiles) y proteína."}
                </p>
              </div>
            </div>
          </section>

          {/* Resumen rápido semanal */}
          <section className="surface p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Semana en curso
              </span>
              <Link href="/plan-semanal" className="text-xs font-semibold text-red-600 hover:text-red-700 no-underline">
                Ver plan completo
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Completadas
                </div>
                <div className="text-lg font-extrabold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
                  {weekSessions.filter((s) => s.status === "realizada" || s.status === "parcial").length}/
                  {weekSessions.filter((s) => s.discipline !== "descanso").length}
                </div>
              </div>
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Volumen Plan
                </div>
                <div className="text-lg font-extrabold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
                  {Math.round(weekSessions.reduce((acc, s) => acc + (s.distance_km ?? 0), 0) * 10) / 10} km
                </div>
              </div>
            </div>
          </section>
        </aside>
      </div>

      <FallbackManualModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSuccess={() => load(true)}
      />

      {detailSessionId && (
        <WorkoutDetailModal
          sessionId={detailSessionId}
          onClose={() => setDetailSessionId(null)}
        />
      )}

      {substituteModalSession && (
        <SubstituteWorkoutModal
          isOpen={Boolean(substituteModalSession)}
          onClose={() => setSubstituteModalSession(null)}
          date={substituteModalSession.date}
          sessionId={substituteModalSession.id}
          currentDiscipline={substituteModalSession.discipline}
          currentTitle={substituteModalSession.planned_code}
          onSuccess={() => load(false)}
        />
      )}

      <DailyPulseBento
        readiness={readiness}
        sleep={sleep}
        todaySession={weekSessions.find((s) => s.date === today) ?? null}
      />

      {shareCardSession && (
        <WorkoutShareCardModal
          isOpen={Boolean(shareCardSession)}
          onClose={() => setShareCardSession(null)}
          workout={{
            title: shareCardSession.planned_code || "Entrenamiento",
            discipline: shareCardSession.discipline || "carrera",
            date: shareCardSession.date || today,
            distanceKm: shareCardSession.distance_km ?? null,
            durationMin: shareCardSession.duration_min ?? null,
            avgPaceMinKm:
              shareCardSession.distance_km && shareCardSession.duration_min
                ? shareCardSession.duration_min / shareCardSession.distance_km
                : null,
            avgHeartRate: null,
            readinessScore: readiness?.score ?? 88,
            readinessLevel: readiness?.level ?? "Óptimo",
            vamPace: "3:59 min/km",
            rpe: shareCardSession.rpe ?? null,
          }}
        />
      )}
    </div>
  );
}

function HoySkeleton() {
  return (
    <div className="space-y-4 animate-pulse w-full">
      <div className="surface p-4">
        <div className="grid grid-cols-7 gap-2">
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="h-16 rounded-2xl" style={{ background: "var(--color-surface-raised)" }} />
          ))}
        </div>
      </div>
      <div className="surface p-6 space-y-4">
        <div className="h-6 w-2/3 rounded-lg" style={{ background: "var(--color-surface-raised)" }} />
        <div className="h-24 rounded-xl" style={{ background: "var(--color-surface-raised)" }} />
        <div className="h-12 rounded-xl" style={{ background: "var(--color-surface-raised)" }} />
      </div>
    </div>
  );
}
