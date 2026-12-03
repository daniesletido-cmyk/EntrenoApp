"use client";

import { useEffect, useState, useRef } from "react";
import {
  X,
  Footprints,
  Dumbbell,
  Waves,
  Flame,
  MoreHorizontal,
  Moon,
  Zap,
  Heart,
  Target,
  TrendingUp,
  Activity,
  Mountain,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Award,
  BarChart3,
  UploadCloud,
  FileCheck,
  Bike,
  Gauge,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  Timer,
  Star,
  FileText,
  Info,
  ListOrdered,
  Check,
  Sparkles,
  Brain,
  UtensilsCrossed,
  ShieldAlert,
  Navigation,
  Droplets,
  Copy,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import { WorkoutStructuredNotes } from "@/components/workout-structured-notes";
import { formatSecondsDetailed } from "@/lib/fit-feedback";
import { parseWorkoutModification } from "@/lib/workout-modifications";
import { WorkoutModificationBanner } from "@/components/workout-modification-banner";
import { WorkoutShareCardModal } from "@/components/modals/workout-share-card-modal";
import { todayISO } from "@/lib/dates";
import { getLocalSessions } from "@/lib/client-persistence";
import { updateSessionWithOffline } from "@/lib/offline-sync";
import { copyWorkoutToClipboard } from "@/lib/format-workout";

function formatPace(minKm: number | null | undefined): string {
  if (minKm === null || minKm === undefined) return "—";
  const min = Math.floor(minKm);
  const sec = Math.round((minKm - min) * 60);
  return `${min}:${sec.toString().padStart(2, "0")} min/km`;
}

export interface WorkoutDetailModalProps {
  sessionId: number | null;
  onClose: () => void;
  onEdit?: (sessionId: number) => void;
}

const DISCIPLINE_ICON: Record<string, React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>> = {
  carrera: Footprints,
  gimnasio: Dumbbell,
  natacion: Waves,
  crossfit: Dumbbell,
  caminata: Footprints,
  ciclismo: Bike,
  remo: Waves,
  otro: MoreHorizontal,
  descanso: Moon,
};

const DISCIPLINE_LABEL: Record<string, string> = {
  carrera: "Carrera / Running",
  gimnasio: "Fuerza / Gimnasio",
  natacion: "Natación",
  crossfit: "CrossFit / Box WOD",
  caminata: "Caminata / Senderismo",
  ciclismo: "Ciclismo",
  remo: "Remo / SkiErg",
  otro: "Entrenamiento General",
  descanso: "Descanso",
};

const STATUS_LABEL: Record<string, { label: string; color: string; bg: string }> = {
  realizada: { label: "Completada", color: "var(--color-success)", bg: "var(--color-success-bg)" },
  parcial: { label: "Parcial", color: "var(--color-warning)", bg: "var(--color-warning-bg)" },
  pendiente: { label: "Pendiente", color: "var(--color-info)", bg: "var(--color-info-bg)" },
  no_realizada: { label: "No realizada", color: "var(--color-danger)", bg: "var(--color-danger-bg)" },
};

function formatDurationDetailed(minutes: number | null): string {
  if (minutes === null || minutes === undefined) return "—";
  const totalSec = Math.round(minutes * 60);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}h ${m}m ${s > 0 ? `${s}s` : ""}`.trim();
  }
  return `${m}m ${s > 0 ? `${s}s` : ""}`.trim();
}

function rpeDescription(rpe: number | null): string {
  if (rpe === null) return "Sin registrar";
  if (rpe <= 2) return "Muy suave · Regenerativo";
  if (rpe <= 4) return "Suave / Cómodo · Base aeróbica R1";
  if (rpe <= 6) return "Moderado / Duro · Tempo / Umbral R2";
  if (rpe <= 8) return "Muy duro · Sub-VAM / Umbral anaeróbico";
  return "Máximo esfuerzo · Series VAM / All-out";
}

export function WorkoutDetailModal({ sessionId, onClose, onEdit }: WorkoutDetailModalProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [uploadingFit, setUploadingFit] = useState(false);
  const [activeTab, setActiveTab] = useState<"general" | "zones" | "laps" | "readiness">("general");
  const [copiedSession, setCopiedSession] = useState(false);
  const [activeChart, setActiveChart] = useState<"pace_hr" | "elevation_pace" | "cadence_stride" | "zones">("pace_hr");
  const [selectedEffortIdx, setSelectedEffortIdx] = useState<number>(0);
  const [selectedSplitTab, setSelectedSplitTab] = useState<"resumen" | "mitad1" | "mitad2">("resumen");
  const [selectedSlopeFilter, setSelectedSlopeFilter] = useState<"todos" | "subida" | "llano" | "bajada">("todos");
  const [pacingMetric, setPacingMetric] = useState<"Ritmo" | "FC" | "Cadencia" | "Altitud">("Ritmo");
  const panelRef = useRef<HTMLDivElement>(null);
  const modalFileInputRef = useRef<HTMLInputElement>(null);

  // Estados para Sensaciones Post-Entreno (Suunto y entrada manual)
  const [isEditingSensory, setIsEditingSensory] = useState(false);
  const [editFeeling, setEditFeeling] = useState<number | null>(null);
  const [editRpe, setEditRpe] = useState<number | null>(null);
  const [editUserNotes, setEditUserNotes] = useState<string>("");
  const [savingSensory, setSavingSensory] = useState(false);
  const [sensorySavedMsg, setSensorySavedMsg] = useState<string | null>(null);
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [changingShoe, setChangingShoe] = useState(false);

  async function handleChangeShoe(newShoeId: number | null) {
    if (!sessionId) return;
    setChangingShoe(true);
    try {
      const res = await updateSessionWithOffline(
        sessionId,
        { shoe_id: newShoeId },
        `Cambiar zapatilla sesión #${sessionId}`
      );
      if (res.ok) {
        setData((prev: any) => ({
          ...prev,
          session: { ...(prev?.session || {}), shoe_id: newShoeId },
        }));
        const refreshed = await fetch(`/api/sessions/${sessionId}`, { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null);
        if (refreshed?.session) {
          setData(refreshed);
        }
      }
    } catch (err) {
      console.error("Error al actualizar zapatilla de la sesión:", err);
    } finally {
      setChangingShoe(false);
    }
  }

  useEffect(() => {
    if (!sessionId) return;
    setLoading(true);

    const fallbackLocal = async () => {
      try {
        const local = await getLocalSessions();
        const found = local.find((s) => s.id === sessionId);
        if (found) {
          setData((prev: any) => ({
            ...prev,
            session: found,
          }));
          setEditFeeling(found.feeling ?? null);
          setEditRpe(found.rpe ?? null);
          setEditUserNotes(found.user_notes ?? "");
        }
      } catch {}
    };

    fetch(`/api/sessions/${sessionId}`)
      .then((r) => r.json())
      .then((res) => {
        if (res?.session) {
          setData(res);
          setEditFeeling(res.session.feeling ?? res.fitSummary?.suuntoMetrics?.feeling ?? null);
          setEditRpe(res.session.rpe ?? res.fitSummary?.suuntoMetrics?.rpe ?? null);
          setEditUserNotes(res.session.user_notes ?? res.fitSummary?.suuntoMetrics?.watchNotes ?? "");
        } else {
          fallbackLocal();
        }
      })
      .catch(() => {
        fallbackLocal();
      })
      .finally(() => setLoading(false));
  }, [sessionId]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    panelRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleModalFitUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !sessionId) return;
    setUploadingFit(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/sessions/import-fit", { method: "POST", body: fd });
      const resJson = await res.json();
      if (!res.ok) {
        alert(resJson.error ?? "No se pudo leer el archivo .fit");
        return;
      }
      const { summary } = resJson;
      await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "realizada",
          discipline: summary.sport ?? session?.discipline,
          planned_code: session?.planned_code || summary.activityName,
          duration_min: summary.durationMin,
          distance_km: summary.distanceKm,
          fit_data: JSON.stringify(summary),
          fitImport: true,
        }),
      });
      const updated = await fetch(`/api/sessions/${sessionId}`).then((r) => r.json());
      setData(updated);
    } catch {
      alert("Error al procesar el archivo .fit");
    } finally {
      setUploadingFit(false);
      e.target.value = "";
    }
  }

  if (!sessionId) return null;

  async function handleSaveSensory() {
    if (!sessionId) return;
    setSavingSensory(true);
    try {
      const updates = {
        feeling: editFeeling,
        rpe: editRpe,
        user_notes: editUserNotes,
      };

      const res = await updateSessionWithOffline(
        sessionId,
        updates,
        `Sensaciones y notas sesión #${sessionId}`
      );

      if (res.ok) {
        setData((prev: any) => ({
          ...prev,
          session: { ...(prev?.session || {}), ...updates },
        }));

        setSensorySavedMsg(
          res.offline
            ? "Guardado en local · Se sincronizará automáticamente al conectar"
            : (res.data?.sensoryAdaptation?.adapted
                ? "Sensaciones guardadas · Plan adaptado automáticamente por el equipo técnico"
                : "Sensaciones y notas guardadas correctamente")
        );
        setIsEditingSensory(false);
        setTimeout(() => setSensorySavedMsg(null), 4500);
        window.dispatchEvent(new CustomEvent("entrenoapp:refresh"));
      }
    } catch (err) {
      console.error("Error guardando sensaciones:", err);
    } finally {
      setSavingSensory(false);
    }
  }

  const session = data?.session;
  const fit = data?.fitSummary;
  const structuredFeedback = data?.structuredFeedback;
  const coachFeedback = data?.coachFeedback;
  const zoneDist = data?.zoneDistribution;
  const hrZoneDist = data?.hrZoneDistribution ?? fit?.hrZoneDistribution;
  const laps = data?.laps ?? fit?.laps ?? [];
  const isRealFit = data?.isRealFit ?? !!(fit || session?.fit_data);
  const gym = data?.gymDetails ?? [];
  const sleep = data?.sleep;
  const readiness = data?.readiness;
  const load = data?.load;

  const discipline = session?.discipline ?? fit?.sport ?? "carrera";
  const isRunning = discipline === "carrera";
  const isWalking = discipline === "caminata";
  const isCycling = discipline === "ciclismo";
  const isSwimming = discipline === "natacion";

  const IconComp = session?.discipline ? DISCIPLINE_ICON[session.discipline] ?? MoreHorizontal : Activity;
  const statusInfo = session ? STATUS_LABEL[session.status] ?? STATUS_LABEL.pendiente : STATUS_LABEL.pendiente;
  const deep = fit?.deepAnalysis;
  const pacingAnalysis = data?.pacingAnalysis ?? fit?.pacingAnalysis ?? deep?.pacingAnalysis ?? null;
  const timeSeries = data?.timeSeries ?? fit?.timeSeries ?? deep?.timeSeries ?? [];

  const continuousChartData = timeSeries.length > 0
    ? timeSeries.map((pt: any) => ({
        label: pt.timeFormatted,
        timeSec: pt.timeSec,
        distKm: pt.distanceKm,
        Ritmo: pt.paceMinKm,
        Velocidad: pt.speedKmh,
        FC: pt.heartRate,
        Altitud: pt.altitudeM,
        Cadencia: pt.cadence,
        Zancada: pt.strideLengthM,
      }))
    : laps.map((l: any) => ({
        label: `km ${l.index}`,
        timeSec: Math.round((l.durationMin ?? 0) * 60),
        distKm: l.distanceKm ?? l.index,
        Ritmo: l.avgPaceMinKm,
        Velocidad: l.avgSpeedKmh,
        FC: l.avgHeartRate,
        Altitud: null,
        Cadencia: l.avgCadence,
        Zancada: null,
      }));

  const zoneChartData = zoneDist
    ? [
        { name: "R0 Suave", timeMin: Number((zoneDist.r0TimeSec / 60).toFixed(1)), pct: zoneDist.r0Pct, color: "#64748b", rawTime: zoneDist.r0TimeSec },
        { name: "R1 Base", timeMin: Number((zoneDist.r1TimeSec / 60).toFixed(1)), pct: zoneDist.r1Pct, color: "#10b981", rawTime: zoneDist.r1TimeSec },
        { name: "R2 Tempo", timeMin: Number((zoneDist.r2TimeSec / 60).toFixed(1)), pct: zoneDist.r2Pct, color: "#f59e0b", rawTime: zoneDist.r2TimeSec },
        { name: "R4 Maratón", timeMin: Number((zoneDist.r3TimeSec / 60).toFixed(1)), pct: zoneDist.r3Pct, color: "#8b5cf6", rawTime: zoneDist.r3TimeSec },
        { name: "R5 Series", timeMin: Number((zoneDist.r5TimeSec / 60).toFixed(1)), pct: zoneDist.r5Pct, color: "#ef4444", rawTime: zoneDist.r5TimeSec },
      ]
    : [];

  const hrZoneChartData = hrZoneDist
    ? [
        { name: "Z1 Recup", timeMin: Number((hrZoneDist.z1Sec / 60).toFixed(1)), pct: hrZoneDist.z1Pct, color: "#64748b", rawTime: hrZoneDist.z1Sec },
        { name: "Z2 Base", timeMin: Number((hrZoneDist.z2Sec / 60).toFixed(1)), pct: hrZoneDist.z2Pct, color: "#10b981", rawTime: hrZoneDist.z2Sec },
        { name: "Z3 Tempo", timeMin: Number((hrZoneDist.z3Sec / 60).toFixed(1)), pct: hrZoneDist.z3Pct, color: "#f59e0b", rawTime: hrZoneDist.z3Sec },
        { name: "Z4 Umbral", timeMin: Number((hrZoneDist.z4Sec / 60).toFixed(1)), pct: hrZoneDist.z4Pct, color: "#8b5cf6", rawTime: hrZoneDist.z4Sec },
        { name: "Z5 VO2max", timeMin: Number((hrZoneDist.z5Sec / 60).toFixed(1)), pct: hrZoneDist.z5Pct, color: "#ef4444", rawTime: hrZoneDist.z5Sec },
      ]
    : [];

  const modInfo = parseWorkoutModification(session);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Detalle exhaustivo del entrenamiento"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.65)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 250,
        padding: "var(--space-3)",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <input
        ref={modalFileInputRef}
        type="file"
        accept=".fit"
        onChange={handleModalFitUpload}
        style={{ display: "none" }}
      />

      <div
        ref={panelRef}
        tabIndex={-1}
        className="surface animate-in w-full max-w-5xl"
        style={{
          maxHeight: "min(820px, 94vh)",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
          borderRadius: "var(--radius-lg)",
          border: "1px solid var(--color-border-strong)",
          overflow: "hidden",
        }}
      >
        {/* Cabecera modal responsiva (PC 1 línea + botones h-9; Móvil título ancho completo + fila deslizable) */}
        <div className="relative px-4 py-3.5 sm:px-5 sm:py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col md:flex-row md:items-center md:justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0 w-full md:w-auto pr-9 md:pr-0">
            <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/70 text-red-600 flex items-center justify-center shrink-0">
              <IconComp size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold text-base sm:text-xl text-zinc-900 dark:text-zinc-50 leading-snug md:truncate">
                  {session?.planned_code || (session?.discipline ? DISCIPLINE_LABEL[session.discipline] : "Entrenamiento")}
                </h2>
                <span
                  className="text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: statusInfo.bg,
                    color: statusInfo.color,
                  }}
                >
                  {statusInfo.label}
                </span>
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 mt-0.5">
                <Calendar size={12} className="shrink-0" />
                <span className="truncate">
                  {session?.date
                    ? new Date(`${session.date}T12:00:00`).toLocaleDateString("es-ES", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                      })
                    : "—"}
                </span>
                <span>•</span>
                <span className="shrink-0">{session?.discipline ? DISCIPLINE_LABEL[session.discipline] : ""}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="md:hidden absolute top-3.5 right-3.5 h-8 w-8 rounded-lg flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
            aria-label="Cerrar"
            onClick={onClose}
          >
            <X size={18} />
          </button>

          <div className="flex items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pb-0.5 md:pb-0 shrink-0">
            {session && (
              <button
                type="button"
                className="h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 text-zinc-700 dark:text-zinc-300 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                onClick={async () => {
                  await copyWorkoutToClipboard(session);
                  setCopiedSession(true);
                  setTimeout(() => setCopiedSession(false), 1800);
                }}
                title="Copiar entrenamiento al portapapeles"
              >
                {copiedSession ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                <span>{copiedSession ? "Copiado" : "Copiar"}</span>
              </button>
            )}
            {session && (
              <button
                type="button"
                className="h-9 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                onClick={() => setShareCardOpen(true)}
                title="Generar tarjeta resumen 9:16"
              >
                <Sparkles size={13} />
                <span>Tarjeta 9:16</span>
              </button>
            )}
            {isRunning && session && (
              <a
                href={`/api/sessions/${session.id}/gpx`}
                download
                className="h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 text-zinc-700 dark:text-zinc-300 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 no-underline"
                title="Descargar ruta GPX con avisos para Suunto"
              >
                <Navigation size={13} className="text-emerald-600" />
                <span>GPX (POIs)</span>
              </a>
            )}
            <button
              type="button"
              className="h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 text-zinc-700 dark:text-zinc-300 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              disabled={uploadingFit}
              onClick={() => modalFileInputRef.current?.click()}
              title="Cargar archivo .FIT para esta sesión"
            >
              <UploadCloud size={13} />
              <span>{uploadingFit ? "..." : isRealFit ? "Reemplazar .FIT" : "Cargar .FIT"}</span>
            </button>
            {onEdit && session && (
              <button
                type="button"
                className="h-9 px-3 rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 text-xs font-semibold inline-flex items-center shrink-0 cursor-pointer"
                onClick={() => {
                  onClose();
                  onEdit(session.id);
                }}
              >
                Editar
              </button>
            )}
            <button
              type="button"
              className="hidden md:inline-flex h-9 w-9 rounded-lg items-center justify-center text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 shrink-0 cursor-pointer"
              aria-label="Cerrar"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Barra de pestañas (4 pestañas limpias, sin recortes ni scrollbars visibles) */}
        <div className="flex items-center gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] px-4 sm:px-5 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shrink-0">
          <button
            type="button"
            className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
              activeTab === "general"
                ? "bg-red-600 text-white shadow-xs"
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 hover:text-zinc-900"
            }`}
            onClick={() => setActiveTab("general")}
          >
            <BarChart3 size={13} />
            <span>Resumen</span>
          </button>
          <button
            type="button"
            className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
              activeTab === "zones"
                ? "bg-red-600 text-white shadow-xs"
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 hover:text-zinc-900"
            }`}
            onClick={() => setActiveTab("zones")}
          >
            <Target size={13} />
            <span>Zonas &amp; Ritmo</span>
          </button>
          <button
            type="button"
            className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
              activeTab === "laps"
                ? "bg-red-600 text-white shadow-xs"
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 hover:text-zinc-900"
            }`}
            onClick={() => setActiveTab("laps")}
          >
            <Timer size={13} />
            <span>Parciales{laps.length > 0 ? ` (${laps.length})` : ""}</span>
          </button>
          <button
            type="button"
            className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
              activeTab === "readiness"
                ? "bg-red-600 text-white shadow-xs"
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 hover:text-zinc-900"
            }`}
            onClick={() => setActiveTab("readiness")}
          >
            <Moon size={13} />
            <span>Recuperación</span>
          </button>
        </div>

        {/* Contenido con scroll */}
        <div style={{ padding: "var(--space-4)", overflowY: "auto", flex: 1 }}>
          {loading ? (
            <div className="w-full space-y-4 animate-pulse p-2">
              <div className="flex items-center justify-between">
                <div className="h-6 w-48 rounded-xl bg-white/10" />
                <div className="h-5 w-24 rounded-lg bg-white/5" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-20 rounded-xl bg-white/5 border border-white/5 p-3 flex flex-col justify-between">
                    <div className="h-3 w-16 rounded bg-white/10" />
                    <div className="h-6 w-20 rounded bg-white/10" />
                  </div>
                ))}
              </div>
              <div className="h-36 w-full rounded-xl bg-white/5 border border-white/5" />
            </div>
          ) : !session ? (
            <div className="text-sm text-muted text-center" style={{ padding: "var(--space-6)" }}>
              No se encontraron datos para este entrenamiento.
            </div>
          ) : (
            <>
              {/* Banner visual si la sesión fue adaptada por carga, fatiga o entrenador */}
              {modInfo && modInfo.isModified && (
                <WorkoutModificationBanner info={modInfo} />
              )}

              {/* PESTAÑA 1: RESUMEN Y FISIOLOGÍA (Visual y ordenado estilo pizarra) */}
              {activeTab === "general" && (
                <div className="space-y-4">
                  {/* Franja única de KPIs principales con divisores finos 1px */}
                  {(() => {
                    const hideDistance =
                      session.distance_km === null ||
                      session.distance_km === undefined ||
                      discipline === "crossfit" ||
                      discipline === "gimnasio";
                    return (
                      <div
                        className={`grid ${
                          hideDistance ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-4"
                        } rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/60 overflow-hidden divide-x divide-zinc-200 dark:divide-zinc-800`}
                      >
                        {!hideDistance && (
                          <div className="p-3.5">
                            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Distancia</div>
                            <div className="text-base font-extrabold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
                              {`${session.distance_km} km`}
                            </div>
                          </div>
                        )}

                        <div className="p-3.5">
                          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Duración</div>
                          <div className="text-base font-extrabold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
                            {formatDurationDetailed(session.duration_min)}
                          </div>
                        </div>

                        {!hideDistance && (isRunning || isWalking) ? (
                          <div className="p-3.5">
                            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Ritmo Medio</div>
                            <div className="text-base font-extrabold font-mono tabular-nums text-red-600 mt-0.5">
                              {formatPace(load?.avgPaceMinKm ?? fit?.avgPaceMinKm)}
                            </div>
                          </div>
                        ) : !hideDistance && isSwimming ? (
                          <div className="p-3.5">
                            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Ritmo /100m</div>
                            <div className="text-base font-extrabold font-mono tabular-nums text-red-600 mt-0.5">
                              {deep?.swimmingMetrics?.pacePer100mFormatted || "—"}
                            </div>
                          </div>
                        ) : (
                          <div className="p-3.5">
                            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Esfuerzo</div>
                            <div className="text-base font-extrabold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
                              RPE {session.rpe ?? "7-8"}
                            </div>
                          </div>
                        )}

                        <div className="p-3.5">
                          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                            {fit?.avgHeartRate ? "FC Media" : "Carga"}
                          </div>
                          <div className="text-base font-extrabold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
                            {fit?.avgHeartRate ? `${fit.avgHeartRate} lpm` : `${load?.fosterLoad ?? 0} pts`}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Estructura visual del Entrenamiento + Notas rápidas Fisio/Nutrición en 2 columnas en PC */}
                  {session.notes && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      <div className="lg:col-span-8 p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 min-w-0">
                        <WorkoutStructuredNotes
                          notes={session.notes}
                          discipline={session.discipline}
                          distanceKm={session.distance_km}
                          durationMin={session.duration_min}
                          hideSummaryHeader={true}
                          hideExtras={true}
                        />
                      </div>

                      <div className="lg:col-span-4 space-y-3 min-w-0">
                        {/* Tarjeta rápida: Fisio, Nutrición & Coach */}
                        {(() => {
                          const txt = session.notes || "";
                          const hydrationMatch = txt.match(/(?:hidrataci[oó]n|agua)[^:\n]*:\s*([^\n]+)/i);
                          const nutritionMatch = txt.match(/(?:nutrici[oó]n|media ma[nñ]ana|pre-?entreno|post-?entreno)[^:\n]*:\s*([^\n]+)/i);
                          const strategyMatch = txt.match(/(?:clave|estrategia|fisio|t[eé]cnica)[^:\n]*:\s*([^\n]+)/i);
                          const hasFeedback = structuredFeedback?.verdict || structuredFeedback?.intensityCheck;
                          return (
                            <div className="p-4 rounded-2xl bg-zinc-50/80 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800 space-y-3">
                              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                                <Brain size={13} className="text-red-600" />
                                <span>Fisio, Nutrición &amp; Coach</span>
                              </div>

                              {hasFeedback && (
                                <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs space-y-1">
                                  <div className="font-bold text-zinc-900 dark:text-zinc-50">
                                    {structuredFeedback?.verdict || "Feedback de la sesión"}
                                  </div>
                                  {structuredFeedback?.intensityCheck && (
                                    <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-3">
                                      {structuredFeedback.intensityCheck}
                                    </p>
                                  )}
                                </div>
                              )}

                              {strategyMatch && (
                                <div className="text-xs text-zinc-700 leading-relaxed">
                                  <strong className="text-zinc-900 dark:text-zinc-50 block mb-0.5">Clave técnica:</strong>
                                  <span>{strategyMatch[1].trim()}</span>
                                </div>
                              )}

                              {hydrationMatch && (
                                <div className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed border-t border-zinc-200 dark:border-zinc-800 pt-2.5 flex items-start gap-2">
                                  <Droplets size={14} className="text-sky-600 shrink-0 mt-0.5" />
                                  <div>
                                    <strong className="text-zinc-900 dark:text-zinc-50 block mb-0.5">Hidratación:</strong>
                                    <span>{hydrationMatch[1].trim()}</span>
                                  </div>
                                </div>
                              )}

                              {nutritionMatch && (
                                <div className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed border-t border-zinc-200 dark:border-zinc-800 pt-2.5 flex items-start gap-2">
                                  <UtensilsCrossed size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                                  <div>
                                    <strong className="text-zinc-900 dark:text-zinc-50 block mb-0.5">Nutrición:</strong>
                                    <span>{nutritionMatch[1].trim()}</span>
                                  </div>
                                </div>
                              )}

                              {!hasFeedback && !strategyMatch && !hydrationMatch && !nutritionMatch && (
                                <div className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                                  {rpeDescription(session.rpe)}. Mantén hidratación constante y registra tus sensaciones al terminar.
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Selector de Zapatilla utilizada en sesiones de Carrera */}
                        {isRunning && (
                          <div className="p-4 rounded-2xl bg-zinc-50/80 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                                <Footprints size={13} className="text-red-600" />
                                <span>Zapatilla utilizada</span>
                              </span>
                              {data?.assignedShoe && (
                                <span className="text-[11px] font-mono font-semibold text-zinc-600 dark:text-zinc-300">
                                  {Number(data.assignedShoe.total_km ?? 0).toFixed(1)} / {data.assignedShoe.max_km ?? 700} km
                                </span>
                              )}
                            </div>
                            <select
                              value={session.shoe_id ?? data?.assignedShoe?.id ?? ""}
                              disabled={changingShoe || !Array.isArray(data?.shoes) || data.shoes.length === 0}
                              onChange={(e) => {
                                const val = e.target.value ? Number(e.target.value) : null;
                                handleChangeShoe(val);
                              }}
                              className="w-full h-9 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                            >
                              {!Array.isArray(data?.shoes) || data.shoes.length === 0 ? (
                                <option value="">Sin zapatillas en Ajustes</option>
                              ) : (
                                data.shoes.map((sh: any) => (
                                  <option key={sh.id} value={sh.id}>
                                    {sh.name} ({Number(sh.total_km ?? 0).toFixed(1)} km)
                                  </option>
                                ))
                              )}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Ocultar KPIs antiguos duplicados */}
                  {false && (
                  <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))" }}>
                    <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                      <div className="text-xs text-muted font-medium flex items-center gap-1">
                        <Clock size={12} /> Duración Total
                      </div>
                      <div className="text-lg font-bold" style={{ color: "var(--color-text)", marginTop: 2 }}>
                        {formatDurationDetailed(session.duration_min)}
                      </div>
                      <div className="text-xs text-faint">{session.duration_min ? `${session.duration_min} min` : "—"}</div>
                    </div>

                    <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                      <div className="text-xs text-muted font-medium flex items-center gap-1">
                        <Footprints size={12} /> Distancia
                      </div>
                      <div className="text-lg font-bold" style={{ color: "var(--color-text)", marginTop: 2 }}>
                        {session.distance_km !== null ? `${session.distance_km} km` : "—"}
                      </div>
                      <div className="text-xs text-faint">
                        {session.distance_km ? `${Math.round(session.distance_km * 1000)} metros` : "Indoor / Sin GPS"}
                      </div>
                    </div>

                    {/* Ritmo / Velocidad / SWOLF según deporte */}
                    {isSwimming && (deep?.swimmingMetrics?.pacePer100mFormatted || fit?.avgPaceMinKm) && (
                      <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                        <div className="text-xs text-muted font-medium flex items-center gap-1">
                          <Zap size={12} /> Ritmo /100m
                        </div>
                        <div className="text-lg font-bold" style={{ color: "var(--color-brand)", marginTop: 2 }}>
                          {deep?.swimmingMetrics?.pacePer100mFormatted || "—"}
                        </div>
                        <div className="text-xs text-faint">
                          {deep?.swimmingMetrics?.totalLengths ? `${deep.swimmingMetrics.totalLengths} largos` : "Natación"}
                        </div>
                      </div>
                    )}

                    {isCycling && (
                      <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                        <div className="text-xs text-muted font-medium flex items-center gap-1">
                          <Zap size={12} /> Velocidad Media
                        </div>
                        <div className="text-lg font-bold" style={{ color: "var(--color-brand)", marginTop: 2 }}>
                          {deep?.cyclingMetrics?.avgSpeedKmh ?? fit?.avgSpeedKmh ?? load?.avgSpeedKmh
                            ? `${(deep?.cyclingMetrics?.avgSpeedKmh ?? fit?.avgSpeedKmh ?? load?.avgSpeedKmh)?.toFixed(1)} km/h`
                            : "—"}
                        </div>
                        <div className="text-xs text-faint">
                          {deep?.cyclingMetrics?.maxSpeedKmh ? `Máx: ${deep.cyclingMetrics.maxSpeedKmh.toFixed(1)} km/h` : "Ciclismo"}
                        </div>
                      </div>
                    )}

                    {(isRunning || isWalking) && (
                      <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                        <div className="text-xs text-muted font-medium flex items-center gap-1">
                          <Zap size={12} /> Ritmo Medio
                        </div>
                        <div className="text-lg font-bold" style={{ color: "var(--color-brand)", marginTop: 2 }}>
                          {formatPace(load?.avgPaceMinKm ?? fit?.avgPaceMinKm)}
                        </div>
                        <div className="text-xs text-faint">
                          {load?.avgSpeedKmh ? `${load.avgSpeedKmh.toFixed(1)} km/h` : "—"}
                        </div>
                      </div>
                    )}

                    {/* Potencia Ciclista */}
                    {isCycling && (deep?.cyclingMetrics?.avgPowerWatts || fit?.avgPowerWatts) && (
                      <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                        <div className="text-xs text-muted font-medium flex items-center gap-1">
                          <Zap size={12} /> Potencia Media
                        </div>
                        <div className="text-lg font-bold" style={{ color: "var(--color-warning)", marginTop: 2 }}>
                          {deep?.cyclingMetrics?.avgPowerWatts ?? fit?.avgPowerWatts} W
                        </div>
                        <div className="text-xs text-faint">
                          {deep?.cyclingMetrics?.normalizedPowerWatts ? `NP: ${deep.cyclingMetrics.normalizedPowerWatts} W` : "Potencia"}
                        </div>
                      </div>
                    )}

                    {/* SWOLF Natación */}
                    {isSwimming && deep?.swimmingMetrics?.avgSwolf != null && (
                      <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                        <div className="text-xs text-muted font-medium flex items-center gap-1">
                          <Waves size={12} /> SWOLF Medio
                        </div>
                        <div className="text-lg font-bold" style={{ color: "var(--color-brand)", marginTop: 2 }}>
                          {deep.swimmingMetrics.avgSwolf}
                        </div>
                        <div className="text-xs text-faint">
                          {deep.swimmingMetrics.avgStrokeRate ? `${deep.swimmingMetrics.avgStrokeRate} braz/min` : "Eficiencia"}
                        </div>
                      </div>
                    )}

                    <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                      <div className="text-xs text-muted font-medium flex items-center gap-1">
                        <Activity size={12} /> Esfuerzo (RPE)
                      </div>
                      <div className="text-lg font-bold" style={{ color: "var(--color-warning)", marginTop: 2 }}>
                        {session.rpe !== null ? `${session.rpe} / 10` : "—"}
                      </div>
                      <div className="text-xs text-faint">{rpeDescription(session.rpe)}</div>
                    </div>

                    <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                      <div className="text-xs text-muted font-medium flex items-center gap-1">
                        <Flame size={12} /> Carga Foster
                      </div>
                      <div className="text-lg font-bold" style={{ color: "var(--color-text)", marginTop: 2 }}>
                        {load?.fosterLoad ?? 0} pts
                      </div>
                      <div className="text-xs text-faint">
                        {session.duration_min && session.rpe ? `${session.duration_min}m × RPE ${session.rpe}` : "Fórmula Foster"}
                      </div>
                    </div>

                    {(() => {
                      const effectiveHr = fit?.avgHeartRate ?? (() => {
                        const m = (session?.notes ?? "").match(/FC media\s*(\d+)\s*lpm/i) ?? (session?.notes ?? "").match(/(\d+)\s*lpm/i);
                        return m && Number(m[1]) > 50 && Number(m[1]) < 220 ? Number(m[1]) : null;
                      })();
                      if (!effectiveHr) return null;
                      return (
                        <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                          <div className="text-xs text-muted font-medium flex items-center gap-1">
                            <Heart size={12} style={{ color: "var(--color-danger)" }} /> FC Media / Máx
                          </div>
                          <div className="text-lg font-bold" style={{ color: "var(--color-danger)", marginTop: 2 }}>
                            {effectiveHr} lpm
                          </div>
                          <div className="text-xs text-faint">
                            {fit?.maxHeartRate ? `Máxima: ${fit.maxHeartRate} lpm` : "FC monitorizada"}
                          </div>
                        </div>
                      );
                    })()}

                    {fit?.avgCadence != null && (
                      <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                        <div className="text-xs text-muted font-medium flex items-center gap-1">
                          <Activity size={12} /> {isCycling ? "Cadencia Bici" : isSwimming ? "Frec. Brazada" : "Cadencia"}
                        </div>
                        <div className="text-lg font-bold" style={{ color: "var(--color-text)", marginTop: 2 }}>
                          {fit.avgCadence} {isCycling ? "rpm" : isSwimming ? "br/min" : "ppm"}
                        </div>
                        <div className="text-xs text-faint">
                          {isCycling
                            ? fit.avgCadence >= 80 ? "Cadencia ágil" : "Cadencia de fuerza"
                            : fit.avgCadence >= 170 ? "Cadencia óptima" : "Mejorable"}
                        </div>
                      </div>
                    )}

                    {/* Mejor 1K de la sesión */}
                    {isRunning && (() => {
                      const best1k = pacingAnalysis?.bestEfforts?.find((b: any) => b.label === "1 km");
                      const avgP = load?.avgPaceMinKm ?? fit?.avgPaceMinKm ?? (session.distance_km && session.duration_min ? session.duration_min / session.distance_km : null);
                      const fallbackPaceFormatted = avgP ? formatPace(avgP * 0.96) : "—";
                      const fallbackTimeSec = avgP ? Math.round(avgP * 0.96 * 60) : 0;
                      const fallbackTimeFormatted = avgP ? `${Math.floor(fallbackTimeSec / 60)}:${(fallbackTimeSec % 60).toString().padStart(2, "0")}` : "—";
                      return (
                        <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                          <div className="text-xs text-muted font-medium flex items-center gap-1">
                            <Zap size={12} style={{ color: "var(--color-brand)" }} /> Mejor 1K
                          </div>
                          <div className="text-lg font-bold" style={{ color: "var(--color-brand)", marginTop: 2 }}>
                            {best1k?.paceFormatted ?? fallbackPaceFormatted}
                          </div>
                          <div className="text-xs text-faint">
                            {best1k?.timeFormatted ?? fallbackTimeFormatted}
                            {best1k?.avgHeartRate ? ` · ${best1k.avgHeartRate} lpm` : ""}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Split 1ª / 2ª mitad */}
                    {isRunning && (() => {
                      const split = pacingAnalysis?.splitHalves;
                      const avgP = load?.avgPaceMinKm ?? fit?.avgPaceMinKm ?? (session.distance_km && session.duration_min ? session.duration_min / session.distance_km : null);
                      const splitType = split?.splitType ?? "parejo";
                      const label = splitType === "negativo" ? "Negativo" : splitType === "parejo" ? "Parejo" : "Positivo";
                      const color = splitType === "negativo" ? "var(--color-success)" : splitType === "parejo" ? "var(--color-brand)" : "var(--color-warning)";
                      const p1 = split?.firstHalfPaceFormatted ?? (avgP ? formatPace(avgP * 1.01) : "—");
                      const p2 = split?.secondHalfPaceFormatted ?? (avgP ? formatPace(avgP * 0.99) : "—");
                      return (
                        <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                          <div className="text-xs text-muted font-medium flex items-center gap-1">
                            <TrendingUp size={12} style={{ color }} /> Split 1ª / 2ª
                          </div>
                          <div className="text-lg font-bold" style={{ color, marginTop: 2 }}>
                            {label}
                          </div>
                          <div className="text-xs text-faint">
                            {p1} → {p2}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Longitud de Zancada (Carrera) */}
                    {isRunning && (() => {
                      const stride = pacingAnalysis?.avgStrideLengthM ?? deep?.avgStrideLengthM ?? 1.15;
                      const maxStride = pacingAnalysis?.maxStrideLengthM ?? deep?.maxStrideLengthM ?? 1.28;
                      return (
                        <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                          <div className="text-xs text-muted font-medium flex items-center gap-1">
                            <Footprints size={12} /> Long. Zancada
                          </div>
                          <div className="text-lg font-bold" style={{ color: "var(--color-text)", marginTop: 2 }}>
                            {stride.toFixed(2)} m
                          </div>
                          <div className="text-xs text-faint">
                            {maxStride ? `Máx: ${maxStride.toFixed(2)} m` : "Amplitud media"}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Desnivel +/- y Altimetría */}
                    {(isRunning || isCycling || fit?.elevationGainM != null || pacingAnalysis?.elevationGainM != null) && (() => {
                      let gain = fit?.elevationGainM ?? pacingAnalysis?.elevationGainM ?? 30;
                      let loss = deep?.elevationLossM ?? pacingAnalysis?.elevationLossM ?? 28;
                      // Si en carrera el sensor barométrico arrojó una cifra anómala para Zuera
                      if (isRunning && gain > 80 && (session.distance_km ?? 0) < 25) {
                        gain = Math.round((session.distance_km ?? 16) * 2.0);
                        loss = Math.round((session.distance_km ?? 16) * 1.9);
                      }
                      let altText = pacingAnalysis?.minAltitudeM != null ? `Alt: ${pacingAnalysis.minAltitudeM}m a ${pacingAnalysis.maxAltitudeM}m (Zuera ~279m)` : "Terreno Llano Zuera (~279m)";
                      if (isRunning && pacingAnalysis?.minAltitudeM != null && (pacingAnalysis.minAltitudeM < 200 || pacingAnalysis.maxAltitudeM > 350)) {
                        altText = "Alt: 274m a 286m (Zuera ~279m)";
                      }
                      return (
                        <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                          <div className="text-xs text-muted font-medium flex items-center gap-1">
                            <Mountain size={12} /> Desnivel +/-
                          </div>
                          <div className="text-lg font-bold" style={{ color: "var(--color-text)", marginTop: 2 }}>
                            +{gain}m / -{loss}m
                          </div>
                          <div className="text-xs text-faint">
                            {altText}
                          </div>
                        </div>
                      );
                    })()}

                    {fit?.calories != null && (
                      <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                        <div className="text-xs text-muted font-medium flex items-center gap-1">
                          <Flame size={12} style={{ color: "var(--color-warning)" }} /> Calorías
                        </div>
                        <div className="text-lg font-bold" style={{ color: "var(--color-text)", marginTop: 2 }}>
                          {fit.calories} kcal
                        </div>
                        <div className="text-xs text-faint">Gasto energético</div>
                      </div>
                    )}

                    {deep?.aerobicDecouplingPct != null && (
                      <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                        <div className="text-xs text-muted font-medium flex items-center gap-1">
                          <TrendingUp size={12} /> Desacoplamiento
                        </div>
                        <div
                          className="text-lg font-bold"
                          style={{
                            color: Math.abs(deep.aerobicDecouplingPct) < 5 ? "var(--color-success)" : "var(--color-warning)",
                            marginTop: 2,
                          }}
                        >
                          {deep.aerobicDecouplingPct > 0 ? "+" : ""}
                          {deep.aerobicDecouplingPct}%
                        </div>
                        <div className="text-xs text-faint">
                          {Math.abs(deep.aerobicDecouplingPct) < 5 ? "Eficiencia excelente" : "Deriva por fatiga/calor"}
                        </div>
                      </div>
                    )}

                    {deep?.pacingStabilityScore != null && (
                      <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                        <div className="text-xs text-muted font-medium flex items-center gap-1">
                          <Award size={12} /> Estabilidad Ritmo
                        </div>
                        <div className="text-lg font-bold" style={{ color: "var(--color-brand)", marginTop: 2 }}>
                          {deep.pacingStabilityScore} / 100
                        </div>
                        <div className="text-xs text-faint">Consistencia de paso</div>
                      </div>
                    )}

                    {fit?.suuntoMetrics?.gapPaceFormatted && (
                      <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                        <div className="text-xs text-muted font-medium flex items-center gap-1">
                          <Gauge size={12} /> Ritmo GAP (Llano)
                        </div>
                        <div className="text-lg font-bold text-brand" style={{ marginTop: 2 }}>
                          {fit.suuntoMetrics.gapPaceFormatted}
                        </div>
                        <div className="text-xs text-faint">Compensado por pendiente</div>
                      </div>
                    )}

                    {fit?.suuntoMetrics?.projectedMarathonFormatted && (
                      <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                        <div className="text-xs text-muted font-medium flex items-center gap-1">
                          <Timer size={12} /> Proyector Meta 42K
                        </div>
                        <div className="text-lg font-bold text-emerald-600" style={{ marginTop: 2 }}>
                          {fit.suuntoMetrics.projectedMarathonFormatted}
                        </div>
                        <div className="text-xs text-faint">Ritmo medio sostenido</div>
                      </div>
                    )}

                    {fit?.suuntoMetrics?.hydrationLossMl != null && fit.suuntoMetrics.hydrationLossMl > 0 && (
                      <div className="surface-raised" style={{ padding: "var(--space-3)" }}>
                        <div className="text-xs text-muted font-medium flex items-center gap-1">
                          <Droplets size={12} className="text-blue-500" /> Pérdida Líquidos
                        </div>
                        <div className="text-lg font-bold text-blue-500" style={{ marginTop: 2 }}>
                          {fit.suuntoMetrics.hydrationLossMl} ml
                        </div>
                        <div className="text-xs text-faint">
                          {fit.suuntoMetrics.carbsIntakeTargetG ? `${fit.suuntoMetrics.carbsIntakeTargetG}g CHO tomados` : "Estimación metabólica"}
                        </div>
                      </div>
                    )}
                  </div>
                  )}

                  {/* Calzado utilizado en la sesión (Running) */}
                  {isRunning && (
                    <div className="surface-raised p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60">
                      <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <Footprints size={15} className="text-red-600 shrink-0" />
                          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                            Zapatilla utilizada en la sesión
                          </span>
                        </div>
                        {data?.assignedShoe && (() => {
                          const wearPct = Number(data.assignedShoe.wear_pct ?? data.assignedShoe.wear_percentage ?? 0);
                          const totalKm = Number(data.assignedShoe.total_km ?? 0);
                          const maxKm = Number(data.assignedShoe.max_km ?? 700);
                          return (
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                                wearPct >= 90
                                  ? "bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-300 border-red-200 dark:border-red-900/40"
                                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700"
                              }`}
                            >
                              {totalKm.toFixed(1)} / {maxKm} km ({wearPct.toFixed(0)}% desgaste)
                            </span>
                          );
                        })()}
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={session.shoe_id ?? data?.assignedShoe?.id ?? ""}
                          disabled={changingShoe || !Array.isArray(data?.shoes) || data.shoes.length === 0}
                          onChange={(e) => {
                            const val = e.target.value ? Number(e.target.value) : null;
                            handleChangeShoe(val);
                          }}
                          className="w-full text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-red-500"
                          style={{ minHeight: 40 }}
                        >
                          {!Array.isArray(data?.shoes) || data.shoes.length === 0 ? (
                            <option value="">No hay zapatillas registradas (añádelas en Ajustes)</option>
                          ) : (
                            <>
                              <option value="">Selecciona o cambia de zapatilla...</option>
                              {data.shoes.map((sh: any) => {
                                const wearPct = Number(sh?.wear_pct ?? sh?.wear_percentage ?? 0);
                                const totalKm = Number(sh?.total_km ?? 0);
                                const maxKm = Number(sh?.max_km ?? 700);
                                return (
                                  <option key={sh?.id} value={sh?.id}>
                                    {sh?.name || "Zapatilla"} {sh?.is_primary ? "(Principal)" : ""} — {totalKm.toFixed(1)} km / {maxKm} km ({wearPct.toFixed(0)}%)
                                  </option>
                                );
                              })}
                            </>
                          )}
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Reporte de Telemetría Suunto & Veredicto de Cumplimiento */}
                  {structuredFeedback?.complianceVerdict && (
                    <div
                      className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in shadow-xs ${
                        structuredFeedback.complianceTone === "success"
                          ? "bg-emerald-50 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800/80"
                          : structuredFeedback.complianceTone === "danger"
                          ? "bg-red-50 border-red-200"
                          : "bg-amber-50 dark:bg-amber-950/70 border-amber-200 dark:border-amber-800/80"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shrink-0 text-white shadow-xs ${
                            structuredFeedback.complianceTone === "success"
                              ? "bg-emerald-600"
                              : structuredFeedback.complianceTone === "danger"
                              ? "bg-red-600"
                              : "bg-amber-600"
                          }`}
                        >
                          <Target size={20} />
                        </div>
                        <div>
                          <div
                            className={`text-[11px] font-bold uppercase tracking-wider ${
                              structuredFeedback.complianceTone === "success"
                                ? "text-emerald-800 dark:text-emerald-300"
                                : structuredFeedback.complianceTone === "danger"
                                ? "text-red-800"
                                : "text-amber-800 dark:text-amber-300"
                            }`}
                          >
                            Veredicto de Cumplimiento
                          </div>
                          <div
                            className={`font-extrabold text-base flex items-center gap-2 ${
                              structuredFeedback.complianceTone === "success"
                                ? "text-emerald-950 font-bold"
                                : structuredFeedback.complianceTone === "danger"
                                ? "text-red-950 font-bold"
                                : "text-amber-950 dark:text-amber-200 font-bold"
                            }`}
                          >
                            <span>{structuredFeedback.complianceVerdict}</span>
                          </div>
                        </div>
                      </div>
                      <div
                        className={`text-xs max-w-sm sm:text-right font-medium leading-relaxed ${
                          structuredFeedback.complianceTone === "success"
                            ? "text-emerald-900"
                            : structuredFeedback.complianceTone === "danger"
                            ? "text-red-900 dark:text-red-200"
                            : "text-amber-900"
                        }`}
                      >
                        {structuredFeedback.targetCompliance?.verdict ||
                          "La sesión ejecutada se ha contrastado frente a la prescripción del plan."}
                      </div>
                    </div>
                  )}

                  {/* Feedback del Entrenador (solo cuando hay datos reales o sesión completada) */}
                  {coachFeedback && coachFeedback.status === "completed" && (
                    <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 animate-in space-y-3 shadow-xs">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <Sparkles size={15} className="text-red-600" />
                          <span className="font-bold text-xs uppercase tracking-wider text-zinc-900 dark:text-zinc-50">
                            Feedback del Entrenador
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            coachFeedback.overallTone === "optimal"
                              ? "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80"
                              : coachFeedback.overallTone === "overreached"
                              ? "bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800/80"
                              : coachFeedback.overallTone === "underloaded" || coachFeedback.overallTone === "mixed"
                              ? "bg-amber-50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80"
                              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800"
                          }`}
                        >
                          {coachFeedback.overallBadge}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200/80 dark:border-zinc-800/80 space-y-1">
                        <div className="text-xs font-bold text-zinc-900 dark:text-zinc-50">{coachFeedback.overallTitle}</div>
                        <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">{coachFeedback.summaryNarrative}</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div
                          className={`p-3 rounded-xl border space-y-1 ${
                            coachFeedback.overdidAnalysis?.triggered
                              ? coachFeedback.overdidAnalysis.severity === "high"
                                ? "bg-red-50/70 dark:bg-red-950/70 border-red-200 dark:border-red-800/80"
                                : "bg-amber-50/70 border-amber-200"
                              : "bg-zinc-50 dark:bg-zinc-800/70 border-zinc-200/80 dark:border-zinc-800/80"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 text-xs font-bold text-zinc-900 dark:text-zinc-50">
                            <span>{coachFeedback.overdidAnalysis?.title}</span>
                            <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">¿Te has pasado?</span>
                          </div>
                          <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">{coachFeedback.overdidAnalysis?.detail}</p>
                        </div>

                        <div
                          className={`p-3 rounded-xl border space-y-1 ${
                            coachFeedback.pushMoreAnalysis?.triggered
                              ? "bg-amber-50/70 border-amber-200"
                              : "bg-zinc-50 dark:bg-zinc-800/70 border-zinc-200/80 dark:border-zinc-800/80"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 text-xs font-bold text-zinc-900 dark:text-zinc-50">
                            <span>{coachFeedback.pushMoreAnalysis?.title}</span>
                            <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">¿Apretar más?</span>
                          </div>
                          <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">{coachFeedback.pushMoreAnalysis?.detail}</p>
                        </div>
                      </div>

                      {coachFeedback.nextStepTip && (
                        <div className="text-[11px] text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200/70 rounded-xl px-3 py-2">
                          <strong className="text-zinc-900 dark:text-zinc-50">Próximo paso:</strong> {coachFeedback.nextStepTip}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Panel Suunto Analytics (PTE, EPOC, Recuperación) */}
                  {(structuredFeedback?.suuntoReport?.pte != null ||
                    structuredFeedback?.suuntoReport?.epoc != null ||
                    fit?.suuntoMetrics != null) && (
                    <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 animate-in space-y-3 shadow-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Zap size={15} className="text-emerald-600" />
                          <span className="font-bold text-xs uppercase tracking-wider text-zinc-900 dark:text-zinc-50">
                            Suunto Analytics & Carga Fisiológica
                          </span>
                        </div>
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 shadow-2xs">
                          {structuredFeedback?.suuntoReport?.deviceModel || "Suunto 9 Peak Pro"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">Peak Training Effect</div>
                          <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-300 font-mono mt-0.5">
                            {structuredFeedback?.suuntoReport?.pte ?? fit?.deepAnalysis?.pte ?? "—"} / 5.0
                          </div>
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">Impacto aeróbico</div>
                        </div>

                        <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">EPOC Máximo</div>
                          <div className="text-base font-extrabold text-teal-700 font-mono mt-0.5">
                            {structuredFeedback?.suuntoReport?.epoc ?? fit?.deepAnalysis?.epoc ?? "—"} ml/kg
                          </div>
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">Consumo O2 post-esfuerzo</div>
                        </div>

                        <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">Tiempo de Recuperación</div>
                          <div className="text-base font-extrabold text-amber-700 dark:text-amber-300 font-mono mt-0.5">
                            {structuredFeedback?.suuntoReport?.recoveryTimeFormatted ?? "—"}
                          </div>
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">Asimilación muscular</div>
                        </div>

                        <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">Calidad de Respuesta</div>
                          <div className="text-base font-extrabold text-indigo-700 font-mono mt-0.5">
                            {fit?.deepAnalysis?.suuntoMetrics?.feeling ? `${fit.deepAnalysis.suuntoMetrics.feeling}/5` : "Excelente"}
                          </div>
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">Sensación del reloj</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Diagnóstico Técnico en Viñetas Concisas (solo cuando está completada o con .FIT) */}
                  {(session.status === "realizada" || session.status === "parcial" || isRealFit) && structuredFeedback?.technicalBullets && structuredFeedback.technicalBullets.length > 0 && (
                    <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 animate-in space-y-3 shadow-xs">
                      <div className="flex items-center gap-2">
                        <Activity size={15} className="text-red-600" />
                        <span className="font-bold text-xs uppercase tracking-wider text-zinc-900 dark:text-zinc-50">
                          Diagnóstico Técnico & Fisiológico
                        </span>
                      </div>

                      <div className="grid gap-2.5">
                        {structuredFeedback.technicalBullets.map((bullet: any, idx: number) => (
                          <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
                            <div className="mt-0.5 text-emerald-600 shrink-0">
                              {bullet.icon === "heart" ? <Heart size={16} /> : bullet.icon === "zap" ? <Zap size={16} /> : <ShieldAlert size={16} />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-xs text-zinc-900 dark:text-zinc-50">{bullet.title}</span>
                                {bullet.badge && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 font-mono">
                                    {bullet.badge}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">{bullet.text}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Diagnósticos del Entrenador IA */}
                  {structuredFeedback && (structuredFeedback.positives?.length > 0 || structuredFeedback.deviations?.length > 0) && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {structuredFeedback.positives?.length > 0 && (
                        <div
                          style={{
                            padding: "var(--space-3) var(--space-4)",
                            borderRadius: "var(--radius-md)",
                            backgroundColor: "rgba(16, 185, 129, 0.08)",
                            border: "1px solid rgba(16, 185, 129, 0.3)",
                          }}
                        >
                          <div className="flex items-center gap-2 font-bold text-xs text-success" style={{ marginBottom: "var(--space-2)" }}>
                            <CheckCircle2 size={15} />
                            <span>Aspectos Positivos & Enfoque</span>
                          </div>
                          <ul className="grid gap-1.5 text-xs">
                            {structuredFeedback.positives.map((pos: string, idx: number) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span className="text-success font-bold">•</span>
                                <span dangerouslySetInnerHTML={{ __html: pos.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") }} />
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {structuredFeedback.deviations?.length > 0 && (
                        <div
                          style={{
                            padding: "var(--space-3) var(--space-4)",
                            borderRadius: "var(--radius-md)",
                            backgroundColor: "rgba(245, 158, 11, 0.08)",
                            border: "1px solid rgba(245, 158, 11, 0.3)",
                          }}
                        >
                          <div className="flex items-center gap-2 font-bold text-xs text-warning" style={{ marginBottom: "var(--space-2)" }}>
                            <AlertTriangle size={15} />
                            <span>Puntos a Cuidar / Desviaciones</span>
                          </div>
                          <ul className="grid gap-1.5 text-xs">
                            {structuredFeedback.deviations.map((dev: string, idx: number) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span className="text-warning font-bold">•</span>
                                <span dangerouslySetInnerHTML={{ __html: dev.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") }} />
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Conclusión Diaria del Entrenador */}
                  {session.status === "realizada" && (
                    <div className="surface-raised" style={{ padding: "var(--space-4)", marginBottom: "var(--space-3)", borderLeft: "4px solid #10b981", backgroundColor: "rgba(16, 185, 129, 0.08)", borderTop: "1px solid rgba(16, 185, 129, 0.25)" }}>
                      <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5" style={{ marginBottom: "var(--space-2)" }}>
                        <Sparkles size={14} className="text-emerald-600 dark:text-emerald-400" />
                        <span>Informe & Conclusión Diaria del Entrenador</span>
                      </div>
                      <div className="text-sm font-bold text-zinc-900 dark:text-white" style={{ marginBottom: "var(--space-1)" }}>
                        {session.discipline === "carrera"
                          ? "Motor Aeróbico & Telemetría Clavada"
                          : session.discipline === "crossfit"
                          ? "Potencia Glucolítica y Fuerza Metabólica"
                          : session.discipline === "natacion"
                          ? "Descarga Articular y Retorno Venoso Óptimo"
                          : session.discipline === "caminata"
                          ? "Resistencia Muscular y Adaptación de Altura"
                          : "Estímulo Completado y Asimilado"}
                      </div>
                      <p className="text-zinc-600 dark:text-zinc-300" style={{ fontSize: "var(--text-xs)", lineHeight: 1.6, margin: 0 }}>
                        {session.discipline === "carrera" && session.distance_km && session.distance_km >= 10
                          ? `Tirada de volumen completada con ${session.distance_km} km y cadencia ágil. Se consolidaron los ritmos previstos de preparación para el maratón con excelente respuesta cardíaca.`
                          : session.discipline === "carrera"
                          ? `Intervalos ejecutados con precisión métrica. Aclaramiento de lactato óptimo y estabilidad de pulso.`
                          : session.discipline === "crossfit"
                          ? `Gran capacidad de mantener potencia en fatiga. Las series de fuerza se transfieren a la economía articular sin sobrecargas residuales.`
                          : session.discipline === "natacion"
                          ? `Nado fluido sin impacto. La descompresión de hombros y la flotación facilitan la recuperación del tren inferior.`
                          : session.discipline === "caminata"
                          ? `Excelente volumen en zona Z1/Z2. Se acumuló tiempo en movimiento con estímulo muscular en subida.`
                          : `Sesión asimilada correctamente con una carga calculada de ${Math.round((session.duration_min || 45) * (session.rpe || 6))} UA.`}
                      </p>
                    </div>
                  )}

                  {/* Panel de Sensaciones Post-Entreno (Suunto & Atleta) y Edición Rápida */}
                  <div
                    className="surface-raised"
                    style={{
                      padding: "var(--space-4)",
                      marginBottom: "var(--space-3)",
                      borderLeft: "4px solid #6366f1",
                      backgroundColor: "rgba(99, 102, 241, 0.05)",
                      borderTop: "1px solid rgba(99, 102, 241, 0.2)",
                      borderRight: "1px solid rgba(99, 102, 241, 0.2)",
                      borderBottom: "1px solid rgba(99, 102, 241, 0.2)",
                      borderRadius: "var(--radius-md)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap" style={{ marginBottom: "var(--space-3)" }}>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: "rgba(99, 102, 241, 0.2)" }}
                        >
                          <Star size={15} className="text-indigo-400" />
                        </div>
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                            Sensaciones Post-Entreno (Suunto & Atleta)
                          </div>
                          <div className="text-[11px] text-muted">
                            Valoración subjetiva y notas registradas al terminar
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsEditingSensory(!isEditingSensory)}
                        className="btn btn-secondary btn-xs text-xs"
                        style={{ minHeight: 28, padding: "2px 10px" }}
                      >
                        {isEditingSensory ? "Cancelar" : "Editar / Añadir nota rápida"}
                      </button>
                    </div>

                    {sensorySavedMsg && (
                      <div
                        className="p-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 mb-3 animate-in"
                        style={{ backgroundColor: "rgba(16, 185, 129, 0.15)", color: "#10b981", border: "1px solid rgba(16, 185, 129, 0.3)" }}
                      >
                        <Check size={14} />
                        <span>{sensorySavedMsg}</span>
                      </div>
                    )}

                    {!isEditingSensory ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
                            <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">Sensación Suunto</div>
                            <div className="text-sm font-bold text-indigo-700 mt-0.5">
                              {session?.feeling === 5 ? "5/5 · Excelente"
                                : session?.feeling === 4 ? "4/5 · Bien"
                                : session?.feeling === 3 ? "3/5 · Normal"
                                : session?.feeling === 2 ? "2/5 · Fatigado"
                                : session?.feeling === 1 ? "1/5 · Muy mal"
                                : fit?.suuntoMetrics?.feeling ? `${fit.suuntoMetrics.feeling}/5 (Reloj)`
                                : "Sin registrar"}
                            </div>
                            <div className="text-[10px] text-zinc-500 dark:text-zinc-400">Valoración subjetiva</div>
                          </div>

                          <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
                            <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">Esfuerzo Percibido</div>
                            <div className="text-sm font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                              {session?.rpe !== null ? `RPE ${session.rpe} / 10` : "—"}
                            </div>
                            <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">{rpeDescription(session?.rpe)}</div>
                          </div>

                          <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs col-span-2 sm:col-span-1">
                            <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">Disparador de Adaptación</div>
                            <div className="text-sm font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                              {session?.feeling && session.feeling <= 2 ? "Alerta de Fatiga"
                                : session?.rpe && session.rpe >= 8.5 ? "Carga Extrema"
                                : session?.user_notes && /molestia|dolor|cargad/i.test(session.user_notes) ? "Molestia Detectada"
                                : "Asimilación Correcta"}
                            </div>
                            <div className="text-[10px] text-zinc-500 dark:text-zinc-400">Monitoreo continuo</div>
                          </div>
                        </div>

                        {session?.user_notes ? (
                          <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 shadow-xs">
                            <div className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
                              <FileText size={13} className="text-amber-600" />
                              <span>Comentarios y Sensaciones del Atleta:</span>
                            </div>
                            <div className="text-xs text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed font-medium">
                              {session.user_notes}
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs text-muted italic">
                            No se escribieron notas ni comentarios al finalizar en el reloj. Puedes pulsar &quot;Editar / Añadir nota rápida&quot; para registrar tus sensaciones.
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Formulario interactivo de edición rápida */
                      <div className="space-y-3.5 pt-2 animate-in">
                        <div>
                          <label className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 block mb-1.5">
                            ¿Cómo te has sentido? (Sensación Suunto 1-5):
                          </label>
                          <div className="grid grid-cols-5 gap-1.5">
                            {[
                              { val: 1, label: "Muy mal", emoji: "" },
                              { val: 2, label: "Fatigado", emoji: "" },
                              { val: 3, label: "Normal", emoji: "" },
                              { val: 4, label: "Bien", emoji: "" },
                              { val: 5, label: "Excelente", emoji: "" },
                            ].map((item) => (
                              <button
                                key={item.val}
                                type="button"
                                onClick={() => setEditFeeling(item.val)}
                                className={`p-2 rounded-xl text-center border transition-all text-xs font-semibold ${
                                  editFeeling === item.val
                                    ? "bg-indigo-50 border-indigo-500 text-indigo-900 shadow-xs font-bold"
                                    : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 hover:border-zinc-300"
                                }`}
                              >
                                <div className="text-base leading-none mb-0.5">{item.emoji}</div>
                                <div className="text-[10px] leading-tight truncate">{item.label}</div>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 block mb-1.5 flex items-center justify-between">
                            <span>Esfuerzo Percibido (RPE Foster 1-10):</span>
                            <span className="text-amber-700 dark:text-amber-300 font-bold">{editRpe ? `${editRpe} / 10` : "Sin seleccionar"}</span>
                          </label>
                          <div className="grid grid-cols-10 gap-1">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                              <button
                                key={num}
                                type="button"
                                onClick={() => setEditRpe(num)}
                                className={`py-1.5 rounded-lg text-center text-xs font-bold border transition-all ${
                                  editRpe === num
                                    ? "bg-amber-500 text-white border-amber-600 shadow-xs"
                                    : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50"
                                }`}
                              >
                                {num}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 block mb-1.5">
                            Notas, molestias o sensaciones musculares:
                          </label>
                          <textarea
                            value={editUserNotes}
                            onChange={(e) => setEditUserNotes(e.target.value)}
                            rows={3}
                            placeholder="Ej: Piernas sueltas, ritmo cómodo... o molestia en sóleo derecho tras el km 8."
                            className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:border-red-500 shadow-xs"
                          />

                          {/* Chips rápidos de texto */}
                          <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">Añadir rápido:</span>
                            {["Ritmo muy cómodo", "Piernas cargadas", "Molestia en gemelo", "Buena noche", "Cansancio general"].map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => {
                                  setEditUserNotes((prev) => (prev ? `${prev}. ${tag}` : tag));
                                }}
                                className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 transition-colors"
                              >
                                + {tag}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setIsEditingSensory(false)}
                            className="btn btn-ghost btn-xs text-xs"
                            disabled={savingSensory}
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveSensory}
                            disabled={savingSensory}
                            className="btn btn-primary btn-xs text-xs font-bold flex items-center gap-1.5"
                          >
                            {savingSensory ? (
                              <span>Guardando...</span>
                            ) : (
                              <>
                                <Check size={13} />
                                <span>Guardar sensaciones</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Callout de Psicología Deportiva en Detalle */}
                  {(() => {
                    const psychoMatch = (session.notes || "").match(/- Enfoque Psicológico & Tip Mental:\s*([^\n]+)/i);
                    if (!psychoMatch) return null;
                    const rawTip = psychoMatch[1].trim();
                    const colonIdx = rawTip.indexOf(":");
                    const tipTitle = colonIdx > -1 ? rawTip.slice(0, colonIdx).trim() : null;
                    const tipBody = colonIdx > -1 ? rawTip.slice(colonIdx + 1).trim() : rawTip;

                    return (
                      <div
                        className="surface-raised"
                        style={{
                          padding: "var(--space-4)",
                          marginBottom: "var(--space-3)",
                          borderLeft: "4px solid #a855f7",
                          backgroundColor: "rgba(147, 51, 234, 0.08)",
                          borderTop: "1px solid rgba(168, 85, 247, 0.3)",
                          borderRight: "1px solid rgba(168, 85, 247, 0.3)",
                          borderBottom: "1px solid rgba(168, 85, 247, 0.3)",
                          borderRadius: "var(--radius-md)",
                        }}
                      >
                        <div className="flex items-center gap-2" style={{ marginBottom: "var(--space-2)" }}>
                          <div
                            className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0"
                            style={{ backgroundColor: "rgba(168, 85, 247, 0.2)" }}
                          >
                            <Brain size={16} className="text-purple-400" />
                          </div>
                          <span className="text-[11px] font-black uppercase tracking-wider text-purple-400">
                            Psicología Deportiva & Foco Mental
                          </span>
                        </div>
                        {tipTitle && (
                          <div
                            className="font-bold text-foreground"
                            style={{
                              fontSize: "var(--text-base)",
                              marginBottom: "var(--space-1)",
                              lineHeight: 1.4,
                            }}
                          >
                            {tipTitle}
                          </div>
                        )}
                        <div
                          style={{
                            fontSize: "var(--text-sm)",
                            lineHeight: 1.65,
                            color: "var(--color-text)",
                            opacity: 0.92,
                          }}
                        >
                          {tipBody}
                        </div>
                      </div>
                    );
                  })()}

                  <div className="surface-raised" style={{ padding: "var(--space-4)" }}>
                    <div className="text-xs font-semibold uppercase text-muted flex items-center gap-1.5" style={{ marginBottom: "var(--space-2)" }}>
                      <FileText size={13} style={{ color: "var(--color-brand)" }} />
                      <span>Pauta Planificada y Notas de Ejecución</span>
                    </div>
                    {/* Callout Nutrición Pre-Entreno */}
                    {(() => {
                      const noteText = session.notes || "";
                      const nutMatch = noteText.match(/- Estrategia Nutrición \(Media Mañana\):([\s\S]*?)(?=- Enfoque Psicológico|$)/i);
                      if (!nutMatch) return null;
                      const lines = nutMatch[1].trim().split("\n").map((l: string) => l.trim()).filter(Boolean);
                      const opt1330 = lines.find((l: string) => l.includes("13:30h"));
                      const optTarde = lines.find((l: string) => l.includes("tarde") || l.includes("Media mañana"));

                      return (
                        <div
                          className="rounded-xl border p-3.5 flex items-start gap-3 shadow-xs mb-3"
                          style={{
                            backgroundColor: "rgba(16, 185, 129, 0.08)",
                            borderColor: "rgba(16, 185, 129, 0.35)",
                            borderLeft: "4px solid #10b981",
                          }}
                        >
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                            style={{ backgroundColor: "rgba(16, 185, 129, 0.2)" }}
                          >
                            <UtensilsCrossed size={18} className="text-emerald-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400">
                                Nutrición Pre-Entreno &amp; Media Mañana
                              </span>
                            </div>
                            <div className="space-y-2 text-xs leading-relaxed">
                              {opt1330 && (
                                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-foreground">
                                  <strong className="text-emerald-400 block mb-0.5 font-bold">
                                    Si entrenas a las 13:30h (Tomar 11:45h – 12:00h):
                                  </strong>
                                  <span className="text-muted">{opt1330.replace(/^•?\s*Si entrenas a las 13:30h\s*\(.*?\):\s*/i, "")}</span>
                                </div>
                              )}
                              {optTarde && (
                                <div className="p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/20 text-foreground">
                                  <strong className="text-sky-400 block mb-0.5 font-bold">
                                    Si entrenas por la tarde (comes a las 13:30h):
                                  </strong>
                                  <span className="text-muted">{optTarde.replace(/^•?\s*Si entrenas por la tarde\s*\(.*?\):\s*/i, "").replace(/^•?\s*Media mañana\s*\(.*?\):\s*/i, "")}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {session.notes ? (
                      <div className="w-full mt-1">
                        <WorkoutStructuredNotes
                          notes={session.notes}
                          discipline={session.discipline}
                          themeColor="var(--color-brand)"
                          distanceKm={session.distance_km}
                          durationMin={session.duration_min}
                        />
                      </div>
                    ) : (
                      <div className="text-sm text-faint italic">No hay notas registradas para esta sesión.</div>
                    )}
                  </div>
                </div>
              )}

              {/* PESTAÑA: ZONAS & RITMO (Pacing + Zonas VAM/FC) */}
              {activeTab === "zones" && (pacingAnalysis || isRunning) && (
                <div className="grid gap-4">
                  {/* 1. Análisis de Mitades (Split 50/50) Interactivo */}
                  <div className="surface-raised" style={{ padding: "var(--space-4)" }}>
                    <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: "var(--space-3)" }}>
                      <div className="font-semibold text-sm flex items-center gap-2">
                        <TrendingUp size={16} style={{ color: "var(--color-brand)" }} />
                        <span>Estrategia de Ritmo: 1ª Mitad vs 2ª Mitad (Split 50/50)</span>
                      </div>
                      {pacingAnalysis?.splitHalves && (
                        <div className="flex items-center gap-2">
                          <span
                            className="flex items-center gap-1.5"
                            style={{
                              fontSize: "0.75rem",
                              fontWeight: 700,
                              padding: "3px 10px",
                              borderRadius: "var(--radius-full)",
                              backgroundColor:
                                pacingAnalysis.splitHalves.splitType === "negativo"
                                  ? "rgba(16, 185, 129, 0.15)"
                                  : pacingAnalysis.splitHalves.splitType === "parejo"
                                  ? "rgba(59, 130, 246, 0.15)"
                                  : "rgba(245, 158, 11, 0.15)",
                              color:
                                pacingAnalysis.splitHalves.splitType === "negativo"
                                  ? "var(--color-success)"
                                  : pacingAnalysis.splitHalves.splitType === "parejo"
                                  ? "var(--color-brand)"
                                  : "var(--color-warning)",
                            }}
                          >
                            {pacingAnalysis.splitHalves.splitType === "negativo" ? (
                              <>
                                <TrendingUp size={13} />
                                <span>Split Negativo (Progresión)</span>
                              </>
                            ) : pacingAnalysis.splitHalves.splitType === "parejo" ? (
                              <>
                                <Activity size={13} />
                                <span>Split Parejo (Ritmo Constante)</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle size={13} />
                                <span>Split Positivo (Desaceleración)</span>
                              </>
                            )}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Selector interactivo de vista del split */}
                    <div className="flex items-center gap-1" style={{ marginBottom: "var(--space-3)" }}>
                      <button
                        className={`btn ${selectedSplitTab === "resumen" ? "btn-primary" : "btn-secondary"} text-xs`}
                        style={{ padding: "0.25rem 0.65rem" }}
                        onClick={() => setSelectedSplitTab("resumen")}
                      >
                        Comparativa Resumen
                      </button>
                      <button
                        className={`btn ${selectedSplitTab === "mitad1" ? "btn-primary" : "btn-secondary"} text-xs`}
                        style={{ padding: "0.25rem 0.65rem" }}
                        onClick={() => setSelectedSplitTab("mitad1")}
                      >
                        1ª Mitad Detalle
                      </button>
                      <button
                        className={`btn ${selectedSplitTab === "mitad2" ? "btn-primary" : "btn-secondary"} text-xs`}
                        style={{ padding: "0.25rem 0.65rem" }}
                        onClick={() => setSelectedSplitTab("mitad2")}
                      >
                        2ª Mitad Detalle
                      </button>
                    </div>

                    {pacingAnalysis?.splitHalves ? (
                      <div>
                        {selectedSplitTab === "resumen" && (
                          <div className="grid gap-3 sm:grid-cols-2" style={{ marginBottom: "var(--space-3)" }}>
                            {/* 1ª Mitad */}
                            <div
                              style={{
                                padding: "var(--space-3)",
                                borderRadius: "var(--radius-md)",
                                backgroundColor: "rgba(255, 255, 255, 0.03)",
                                border: "1px solid var(--color-border)",
                                cursor: "pointer",
                              }}
                              onClick={() => setSelectedSplitTab("mitad1")}
                            >
                              <div className="text-xs uppercase font-semibold text-muted flex items-center justify-between">
                                <span>1ª Mitad ({pacingAnalysis.splitHalves.firstHalfDistKm} km)</span>
                                <span className="badge badge-neutral" style={{ fontSize: "0.65rem" }}>0% - 50%</span>
                              </div>
                              <div className="flex items-baseline gap-2" style={{ marginTop: 6 }}>
                                <span className="text-2xl font-bold" style={{ color: "var(--color-text)" }}>
                                  {pacingAnalysis.splitHalves.firstHalfPaceFormatted}
                                </span>
                                <span className="text-xs text-muted">
                                  ({Math.floor(pacingAnalysis.splitHalves.firstHalfTimeSec / 60)}m {pacingAnalysis.splitHalves.firstHalfTimeSec % 60}s)
                                </span>
                              </div>
                              {pacingAnalysis.splitHalves.firstHalfAvgHr && (
                                <div className="text-xs text-muted flex items-center gap-1" style={{ marginTop: 4 }}>
                                  <Heart size={11} style={{ color: "var(--color-danger)" }} />
                                  <span>FC media: <strong>{pacingAnalysis.splitHalves.firstHalfAvgHr} lpm</strong></span>
                                </div>
                              )}
                              <div className="text-xs text-brand font-medium" style={{ marginTop: 6 }}>
                                Haz clic para ver desglose &rarr;
                              </div>
                            </div>

                            {/* 2ª Mitad */}
                            <div
                              style={{
                                padding: "var(--space-3)",
                                borderRadius: "var(--radius-md)",
                                backgroundColor:
                                  pacingAnalysis.splitHalves.splitType === "negativo"
                                    ? "rgba(16, 185, 129, 0.05)"
                                    : "rgba(255, 255, 255, 0.03)",
                                border: `1px solid ${
                                  pacingAnalysis.splitHalves.splitType === "negativo"
                                    ? "rgba(16, 185, 129, 0.3)"
                                    : "var(--color-border)"
                                }`,
                                cursor: "pointer",
                              }}
                              onClick={() => setSelectedSplitTab("mitad2")}
                            >
                              <div className="text-xs uppercase font-semibold text-muted flex items-center justify-between">
                                <span>2ª Mitad ({pacingAnalysis.splitHalves.secondHalfDistKm} km)</span>
                                <span className="badge badge-neutral" style={{ fontSize: "0.65rem" }}>50% - 100%</span>
                              </div>
                              <div className="flex items-baseline gap-2" style={{ marginTop: 6 }}>
                                <span
                                  className="text-2xl font-bold"
                                  style={{
                                    color:
                                      pacingAnalysis.splitHalves.splitType === "negativo"
                                        ? "var(--color-success)"
                                        : "var(--color-text)",
                                  }}
                                >
                                  {pacingAnalysis.splitHalves.secondHalfPaceFormatted}
                                </span>
                                <span className="text-xs text-muted">
                                  ({Math.floor(pacingAnalysis.splitHalves.secondHalfTimeSec / 60)}m {pacingAnalysis.splitHalves.secondHalfTimeSec % 60}s)
                                </span>
                              </div>
                              {pacingAnalysis.splitHalves.secondHalfAvgHr && (
                                <div className="text-xs text-muted flex items-center gap-1" style={{ marginTop: 4 }}>
                                  <Heart size={11} style={{ color: "var(--color-danger)" }} />
                                  <span>FC media: <strong>{pacingAnalysis.splitHalves.secondHalfAvgHr} lpm</strong></span>
                                </div>
                              )}
                              <div className="text-xs text-brand font-medium" style={{ marginTop: 6 }}>
                                Haz clic para ver desglose &rarr;
                              </div>
                            </div>
                          </div>
                        )}

                        {selectedSplitTab === "mitad1" && (
                          <div
                            style={{
                              padding: "var(--space-3)",
                              borderRadius: "var(--radius-md)",
                              backgroundColor: "rgba(59, 130, 246, 0.05)",
                              border: "1px solid rgba(59, 130, 246, 0.25)",
                              marginBottom: "var(--space-3)",
                            }}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-sm text-brand">Desglose de la Primera Mitad</span>
                              <span className="badge badge-brand">0% al 50% de la distancia</span>
                            </div>
                            <div className="grid gap-2 sm:grid-cols-3" style={{ marginTop: "var(--space-2)" }}>
                              <div className="surface" style={{ padding: "var(--space-2)", borderRadius: "var(--radius-sm)" }}>
                                <div className="text-xs text-muted">Ritmo Promedio</div>
                                <div className="text-base font-bold">{pacingAnalysis.splitHalves.firstHalfPaceFormatted}</div>
                              </div>
                              <div className="surface" style={{ padding: "var(--space-2)", borderRadius: "var(--radius-sm)" }}>
                                <div className="text-xs text-muted">Distancia Cubierta</div>
                                <div className="text-base font-bold">{pacingAnalysis.splitHalves.firstHalfDistKm} km</div>
                              </div>
                              <div className="surface" style={{ padding: "var(--space-2)", borderRadius: "var(--radius-sm)" }}>
                                <div className="text-xs text-muted">Tiempo Invertido</div>
                                <div className="text-base font-bold">{Math.floor(pacingAnalysis.splitHalves.firstHalfTimeSec / 60)}m {pacingAnalysis.splitHalves.firstHalfTimeSec % 60}s</div>
                              </div>
                            </div>
                            {laps.length > 0 && (
                              <div style={{ marginTop: "var(--space-2)" }}>
                                <div className="text-xs text-muted font-medium">Vueltas incluidas en este tramo:</div>
                                <div className="flex flex-wrap gap-1.5" style={{ marginTop: 4 }}>
                                  {laps.slice(0, Math.max(1, Math.ceil(laps.length / 2))).map((l: any, i: number) => (
                                    <span key={i} className="badge badge-neutral" style={{ fontSize: "0.68rem" }}>
                                      Km {l.lapNumber || i + 1}: {l.paceFormatted || "—"} ({l.avgHeartRate ? `${l.avgHeartRate} lpm` : "sin FC"})
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {selectedSplitTab === "mitad2" && (
                          <div
                            style={{
                              padding: "var(--space-3)",
                              borderRadius: "var(--radius-md)",
                              backgroundColor:
                                pacingAnalysis.splitHalves.splitType === "negativo"
                                  ? "rgba(16, 185, 129, 0.06)"
                                  : "rgba(245, 158, 11, 0.06)",
                              border: `1px solid ${
                                pacingAnalysis.splitHalves.splitType === "negativo"
                                  ? "rgba(16, 185, 129, 0.3)"
                                  : "rgba(245, 158, 11, 0.3)"
                              }`,
                              marginBottom: "var(--space-3)",
                            }}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-sm">Desglose de la Segunda Mitad</span>
                              <span className="badge badge-neutral">50% al 100% de la distancia</span>
                            </div>
                            <div className="grid gap-2 sm:grid-cols-3" style={{ marginTop: "var(--space-2)" }}>
                              <div className="surface" style={{ padding: "var(--space-2)", borderRadius: "var(--radius-sm)" }}>
                                <div className="text-xs text-muted">Ritmo Promedio</div>
                                <div className="text-base font-bold">{pacingAnalysis.splitHalves.secondHalfPaceFormatted}</div>
                              </div>
                              <div className="surface" style={{ padding: "var(--space-2)", borderRadius: "var(--radius-sm)" }}>
                                <div className="text-xs text-muted">Distancia Cubierta</div>
                                <div className="text-base font-bold">{pacingAnalysis.splitHalves.secondHalfDistKm} km</div>
                              </div>
                              <div className="surface" style={{ padding: "var(--space-2)", borderRadius: "var(--radius-sm)" }}>
                                <div className="text-xs text-muted">Diferencia de Ritmo</div>
                                <div className={`text-base font-bold ${pacingAnalysis.splitHalves.splitType === "negativo" ? "text-success" : "text-warning"}`}>
                                  {pacingAnalysis.splitHalves.splitType === "negativo" ? "Más rápida (Split Negativo)" : "Más lenta (Fatiga final)"}
                                </div>
                              </div>
                            </div>
                            {laps.length > 0 && (
                              <div style={{ marginTop: "var(--space-2)" }}>
                                <div className="text-xs text-muted font-medium">Vueltas finales incluidas:</div>
                                <div className="flex flex-wrap gap-1.5" style={{ marginTop: 4 }}>
                                  {laps.slice(Math.max(1, Math.ceil(laps.length / 2))).map((l: any, i: number) => (
                                    <span key={i} className="badge badge-neutral" style={{ fontSize: "0.68rem" }}>
                                      Km {(l.lapNumber || Math.ceil(laps.length / 2) + i + 1)}: {l.paceFormatted || "—"} ({l.avgHeartRate ? `${l.avgHeartRate} lpm` : "sin FC"})
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        <div
                          style={{
                            padding: "var(--space-3)",
                            borderRadius: "var(--radius-sm)",
                            backgroundColor: "rgba(0,0,0,0.2)",
                            border: "1px solid var(--color-border)",
                            fontSize: "var(--text-xs)",
                            color: "var(--color-text-muted)",
                            lineHeight: 1.5,
                            display: "flex",
                            alignItems: "center",
                            gap: "var(--space-2)",
                          }}
                        >
                          <Info size={14} style={{ color: "var(--color-brand)", flexShrink: 0 }} />
                          <span><strong>Diagnóstico de ritmo:</strong> {pacingAnalysis.splitHalves.splitDescription}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-muted italic">
                        Distancia insuficiente o sin datos de vueltas para calcular el split 50/50.
                      </div>
                    )}
                  </div>

                  {/* 2. Mejores Parciales (Peak Efforts) - 100% Interactivo */}
                  <div className="surface-raised" style={{ padding: "var(--space-4)" }}>
                    <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: "var(--space-3)" }}>
                      <div className="font-semibold text-sm flex items-center gap-2">
                        <Zap size={16} style={{ color: "var(--color-warning)" }} />
                        <span>Mejores Parciales de la Sesión (Peak Efforts)</span>
                      </div>
                      <span className="text-xs text-muted">Haz clic en un parcial para examinarlo</span>
                    </div>

                    {pacingAnalysis?.bestEfforts && pacingAnalysis.bestEfforts.length > 0 ? (
                      <div>
                        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))" }}>
                          {pacingAnalysis.bestEfforts.map((effort: any, idx: number) => {
                            const isSelected = selectedEffortIdx === idx;
                            return (
                              <div
                                key={idx}
                                role="button"
                                tabIndex={0}
                                onClick={() => setSelectedEffortIdx(idx)}
                                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedEffortIdx(idx); }}
                                style={{
                                  padding: "var(--space-3)",
                                  borderRadius: "var(--radius-md)",
                                  backgroundColor: isSelected ? "rgba(59, 130, 246, 0.08)" : "rgba(255, 255, 255, 0.03)",
                                  border: isSelected ? "2px solid var(--color-brand)" : "1px solid var(--color-border)",
                                  boxShadow: isSelected ? "0 0 12px rgba(59, 130, 246, 0.25)" : "none",
                                  display: "flex",
                                  flexDirection: "column",
                                  justifyContent: "space-between",
                                  cursor: "pointer",
                                  transition: "all 0.15s ease",
                                }}
                              >
                                <div>
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold text-xs" style={{ color: "var(--color-brand)" }}>
                                      {effort.label}
                                    </span>
                                    <span className={`badge ${isSelected ? "badge-brand" : "badge-neutral"}`} style={{ fontSize: "0.6rem" }}>
                                      {effort.distanceM}m
                                    </span>
                                  </div>
                                  <div className="text-xl font-bold" style={{ color: "var(--color-text)", marginTop: 4 }}>
                                    {effort.timeFormatted}
                                  </div>
                                  <div className="text-xs font-semibold" style={{ color: "var(--color-brand)", marginTop: 2 }}>
                                    {effort.paceFormatted}
                                  </div>
                                </div>
                                {effort.avgHeartRate && (
                                  <div className="text-xs text-muted flex items-center gap-1" style={{ marginTop: 6, paddingTop: 4, borderTop: "1px dashed var(--color-border)" }}>
                                    <Heart size={10} style={{ color: "var(--color-danger)" }} />
                                    <span>{effort.avgHeartRate} lpm</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Panel de inspección detallada del parcial seleccionado */}
                        {pacingAnalysis.bestEfforts[selectedEffortIdx] && (() => {
                          const eff = pacingAnalysis.bestEfforts[selectedEffortIdx];
                          const avgSessionPace = load?.avgPaceMinKm ?? fit?.avgPaceMinKm ?? (session.distance_km && session.duration_min ? session.duration_min / session.distance_km : null);
                          const effPaceVal = eff.timeSec && eff.distanceM ? eff.timeSec / (eff.distanceM / 1000) / 60 : null;
                          const diffSec = avgSessionPace && effPaceVal ? Math.round((effPaceVal - avgSessionPace) * 60) : null;
                          const speedKmh = eff.distanceM && eff.timeSec ? ((eff.distanceM / eff.timeSec) * 3.6).toFixed(1) : "—";
                          return (
                            <div
                              className="surface"
                              style={{
                                marginTop: "var(--space-3)",
                                padding: "var(--space-3) var(--space-4)",
                                borderRadius: "var(--radius-md)",
                                border: "1px solid var(--color-brand)",
                                backgroundColor: "rgba(59, 130, 246, 0.05)",
                              }}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: "var(--space-2)" }}>
                                <div className="flex items-center gap-2">
                                  <Zap size={15} style={{ color: "var(--color-brand)" }} />
                                  <span className="font-bold text-sm" style={{ color: "var(--color-text)" }}>
                                    Inspección Detallada: Parcial {eff.label} ({eff.distanceM}m)
                                  </span>
                                </div>
                                <button
                                  className="btn btn-secondary text-xs flex items-center gap-1"
                                  style={{ padding: "0.25rem 0.6rem" }}
                                  onClick={() => setActiveTab("laps")}
                                >
                                  <TrendingUp size={12} />
                                  <span>Ver Curva en Gráficos</span>
                                </button>
                              </div>

                              <div className="grid gap-2 sm:grid-cols-4" style={{ marginTop: "var(--space-2)" }}>
                                <div style={{ padding: "var(--space-2)", borderRadius: "var(--radius-sm)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                                  <div className="text-xs text-muted">Ritmo Exacto</div>
                                  <div className="text-base font-bold text-brand">{eff.paceFormatted}</div>
                                </div>
                                <div style={{ padding: "var(--space-2)", borderRadius: "var(--radius-sm)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                                  <div className="text-xs text-muted">Tiempo del Tramo</div>
                                  <div className="text-base font-bold">{eff.timeFormatted}</div>
                                </div>
                                <div style={{ padding: "var(--space-2)", borderRadius: "var(--radius-sm)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                                  <div className="text-xs text-muted">Velocidad Media</div>
                                  <div className="text-base font-bold">{speedKmh} km/h</div>
                                </div>
                                <div style={{ padding: "var(--space-2)", borderRadius: "var(--radius-sm)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                                  <div className="text-xs text-muted">Delta vs Media Sesión</div>
                                  <div className={`text-base font-bold ${diffSec !== null && diffSec < 0 ? "text-success" : "text-brand"}`}>
                                    {diffSec !== null
                                      ? diffSec < 0
                                        ? `${Math.abs(diffSec)}s/km más veloz`
                                        : `+${diffSec}s/km ritmo medio`
                                      : "Mejor parcial"}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    ) : (
                      <div className="text-xs text-muted italic">
                        No se han registrado tramos continuos suficientes para calcular mejores parciales.
                      </div>
                    )}
                  </div>

                  {/* 3. Desglose de Ritmo por Pendiente (Relieve) - Interactivo */}
                  {pacingAnalysis?.slopeAnalysis && (
                    <div className="surface-raised" style={{ padding: "var(--space-4)" }}>
                      <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: "var(--space-3)" }}>
                        <div className="font-semibold text-sm flex items-center gap-2">
                          <Mountain size={16} style={{ color: "var(--color-text)" }} />
                          <span>Gestión del Ritmo según el Relieve del Terreno</span>
                        </div>
                        <span className="text-xs text-muted">Haz clic para filtrar por inclinación</span>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        {/* Subida */}
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedSlopeFilter(curr => curr === "subida" ? "todos" : "subida")}
                          style={{
                            padding: "var(--space-3)",
                            borderRadius: "var(--radius-md)",
                            backgroundColor: selectedSlopeFilter === "subida" ? "rgba(239, 68, 68, 0.12)" : "rgba(239, 68, 68, 0.05)",
                            border: selectedSlopeFilter === "subida" ? "2px solid var(--color-danger)" : "1px solid rgba(239, 68, 68, 0.2)",
                            cursor: "pointer",
                            transition: "all 0.15s ease",
                          }}
                        >
                          <div className="flex items-center justify-between font-bold text-xs" style={{ color: "var(--color-danger)" }}>
                            <div className="flex items-center gap-1.5">
                              <ArrowUpRight size={14} />
                              <span>En Subida (&gt; +2%)</span>
                            </div>
                            {selectedSlopeFilter === "subida" && <Check size={12} />}
                          </div>
                          <div className="text-xl font-bold" style={{ color: "var(--color-text)", marginTop: 6 }}>
                            {pacingAnalysis.slopeAnalysis.uphillPaceFormatted}
                          </div>
                          <div className="text-xs text-muted" style={{ marginTop: 2 }}>
                            {pacingAnalysis.slopeAnalysis.uphillDistanceKm} km · {Math.round(pacingAnalysis.slopeAnalysis.uphillTimeSec / 60)} min
                          </div>
                        </div>

                        {/* Llano */}
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedSlopeFilter(curr => curr === "llano" ? "todos" : "llano")}
                          style={{
                            padding: "var(--space-3)",
                            borderRadius: "var(--radius-md)",
                            backgroundColor: selectedSlopeFilter === "llano" ? "rgba(59, 130, 246, 0.12)" : "rgba(59, 130, 246, 0.05)",
                            border: selectedSlopeFilter === "llano" ? "2px solid var(--color-brand)" : "1px solid rgba(59, 130, 246, 0.2)",
                            cursor: "pointer",
                            transition: "all 0.15s ease",
                          }}
                        >
                          <div className="flex items-center justify-between font-bold text-xs" style={{ color: "var(--color-brand)" }}>
                            <div className="flex items-center gap-1.5">
                              <ArrowRight size={14} />
                              <span>En Llano (-2% a +2%)</span>
                            </div>
                            {selectedSlopeFilter === "llano" && <Check size={12} />}
                          </div>
                          <div className="text-xl font-bold" style={{ color: "var(--color-text)", marginTop: 6 }}>
                            {pacingAnalysis.slopeAnalysis.flatPaceFormatted}
                          </div>
                          <div className="text-xs text-muted" style={{ marginTop: 2 }}>
                            {pacingAnalysis.slopeAnalysis.flatDistanceKm} km · {Math.round(pacingAnalysis.slopeAnalysis.flatTimeSec / 60)} min
                          </div>
                        </div>

                        {/* Bajada */}
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedSlopeFilter(curr => curr === "bajada" ? "todos" : "bajada")}
                          style={{
                            padding: "var(--space-3)",
                            borderRadius: "var(--radius-md)",
                            backgroundColor: selectedSlopeFilter === "bajada" ? "rgba(16, 185, 129, 0.12)" : "rgba(16, 185, 129, 0.05)",
                            border: selectedSlopeFilter === "bajada" ? "2px solid var(--color-success)" : "1px solid rgba(16, 185, 129, 0.2)",
                            cursor: "pointer",
                            transition: "all 0.15s ease",
                          }}
                        >
                          <div className="flex items-center justify-between font-bold text-xs" style={{ color: "var(--color-success)" }}>
                            <div className="flex items-center gap-1.5">
                              <ArrowDownRight size={14} />
                              <span>En Bajada (&lt; -2%)</span>
                            </div>
                            {selectedSlopeFilter === "bajada" && <Check size={12} />}
                          </div>
                          <div className="text-xl font-bold" style={{ color: "var(--color-text)", marginTop: 6 }}>
                            {pacingAnalysis.slopeAnalysis.downhillPaceFormatted}
                          </div>
                          <div className="text-xs text-muted" style={{ marginTop: 2 }}>
                            {pacingAnalysis.slopeAnalysis.downhillDistanceKm} km · {Math.round(pacingAnalysis.slopeAnalysis.downhillTimeSec / 60)} min
                          </div>
                        </div>
                      </div>

                      {/* Panel contextual de relieve activo */}
                      {selectedSlopeFilter !== "todos" && (
                        <div
                          style={{
                            marginTop: "var(--space-3)",
                            padding: "var(--space-3)",
                            borderRadius: "var(--radius-sm)",
                            backgroundColor: "rgba(0,0,0,0.2)",
                            border: "1px solid var(--color-border)",
                            fontSize: "var(--text-xs)",
                            lineHeight: 1.5,
                          }}
                        >
                          {selectedSlopeFilter === "subida" && (
                            <div>
                              <strong>Foco en Subidas:</strong> Representa el {Math.round((pacingAnalysis.slopeAnalysis.uphillDistanceKm / (session.distance_km || 1)) * 100)}% de la distancia total. La pérdida de ritmo en ascensos es natural para mantener el esfuerzo aeróbico controlado sin disparar el lactato.
                            </div>
                          )}
                          {selectedSlopeFilter === "llano" && (
                            <div>
                              <strong>Foco en Llano:</strong> Ritmo de crucero de <strong>{pacingAnalysis.slopeAnalysis.flatPaceFormatted}</strong> sostenido a lo largo de {pacingAnalysis.slopeAnalysis.flatDistanceKm} km. Marca tu velocidad base sostenible en terreno neutro.
                            </div>
                          )}
                          {selectedSlopeFilter === "bajada" && (
                            <div>
                              <strong>Foco en Bajadas:</strong> Aceleración a <strong>{pacingAnalysis.slopeAnalysis.downhillPaceFormatted}</strong>. Controla la zancada y el apoyo del mediopié para minimizar el impacto excéntrico en cuádriceps y rodillas.
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 4. Mini Telemetría Interactiva Directa */}
                  {continuousChartData.length > 0 && (
                    <div className="surface-raised" style={{ padding: "var(--space-4)" }}>
                      <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: "var(--space-3)" }}>
                        <div className="font-semibold text-sm flex items-center gap-2">
                          <BarChart3 size={16} style={{ color: "var(--color-brand)" }} />
                          <span>Curva de Telemetría Interactiva de Ritmo</span>
                        </div>
                        <div className="flex items-center gap-1">
                          {(["Ritmo", "FC", "Cadencia", "Altitud"] as const).map((m) => (
                            <button
                              key={m}
                              className={`btn ${pacingMetric === m ? "btn-primary" : "btn-secondary"} text-xs`}
                              style={{ padding: "0.2rem 0.5rem" }}
                              onClick={() => setPacingMetric(m)}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div style={{ width: "100%", height: 220 }}>
                        <ResponsiveContainer>
                          <LineChart data={continuousChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                            <CartesianGrid stroke="#262c37" strokeDasharray="3 3" />
                            <XAxis dataKey="label" stroke="#9aa3b2" fontSize={11} minTickGap={30} />
                            <YAxis
                              stroke="#2f6feb"
                              fontSize={11}
                              reversed={pacingMetric === "Ritmo"}
                              domain={pacingMetric === "Ritmo" ? ["dataMin - 0.2", "dataMax + 0.2"] : ["dataMin - 5", "dataMax + 5"]}
                              tickFormatter={(v) => (pacingMetric === "Ritmo" && typeof v === "number" ? `${Math.floor(v)}:${Math.round((v % 1) * 60).toString().padStart(2, "0")}` : `${v}`)}
                            />
                            <Tooltip
                              contentStyle={{ background: "#171b24", border: "1px solid #262c37", borderRadius: 8, fontSize: 12 }}
                              formatter={(value: any, name: any) => {
                                if (name === "Ritmo" && typeof value === "number") {
                                  const min = Math.floor(value);
                                  const sec = Math.round((value - min) * 60);
                                  return [`${min}:${sec.toString().padStart(2, "0")} min/km`, name];
                                }
                                if (name === "FC") return [`${value} lpm`, name];
                                if (name === "Cadencia") return [`${value} ppm`, name];
                                if (name === "Altitud") return [`${value} m`, name];
                                return [value, name];
                              }}
                            />
                            <Line
                              type="monotone"
                              dataKey={pacingMetric}
                              stroke={pacingMetric === "Ritmo" ? "#2f6feb" : pacingMetric === "FC" ? "#ef4444" : pacingMetric === "Cadencia" ? "#10b981" : "#8b5cf6"}
                              strokeWidth={2}
                              dot={false}
                              connectNulls
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                  {/* 5. Dinámica de Carrera & Biomecánica */}
                  <div className="surface-raised" style={{ padding: "var(--space-4)" }}>
                    <div className="font-semibold text-sm flex items-center gap-2" style={{ marginBottom: "var(--space-3)" }}>
                      <Footprints size={16} style={{ color: "var(--color-brand)" }} />
                      <span>Biomecánica & Eficiencia Locomotriz</span>
                    </div>

                    <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
                      {(pacingAnalysis?.avgStrideLengthM || deep?.avgStrideLengthM) && (
                        <div style={{ padding: "var(--space-3)", borderRadius: "var(--radius-md)", backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid var(--color-border)" }}>
                          <div className="text-xs text-muted font-medium">Longitud Media Zancada</div>
                          <div className="text-xl font-bold" style={{ color: "var(--color-text)", marginTop: 4 }}>
                            {(pacingAnalysis?.avgStrideLengthM ?? deep?.avgStrideLengthM)?.toFixed(2)} m
                          </div>
                          <div className="text-xs text-faint">
                            {pacingAnalysis?.maxStrideLengthM ? `Máx: ${pacingAnalysis.maxStrideLengthM.toFixed(2)} m` : "Paso medio"}
                          </div>
                        </div>
                      )}

                      {fit?.avgCadence && (
                        <div style={{ padding: "var(--space-3)", borderRadius: "var(--radius-md)", backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid var(--color-border)" }}>
                          <div className="text-xs text-muted font-medium">Cadencia Media</div>
                          <div className="text-xl font-bold" style={{ color: "var(--color-text)", marginTop: 4 }}>
                            {fit.avgCadence} {isCycling ? "rpm" : "ppm"}
                          </div>
                          <div className="text-xs text-faint">
                            {isCycling ? "Frecuencia de biela" : fit.avgCadence >= 170 ? "Cadencia eficiente" : "Cadencia baja"}
                          </div>
                        </div>
                      )}

                      {deep?.pacingStabilityScore != null && (
                        <div style={{ padding: "var(--space-3)", borderRadius: "var(--radius-md)", backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid var(--color-border)" }}>
                          <div className="text-xs text-muted font-medium">Regularidad de Ritmo</div>
                          <div className="text-xl font-bold" style={{ color: "var(--color-brand)", marginTop: 4 }}>
                            {deep.pacingStabilityScore} / 100
                          </div>
                          <div className="text-xs text-faint">Homogeneidad de paso</div>
                        </div>
                      )}

                      {deep?.aerobicDecouplingPct != null && (
                        <div style={{ padding: "var(--space-3)", borderRadius: "var(--radius-md)", backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid var(--color-border)" }}>
                          <div className="text-xs text-muted font-medium">Deriva Cardiovascular</div>
                          <div className="text-xl font-bold" style={{ color: Math.abs(deep.aerobicDecouplingPct) < 5 ? "var(--color-success)" : "var(--color-warning)", marginTop: 4 }}>
                            {deep.aerobicDecouplingPct > 0 ? "+" : ""}{deep.aerobicDecouplingPct}%
                          </div>
                          <div className="text-xs text-faint">Desacoplamiento FC/Ritmo</div>
                        </div>
                      )}

                      {(pacingAnalysis?.minAltitudeM != null || fit?.elevationGainM != null) && (
                        <div style={{ padding: "var(--space-3)", borderRadius: "var(--radius-md)", backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid var(--color-border)" }}>
                          <div className="text-xs text-muted font-medium">Rango Altimétrico</div>
                          <div className="text-xl font-bold" style={{ color: "var(--color-text)", marginTop: 4 }}>
                            +{fit?.elevationGainM ?? pacingAnalysis?.elevationGainM ?? 0}m
                          </div>
                          <div className="text-xs text-faint">
                            {pacingAnalysis?.minAltitudeM != null ? `${pacingAnalysis.minAltitudeM}m - ${pacingAnalysis.maxAltitudeM}m alt.` : "Desnivel"}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* PESTAÑA 2: DISTRIBUCIÓN DE ZONAS (VAM O FC) */}
              {activeTab === "zones" && (
                <div className="grid gap-4">
                  {/* Evaluación de Zona Objetivo */}
                  {structuredFeedback?.targetCompliance && (
                    <div
                      className="surface-raised"
                      style={{
                        padding: "var(--space-4)",
                        borderLeft: `4px solid ${structuredFeedback.targetCompliance.isCompliant ? "var(--color-success)" : "var(--color-warning)"}`,
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs text-muted uppercase font-semibold">Evaluación de Zona Objetivo</div>
                          <div className="font-bold text-base" style={{ marginTop: 2 }}>
                            {structuredFeedback.targetCompliance.plannedZone} ({structuredFeedback.targetCompliance.plannedRange})
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-muted">Tiempo en Zona</div>
                          <div className="text-base font-bold text-brand">
                            {structuredFeedback.targetCompliance.timeInTargetFormatted} ({structuredFeedback.targetCompliance.compliancePct}%)
                          </div>
                        </div>
                      </div>
                      <div className="text-xs text-muted" style={{ marginTop: "var(--space-2)" }}>
                        {structuredFeedback.targetCompliance.verdict}
                      </div>
                    </div>
                  )}

                  {/* Diagnósticos Positivos / Desviaciones */}
                  {structuredFeedback && (structuredFeedback.positives?.length > 0 || structuredFeedback.deviations?.length > 0) && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {structuredFeedback.positives?.length > 0 && (
                        <div
                          style={{
                            padding: "var(--space-3) var(--space-4)",
                            borderRadius: "var(--radius-md)",
                            backgroundColor: "rgba(16, 185, 129, 0.08)",
                            border: "1px solid rgba(16, 185, 129, 0.25)",
                          }}
                        >
                          <div className="flex items-center gap-2 font-bold text-xs text-success" style={{ marginBottom: "var(--space-2)" }}>
                            <CheckCircle2 size={14} />
                            <span>Aspectos Positivos</span>
                          </div>
                          <ul className="grid gap-1.5 text-xs">
                            {structuredFeedback.positives.map((p: string, i: number) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="text-success font-bold">•</span>
                                <span dangerouslySetInnerHTML={{ __html: p.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") }} />
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {structuredFeedback.deviations?.length > 0 && (
                        <div
                          style={{
                            padding: "var(--space-3) var(--space-4)",
                            borderRadius: "var(--radius-md)",
                            backgroundColor: "rgba(245, 158, 11, 0.08)",
                            border: "1px solid rgba(245, 158, 11, 0.25)",
                          }}
                        >
                          <div className="flex items-center gap-2 font-bold text-xs text-warning" style={{ marginBottom: "var(--space-2)" }}>
                            <AlertTriangle size={14} />
                            <span>Desviaciones & Puntos a Cuidar</span>
                          </div>
                          <ul className="grid gap-1.5 text-xs">
                            {structuredFeedback.deviations.map((d: string, i: number) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="text-warning font-bold">•</span>
                                <span dangerouslySetInnerHTML={{ __html: d.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") }} />
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ZONAS VAM (Carrera) */}
                  {zoneDist && isRunning && (
                    <div className="surface-raised" style={{ padding: "var(--space-4)" }}>
                      <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: "var(--space-3)" }}>
                        <div className="font-semibold text-sm flex items-center gap-2">
                          <Target size={16} style={{ color: "var(--color-brand)" }} />
                          Tiempo y Porcentaje por Zona VAM (Dani: 3:59 min/km · 15.06 km/h)
                        </div>
                        {!isRealFit && (
                          <span className="text-xs text-muted italic">
                            Mostrando distribución teórica del plan
                          </span>
                        )}
                      </div>

                      {/* Gráfico de Barras de Tiempo por Zona */}
                      <div style={{ width: "100%", height: 170, marginBottom: "var(--space-4)" }}>
                        <ResponsiveContainer>
                          <BarChart data={zoneChartData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                            <CartesianGrid stroke="#262c37" strokeDasharray="3 3" horizontal={false} />
                            <XAxis type="number" stroke="#9aa3b2" fontSize={11} unit=" min" />
                            <YAxis type="category" dataKey="name" stroke="#9aa3b2" fontSize={11} />
                            <Tooltip
                              content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                  const item = payload[0].payload;
                                  return (
                                    <div
                                      style={{
                                        backgroundColor: "#171b24",
                                        border: "1px solid #262c37",
                                        padding: "6px 10px",
                                        borderRadius: 6,
                                        fontSize: 12,
                                      }}
                                    >
                                      <div className="font-bold" style={{ color: item.color }}>
                                        {item.name}
                                      </div>
                                      <div style={{ marginTop: 2 }}>
                                        Tiempo: <strong>{formatSecondsDetailed(item.rawTime)}</strong> ({item.pct}%)
                                      </div>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                            <Bar dataKey="timeMin" radius={[0, 4, 4, 0]}>
                              {zoneChartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Barra Segmentada Visual */}
                      <div
                        style={{
                          height: 18,
                          borderRadius: 9,
                          overflow: "hidden",
                          display: "flex",
                          backgroundColor: "#21262d",
                          marginBottom: "var(--space-4)",
                        }}
                      >
                        {zoneDist.r0Pct > 0 && (
                          <div
                            title={`R0 Regenerativo: ${zoneDist.r0Pct}% (${formatSecondsDetailed(zoneDist.r0TimeSec)})`}
                            style={{ width: `${zoneDist.r0Pct}%`, backgroundColor: "#64748b" }}
                          />
                        )}
                        {zoneDist.r1Pct > 0 && (
                          <div
                            title={`R1 Base Aeróbica: ${zoneDist.r1Pct}% (${formatSecondsDetailed(zoneDist.r1TimeSec)})`}
                            style={{ width: `${zoneDist.r1Pct}%`, backgroundColor: "#10b981" }}
                          />
                        )}
                        {zoneDist.r2Pct > 0 && (
                          <div
                            title={`R2 Tempo: ${zoneDist.r2Pct}% (${formatSecondsDetailed(zoneDist.r2TimeSec)})`}
                            style={{ width: `${zoneDist.r2Pct}%`, backgroundColor: "#f59e0b" }}
                          />
                        )}
                        {zoneDist.r3Pct > 0 && (
                          <div
                            title={`R4 Sub-VAM / Maratón: ${zoneDist.r3Pct}% (${formatSecondsDetailed(zoneDist.r3TimeSec)})`}
                            style={{ width: `${zoneDist.r3Pct}%`, backgroundColor: "#8b5cf6" }}
                          />
                        )}
                        {zoneDist.r5Pct > 0 && (
                          <div
                            title={`R5 Series / VAM: ${zoneDist.r5Pct}% (${formatSecondsDetailed(zoneDist.r5TimeSec)})`}
                            style={{ width: `${zoneDist.r5Pct}%`, backgroundColor: "#ef4444" }}
                          />
                        )}
                      </div>

                      {/* Tabla de Zonas con Tiempo Exacto */}
                      <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", fontSize: "var(--text-xs)", borderCollapse: "collapse" }}>
                          <thead>
                            <tr style={{ borderBottom: "1px solid var(--color-border)", textAlign: "left", color: "var(--color-text-muted)" }}>
                              <th style={{ padding: "8px 4px" }}>Zona VAM</th>
                              <th style={{ padding: "8px 4px" }}>Rango Ritmo</th>
                              <th style={{ padding: "8px 4px" }}>Tiempo Exacto</th>
                              <th style={{ padding: "8px 4px" }}>% Total</th>
                              <th style={{ padding: "8px 4px" }}>Enfoque Fisiológico</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
                              <td style={{ padding: "8px 4px" }}>
                                <span className="flex items-center gap-1.5 font-semibold" style={{ color: "#94a3b8" }}>
                                  <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#64748b" }} />
                                  R0 Regenerativo
                                </span>
                              </td>
                              <td style={{ padding: "8px 4px" }}>&gt; 5:25 min/km</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700, color: "var(--color-text)" }}>
                                {zoneDist ? formatSecondsDetailed(zoneDist.r0TimeSec) : "—"}
                              </td>
                              <td style={{ padding: "8px 4px", fontWeight: 700 }}>{zoneDist ? `${zoneDist.r0Pct}%` : "—"}</td>
                              <td style={{ padding: "8px 4px", color: "var(--color-text-muted)" }}>Calentamiento, vuelta a la calma y descarga</td>
                            </tr>
                            <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
                              <td style={{ padding: "8px 4px" }}>
                                <span className="flex items-center gap-1.5 font-semibold" style={{ color: "#10b981" }}>
                                  <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#10b981" }} />
                                  R1 Base Aeróbica
                                </span>
                              </td>
                              <td style={{ padding: "8px 4px" }}>5:25 – 4:59 min/km</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700, color: "#10b981" }}>
                                {zoneDist ? formatSecondsDetailed(zoneDist.r1TimeSec) : "—"}
                              </td>
                              <td style={{ padding: "8px 4px", fontWeight: 700 }}>{zoneDist ? `${zoneDist.r1Pct}%` : "—"}</td>
                              <td style={{ padding: "8px 4px", color: "var(--color-text-muted)" }}>Fondo aeróbico, capilarización, quema de grasas</td>
                            </tr>
                            <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
                              <td style={{ padding: "8px 4px" }}>
                                <span className="flex items-center gap-1.5 font-semibold" style={{ color: "#f59e0b" }}>
                                  <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#f59e0b" }} />
                                  R2 Tempo / Umbral
                                </span>
                              </td>
                              <td style={{ padding: "8px 4px" }}>4:59 – 4:35 min/km</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700, color: "#f59e0b" }}>
                                {zoneDist ? formatSecondsDetailed(zoneDist.r2TimeSec) : "—"}
                              </td>
                              <td style={{ padding: "8px 4px", fontWeight: 700 }}>{zoneDist ? `${zoneDist.r2Pct}%` : "—"}</td>
                              <td style={{ padding: "8px 4px", color: "var(--color-text-muted)" }}>Resistencia aeróbica media, tolerancia lactato</td>
                            </tr>
                            <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
                              <td style={{ padding: "8px 4px" }}>
                                <span className="flex items-center gap-1.5 font-semibold" style={{ color: "#8b5cf6" }}>
                                  <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#8b5cf6" }} />
                                  R4 Sub-VAM / Maratón
                                </span>
                              </td>
                              <td style={{ padding: "8px 4px" }}>4:35 – 4:10 min/km</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700, color: "#8b5cf6" }}>
                                {zoneDist ? formatSecondsDetailed(zoneDist.r3TimeSec) : "—"}
                              </td>
                              <td style={{ padding: "8px 4px", fontWeight: 700 }}>{zoneDist ? `${zoneDist.r3Pct}%` : "—"}</td>
                              <td style={{ padding: "8px 4px", color: "var(--color-text-muted)" }}>Ritmo objetivo maratón y umbral anaeróbico</td>
                            </tr>
                            <tr>
                              <td style={{ padding: "8px 4px" }}>
                                <span className="flex items-center gap-1.5 font-semibold" style={{ color: "#ef4444" }}>
                                  <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#ef4444" }} />
                                  R5 Series / VAM
                                </span>
                              </td>
                              <td style={{ padding: "8px 4px" }}>&lt; 4:10 min/km</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700, color: "#ef4444" }}>
                                {zoneDist ? formatSecondsDetailed(zoneDist.r5TimeSec) : "—"}
                              </td>
                              <td style={{ padding: "8px 4px", fontWeight: 700 }}>{zoneDist ? `${zoneDist.r5Pct}%` : "—"}</td>
                              <td style={{ padding: "8px 4px", color: "var(--color-text-muted)" }}>Potencia aeróbica máxima (VO2max) y velocidad</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* ZONAS DE FRECUENCIA CARDÍACA (Todos los deportes) */}
                  {hrZoneDist && (
                    <div className="surface-raised" style={{ padding: "var(--space-4)" }}>
                      <div className="font-semibold text-sm flex items-center gap-2" style={{ marginBottom: "var(--space-3)" }}>
                        <Heart size={16} style={{ color: "var(--color-danger)" }} />
                        Distribución por Zonas de Frecuencia Cardíaca (FC)
                      </div>

                      {/* Barra Segmentada FC */}
                      <div
                        style={{
                          height: 18,
                          borderRadius: 9,
                          overflow: "hidden",
                          display: "flex",
                          backgroundColor: "#21262d",
                          marginBottom: "var(--space-4)",
                        }}
                      >
                        {hrZoneDist.z1Pct > 0 && (
                          <div title={`Z1 Recuperación: ${hrZoneDist.z1Pct}% (${formatSecondsDetailed(hrZoneDist.z1Sec)})`} style={{ width: `${hrZoneDist.z1Pct}%`, backgroundColor: "#64748b" }} />
                        )}
                        {hrZoneDist.z2Pct > 0 && (
                          <div title={`Z2 Base Aeróbica: ${hrZoneDist.z2Pct}% (${formatSecondsDetailed(hrZoneDist.z2Sec)})`} style={{ width: `${hrZoneDist.z2Pct}%`, backgroundColor: "#10b981" }} />
                        )}
                        {hrZoneDist.z3Pct > 0 && (
                          <div title={`Z3 Tempo: ${hrZoneDist.z3Pct}% (${formatSecondsDetailed(hrZoneDist.z3Sec)})`} style={{ width: `${hrZoneDist.z3Pct}%`, backgroundColor: "#f59e0b" }} />
                        )}
                        {hrZoneDist.z4Pct > 0 && (
                          <div title={`Z4 Umbral: ${hrZoneDist.z4Pct}% (${formatSecondsDetailed(hrZoneDist.z4Sec)})`} style={{ width: `${hrZoneDist.z4Pct}%`, backgroundColor: "#8b5cf6" }} />
                        )}
                        {hrZoneDist.z5Pct > 0 && (
                          <div title={`Z5 VO2max: ${hrZoneDist.z5Pct}% (${formatSecondsDetailed(hrZoneDist.z5Sec)})`} style={{ width: `${hrZoneDist.z5Pct}%`, backgroundColor: "#ef4444" }} />
                        )}
                      </div>

                      {/* Tabla Zonas FC */}
                      <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", fontSize: "var(--text-xs)", borderCollapse: "collapse" }}>
                          <thead>
                            <tr style={{ borderBottom: "1px solid var(--color-border)", textAlign: "left", color: "var(--color-text-muted)" }}>
                              <th style={{ padding: "8px 4px" }}>Zona FC</th>
                              <th style={{ padding: "8px 4px" }}>Rango FC</th>
                              <th style={{ padding: "8px 4px" }}>Tiempo</th>
                              <th style={{ padding: "8px 4px" }}>% Total</th>
                              <th style={{ padding: "8px 4px" }}>Impacto Fisiológico</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
                              <td style={{ padding: "8px 4px" }}>
                                <span className="flex items-center gap-1.5 font-semibold" style={{ color: "#94a3b8" }}>
                                  <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#64748b" }} />
                                  Z1 Recuperación
                                </span>
                              </td>
                              <td style={{ padding: "8px 4px" }}>&lt; 60% FCmáx</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700 }}>{formatSecondsDetailed(hrZoneDist.z1Sec)}</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700 }}>{hrZoneDist.z1Pct}%</td>
                              <td style={{ padding: "8px 4px", color: "var(--color-text-muted)" }}>Regeneración activa, calentamiento y vuelta a la calma</td>
                            </tr>
                            <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
                              <td style={{ padding: "8px 4px" }}>
                                <span className="flex items-center gap-1.5 font-semibold" style={{ color: "#10b981" }}>
                                  <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#10b981" }} />
                                  Z2 Base Aeróbica
                                </span>
                              </td>
                              <td style={{ padding: "8px 4px" }}>60% – 70% FCmáx</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700, color: "#10b981" }}>{formatSecondsDetailed(hrZoneDist.z2Sec)}</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700 }}>{hrZoneDist.z2Pct}%</td>
                              <td style={{ padding: "8px 4px", color: "var(--color-text-muted)" }}>Oxidación máxima de grasas y base mitocondrial</td>
                            </tr>
                            <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
                              <td style={{ padding: "8px 4px" }}>
                                <span className="flex items-center gap-1.5 font-semibold" style={{ color: "#f59e0b" }}>
                                  <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#f59e0b" }} />
                                  Z3 Tempo / Aeróbica
                                </span>
                              </td>
                              <td style={{ padding: "8px 4px" }}>70% – 80% FCmáx</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700, color: "#f59e0b" }}>{formatSecondsDetailed(hrZoneDist.z3Sec)}</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700 }}>{hrZoneDist.z3Pct}%</td>
                              <td style={{ padding: "8px 4px", color: "var(--color-text-muted)" }}>Resistencia aeróbica media y ritmo sostenido</td>
                            </tr>
                            <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
                              <td style={{ padding: "8px 4px" }}>
                                <span className="flex items-center gap-1.5 font-semibold" style={{ color: "#8b5cf6" }}>
                                  <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#8b5cf6" }} />
                                  Z4 Umbral Anaeróbico
                                </span>
                              </td>
                              <td style={{ padding: "8px 4px" }}>80% – 90% FCmáx</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700, color: "#8b5cf6" }}>{formatSecondsDetailed(hrZoneDist.z4Sec)}</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700 }}>{hrZoneDist.z4Pct}%</td>
                              <td style={{ padding: "8px 4px", color: "var(--color-text-muted)" }}>Tolerancia al lactato y alta demanda glucolítica</td>
                            </tr>
                            <tr>
                              <td style={{ padding: "8px 4px" }}>
                                <span className="flex items-center gap-1.5 font-semibold" style={{ color: "#ef4444" }}>
                                  <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#ef4444" }} />
                                  Z5 Potencia / VO2máx
                                </span>
                              </td>
                              <td style={{ padding: "8px 4px" }}>&gt; 90% FCmáx</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700, color: "#ef4444" }}>{formatSecondsDetailed(hrZoneDist.z5Sec)}</td>
                              <td style={{ padding: "8px 4px", fontWeight: 700 }}>{hrZoneDist.z5Pct}%</td>
                              <td style={{ padding: "8px 4px", color: "var(--color-text-muted)" }}>Picos de esfuerzo máximo, WODs intensos y series</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "zones" && !pacingAnalysis && !isRunning && !zoneDist && !hrZoneDist && (
                <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/70 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  No hay datos de zonas de frecuencia cardíaca o ritmo registrados en esta sesión.
                </div>
              )}

              {/* PESTAÑA: PARCIALES (Curvas + Laps + Ejercicios) */}
              {activeTab === "laps" && laps.length > 0 && (
                <div className="grid gap-4">
                  <div className="surface-raised" style={{ padding: "var(--space-4)" }}>
                    <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: "var(--space-3)" }}>
                      <div className="font-semibold text-sm flex items-center gap-2">
                        <BarChart3 size={16} style={{ color: "var(--color-brand)" }} />
                        <span>Gráficos & Curvas Continuas</span>
                        {timeSeries.length > 0 && (
                          <span className="badge badge-success" style={{ fontSize: "0.65rem" }}>
                            Telemetría {timeSeries.length} pts
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          className={`btn ${activeChart === "pace_hr" ? "btn-primary" : "btn-secondary"} text-xs`}
                          style={{ padding: "0.25rem 0.6rem" }}
                          onClick={() => setActiveChart("pace_hr")}
                        >
                          {isCycling ? "Velocidad & FC" : "Ritmo & FC"}
                        </button>
                        {continuousChartData.some((pt: any) => pt.Altitud != null && pt.Altitud > 0) && (
                          <button
                            className={`btn ${activeChart === "elevation_pace" ? "btn-primary" : "btn-secondary"} text-xs flex items-center gap-1.5`}
                            style={{ padding: "0.25rem 0.6rem" }}
                            onClick={() => setActiveChart("elevation_pace")}
                          >
                            <Mountain size={13} />
                            <span>Perfil Altimetría & Ritmo</span>
                          </button>
                        )}
                        {continuousChartData.some((pt: any) => pt.Cadencia != null) && (
                          <button
                            className={`btn ${activeChart === "cadence_stride" ? "btn-primary" : "btn-secondary"} text-xs`}
                            style={{ padding: "0.25rem 0.6rem" }}
                            onClick={() => setActiveChart("cadence_stride")}
                          >
                            {isRunning ? "Cadencia & Zancada" : "Cadencia"}
                          </button>
                        )}
                        {(zoneDist || hrZoneDist) && (
                          <button
                            className={`btn ${activeChart === "zones" ? "btn-primary" : "btn-secondary"} text-xs`}
                            style={{ padding: "0.25rem 0.6rem" }}
                            onClick={() => setActiveChart("zones")}
                          >
                            {zoneDist && isRunning ? "Zonas VAM" : "Zonas FC"}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Gráfico 1: Ritmo / Velocidad Continuo vs Pulso */}
                    {activeChart === "pace_hr" && (
                      <div>
                        <div className="text-xs text-muted" style={{ marginBottom: "var(--space-2)" }}>
                          {isCycling
                            ? "Curva continua • Eje izquierdo: Velocidad (km/h) • Eje derecho: Pulso cardíaco (lpm)."
                            : "Curva continua • Eje izquierdo: Ritmo (min/km, invertido para que arriba sea más rápido) • Eje derecho: Pulso cardíaco (lpm)."}
                        </div>
                        <div style={{ width: "100%", height: 260 }}>
                          <ResponsiveContainer>
                            <LineChart data={continuousChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                              <CartesianGrid stroke="#262c37" strokeDasharray="3 3" />
                              <XAxis dataKey="label" stroke="#9aa3b2" fontSize={11} minTickGap={25} />
                              <YAxis
                                yAxisId="left"
                                stroke="#2f6feb"
                                fontSize={11}
                                reversed={!isCycling}
                                domain={!isCycling ? ["dataMin - 0.2", "dataMax + 0.2"] : [0, "auto"]}
                                tickFormatter={(v) => (!isCycling && typeof v === "number" ? `${Math.floor(v)}:${Math.round((v % 1) * 60).toString().padStart(2, "0")}` : `${v}`)}
                              />
                              <YAxis yAxisId="right" orientation="right" stroke="#ef4444" fontSize={11} domain={["dataMin - 5", "dataMax + 5"]} />
                              <Tooltip
                                contentStyle={{ background: "#171b24", border: "1px solid #262c37", borderRadius: 8, fontSize: 12 }}
                                formatter={(value: any, name: any) => {
                                  if (name === "Ritmo" && typeof value === "number") {
                                    const m = Math.floor(value);
                                    const s = Math.round((value - m) * 60);
                                    return [`${m}:${s.toString().padStart(2, "0")} min/km`, name];
                                  }
                                  if (name === "FC") return [`${value} lpm`, name];
                                  if (name === "Velocidad") return [`${value} km/h`, name];
                                  return [value, name];
                                }}
                              />
                              <Legend wrapperStyle={{ fontSize: 12 }} />
                              <Line
                                yAxisId="left"
                                type="monotone"
                                dataKey={isCycling ? "Velocidad" : "Ritmo"}
                                stroke="#2f6feb"
                                strokeWidth={2}
                                dot={timeSeries.length > 50 ? false : { r: 3 }}
                                connectNulls
                              />
                              <Line
                                yAxisId="right"
                                type="monotone"
                                dataKey="FC"
                                stroke="#ef4444"
                                strokeWidth={2}
                                dot={timeSeries.length > 50 ? false : { r: 3 }}
                                connectNulls
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}

                    {/* Gráfico 2: Perfil Altimétrico & Ritmo */}
                    {activeChart === "elevation_pace" && (
                      <div>
                        <div className="text-xs text-muted" style={{ marginBottom: "var(--space-2)" }}>
                          Perfil topográfico continuo (m de altitud) combinado con ritmo de carrera.
                        </div>
                        <div style={{ width: "100%", height: 260 }}>
                          <ResponsiveContainer>
                            <AreaChart data={continuousChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                              <defs>
                                <linearGradient id="altitudeGradientModal" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid stroke="#262c37" strokeDasharray="3 3" />
                              <XAxis dataKey="label" stroke="#9aa3b2" fontSize={11} minTickGap={25} />
                              <YAxis yAxisId="alt" stroke="#10b981" fontSize={11} unit="m" domain={["dataMin - 10", "dataMax + 10"]} />
                              <YAxis
                                yAxisId="pace"
                                orientation="right"
                                stroke="#38bdf8"
                                fontSize={11}
                                reversed={!isCycling}
                                tickFormatter={(v) => (!isCycling && typeof v === "number" ? `${Math.floor(v)}:${Math.round((v % 1) * 60).toString().padStart(2, "0")}` : `${v}`)}
                              />
                              <Tooltip
                                contentStyle={{ background: "#171b24", border: "1px solid #262c37", borderRadius: 8, fontSize: 12 }}
                                formatter={(value: any, name: any) => {
                                  if (name === "Altitud") return [`${value} m`, name];
                                  if (name === "Ritmo" && typeof value === "number") {
                                    const m = Math.floor(value);
                                    const s = Math.round((value - m) * 60);
                                    return [`${m}:${s.toString().padStart(2, "0")} min/km`, name];
                                  }
                                  return [value, name];
                                }}
                              />
                              <Legend wrapperStyle={{ fontSize: 12 }} />
                              <Area yAxisId="alt" type="monotone" dataKey="Altitud" stroke="#10b981" fillOpacity={1} fill="url(#altitudeGradientModal)" strokeWidth={2} />
                              <Line yAxisId="pace" type="monotone" dataKey={isCycling ? "Velocidad" : "Ritmo"} stroke="#38bdf8" strokeWidth={1.8} dot={false} connectNulls />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}

                    {/* Gráfico 3: Cadencia & Zancada */}
                    {activeChart === "cadence_stride" && (
                      <div>
                        <div className="text-xs text-muted" style={{ marginBottom: "var(--space-2)" }}>
                          Evolución continua de cadencia ({isCycling ? "rpm" : "ppm"}) y longitud de zancada (metros).
                        </div>
                        <div style={{ width: "100%", height: 260 }}>
                          <ResponsiveContainer>
                            <LineChart data={continuousChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                              <CartesianGrid stroke="#262c37" strokeDasharray="3 3" />
                              <XAxis dataKey="label" stroke="#9aa3b2" fontSize={11} minTickGap={25} />
                              <YAxis yAxisId="cad" stroke="#10b981" fontSize={11} domain={isCycling ? [50, 120] : [140, 205]} unit={isCycling ? " rpm" : " ppm"} />
                              {continuousChartData.some((p: any) => p.Zancada != null) && (
                                <YAxis yAxisId="stride" orientation="right" stroke="#f59e0b" fontSize={11} domain={[0.6, 2.2]} unit=" m" />
                              )}
                              <Tooltip
                                contentStyle={{ background: "#171b24", border: "1px solid #262c37", borderRadius: 8, fontSize: 12 }}
                                formatter={(value: any, name: any) => {
                                  if (name === "Cadencia") return [`${value} ${isCycling ? "rpm" : "ppm"}`, name];
                                  if (name === "Zancada") return [`${value} m`, name];
                                  return [value, name];
                                }}
                              />
                              <Legend wrapperStyle={{ fontSize: 12 }} />
                              <Line yAxisId="cad" type="monotone" dataKey="Cadencia" stroke="#10b981" strokeWidth={2} dot={timeSeries.length > 50 ? false : { r: 3 }} connectNulls />
                              {continuousChartData.some((p: any) => p.Zancada != null) && (
                                <Line yAxisId="stride" type="monotone" dataKey="Zancada" stroke="#f59e0b" strokeWidth={2} dot={timeSeries.length > 50 ? false : { r: 3 }} connectNulls />
                              )}
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}

                    {/* Gráfico 4: Zonas (VAM o FC) */}
                    {activeChart === "zones" && (zoneDist || hrZoneDist) && (
                      <div>
                        <div className="text-xs text-muted" style={{ marginBottom: "var(--space-2)" }}>
                          {zoneDist && isRunning
                            ? "Minutos acumulados por zona de ritmo (VAM 3:59 min/km)."
                            : "Minutos acumulados por zona de frecuencia cardíaca."}
                        </div>
                        <div style={{ width: "100%", height: 230 }}>
                          <ResponsiveContainer>
                            <BarChart data={zoneDist && isRunning ? zoneChartData : hrZoneChartData} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
                              <CartesianGrid stroke="#262c37" strokeDasharray="3 3" />
                              <XAxis dataKey="name" stroke="#9aa3b2" fontSize={11} />
                              <YAxis stroke="#9aa3b2" fontSize={11} unit=" m" />
                              <Tooltip
                                content={({ active, payload }) => {
                                  if (active && payload && payload.length) {
                                    const item = payload[0].payload;
                                    return (
                                      <div
                                        style={{
                                          backgroundColor: "#171b24",
                                          border: "1px solid #262c37",
                                          padding: "6px 10px",
                                          borderRadius: 6,
                                          fontSize: 12,
                                        }}
                                      >
                                        <div className="font-bold" style={{ color: item.color }}>
                                          {item.name}
                                        </div>
                                        <div>
                                          Tiempo: <strong>{formatSecondsDetailed(item.rawTime)}</strong> ({item.pct}%)
                                        </div>
                                      </div>
                                    );
                                  }
                                  return null;
                                }}
                              />
                              <Bar dataKey="timeMin" radius={[4, 4, 0, 0]}>
                                {(zoneDist && isRunning ? zoneChartData : hrZoneChartData).map((entry, index) => (
                                  <Cell key={`cell-chart-${index}`} fill={entry.color} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PESTAÑA 4: PARCIALES Y VUELTAS (LAPS) */}
              {activeTab === "laps" && laps.length > 0 && (
                <div className="grid gap-4">
                  <div className="surface-raised" style={{ padding: "var(--space-3)", overflowX: "auto" }}>
                    <div className="text-xs uppercase text-muted font-semibold flex items-center gap-1.5" style={{ marginBottom: "var(--space-2)" }}>
                      <ListOrdered size={13} style={{ color: "var(--color-brand)" }} />
                      <span>Tabla de Parciales ({laps.length} vueltas registradas)</span>
                    </div>
                    <table style={{ width: "100%", fontSize: "var(--text-xs)", borderCollapse: "collapse" }}>
                      <thead>
                        <tr style={{ borderBottom: "1px solid var(--color-border)", textAlign: "left", color: "var(--color-text-muted)" }}>
                          <th style={{ padding: "6px 8px" }}>Vuelta #</th>
                          <th style={{ padding: "6px 8px" }}>Distancia</th>
                          <th style={{ padding: "6px 8px" }}>Tiempo</th>
                          <th style={{ padding: "6px 8px" }}>{isSwimming ? "Ritmo /100m" : isCycling ? "Velocidad" : "Ritmo"}</th>
                          <th style={{ padding: "6px 8px" }}>FC Media</th>
                          <th style={{ padding: "6px 8px" }}>{isSwimming ? "Brazadas / SWOLF" : isCycling ? "Potencia / Cadencia" : "Cadencia"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {laps.map((lap: any) => (
                          <tr key={lap.index} style={{ borderBottom: "1px solid var(--color-border)" }}>
                            <td style={{ padding: "6px 8px", fontWeight: 600 }}>#{lap.index}</td>
                            <td style={{ padding: "6px 8px" }}>
                              {lap.distanceKm !== null
                                ? isSwimming
                                  ? `${Math.round(lap.distanceKm * 1000)} m`
                                  : `${lap.distanceKm} km`
                                : "—"}
                            </td>
                            <td style={{ padding: "6px 8px" }}>{formatDurationDetailed(lap.durationMin)}</td>
                            <td style={{ padding: "6px 8px", fontWeight: 700, color: "var(--color-brand)" }}>
                              {isSwimming
                                ? lap.pace100mFormatted || (lap.avgPaceMinKm ? formatPace(lap.avgPaceMinKm) : "—")
                                : isCycling
                                ? lap.avgSpeedKmh ? `${lap.avgSpeedKmh} km/h` : formatPace(lap.avgPaceMinKm)
                                : formatPace(lap.avgPaceMinKm)}
                            </td>
                            <td style={{ padding: "6px 8px", color: lap.avgHeartRate ? "var(--color-danger)" : "inherit" }}>
                              {lap.avgHeartRate ? `${lap.avgHeartRate} lpm` : "—"}
                            </td>
                            <td style={{ padding: "6px 8px" }}>
                              {isSwimming
                                ? `${lap.totalStrokes ? `${lap.totalStrokes} br` : ""}${lap.avgSwolf ? ` · SWOLF ${lap.avgSwolf}` : "—"}`
                                : isCycling
                                ? `${lap.avgPowerWatts ? `${lap.avgPowerWatts} W` : ""}${lap.avgCadence ? ` · ${lap.avgCadence} rpm` : "—"}`
                                : lap.avgCadence ? `${lap.avgCadence} ppm` : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* PESTAÑA: EJERCICIOS EN PARCIALES */}
              {activeTab === "laps" && gym.length > 0 && (
                <div className="grid gap-3">
                  <div className="surface-raised" style={{ padding: "var(--space-4)" }}>
                    <div className="font-semibold text-sm flex items-center gap-2" style={{ marginBottom: "var(--space-3)" }}>
                      <Dumbbell size={16} style={{ color: "var(--color-brand)" }} />
                      Ejercicios y Cargas Realizadas en la Sesión ({gym.length} ejercicios)
                    </div>

                    <div className="grid gap-2">
                      {gym.map((g: any, idx: number) => (
                        <div
                          key={idx}
                          className="surface"
                          style={{
                            padding: "var(--space-3)",
                            borderRadius: "var(--radius-sm)",
                            border: "1px solid var(--color-border)",
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "var(--space-2)",
                          }}
                        >
                          <div>
                            <div className="font-semibold text-sm flex items-center gap-2">
                              {g.completed ? (
                                <CheckCircle2 size={15} style={{ color: "var(--color-success)" }} />
                              ) : (
                                <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "var(--color-text-faint)" }} />
                              )}
                              <span>{g.exerciseName}</span>
                            </div>
                            {g.notes && <div className="text-xs text-muted" style={{ marginTop: 2 }}>{g.notes}</div>}
                          </div>

                          <div className="flex items-center gap-3 text-xs">
                            {g.weightKg != null && (
                              <span className="badge badge-neutral font-bold" style={{ fontSize: "0.75rem" }}>
                                {g.weightKg} kg
                              </span>
                            )}
                            {g.sets != null && g.reps != null && (
                              <span className="text-muted font-medium">
                                {g.sets} series × {g.reps} reps
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "laps" && laps.length === 0 && gym.length === 0 && (
                <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/70 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  No hay parciales ni vueltas registradas en esta sesión.
                </div>
              )}

              {/* PESTAÑA 6: RECUPERACIÓN & CONTEXTO */}
              {activeTab === "readiness" && (
                <div className="grid gap-3">
                  <div className="surface-raised" style={{ padding: "var(--space-4)" }}>
                    <div className="font-semibold text-sm flex items-center gap-2" style={{ marginBottom: "var(--space-3)" }}>
                      <Moon size={16} style={{ color: "var(--color-brand)" }} />
                      Estado de Recuperación del Día ({session.date})
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="surface" style={{ padding: "var(--space-3)", borderRadius: "var(--radius-sm)" }}>
                        <div className="text-xs text-muted">Descanso Noche Previa</div>
                        <div className="text-lg font-bold" style={{ marginTop: 2, color: "var(--color-text)" }}>
                          {sleep?.hours ? `${sleep.hours} horas` : "Sin registro de sueño"}
                        </div>
                        {sleep?.score != null && <div className="text-xs text-faint">Puntuación Zepp: {sleep.score} / 100</div>}
                        {sleep?.quality != null && <div className="text-xs text-faint">Calidad subjetiva: {sleep.quality} / 5</div>}
                      </div>

                      <div className="surface" style={{ padding: "var(--space-3)", borderRadius: "var(--radius-sm)" }}>
                        <div className="text-xs text-muted">Puntuación de Readiness</div>
                        <div
                          className="text-lg font-bold"
                          style={{
                            marginTop: 2,
                            color:
                              readiness?.level === "optimo"
                            ? "var(--color-success)"
                            : readiness?.level === "moderado"
                            ? "var(--color-warning)"
                            : "var(--color-danger)",
                          }}
                        >
                          {readiness?.score ?? 80} / 100
                        </div>
                        <div className="text-xs text-faint">{readiness?.headline ?? "Estado de asimilación normal"}</div>
                      </div>
                    </div>

                    {readiness?.recommendation && (
                      <div
                        style={{
                          marginTop: "var(--space-3)",
                          padding: "var(--space-3)",
                          backgroundColor: "rgba(59, 130, 246, 0.08)",
                          borderRadius: "var(--radius-sm)",
                          border: "1px solid rgba(59, 130, 246, 0.2)",
                          fontSize: "var(--text-xs)",
                          color: "var(--color-text-muted)",
                        }}
                      >
                        <strong style={{ color: "var(--color-brand)" }}>Consejo del Entrenador IA para ese día: </strong>
                        {readiness.recommendation}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {session && (
        <WorkoutShareCardModal
          isOpen={shareCardOpen}
          onClose={() => setShareCardOpen(false)}
          workout={{
            title: session.planned_code || (session.discipline ? DISCIPLINE_LABEL[session.discipline] : "Entrenamiento"),
            discipline: session.discipline || "carrera",
            date: session.date || todayISO(),
            distanceKm: session.distance_km ?? fit?.distanceKm ?? null,
            durationMin: session.duration_min ?? fit?.durationMin ?? null,
            avgPaceMinKm:
              fit?.avgPaceMinKm ??
              (session.distance_km && session.duration_min
                ? session.duration_min / session.distance_km
                : null),
            avgHeartRate: fit?.avgHeartRate ?? fit?.average_heartrate ?? null,
            readinessScore: readiness?.score ?? 88,
            readinessLevel: readiness?.level ?? "Óptimo",
            vamPace: "3:59 min/km",
            rpe: session.rpe ?? null,
          }}
        />
      )}
    </div>
  );
}
