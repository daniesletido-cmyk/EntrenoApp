"use client";

import { useState, useEffect, useCallback } from "react";
import { CalendarRange, CheckCircle2, AlertTriangle, Clock, X, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import type { CalendarConflictProposal } from "@/app/api/calendar/review-week/route";

interface CalendarReviewDraftCardProps {
  weekStart: string;
  onPlanUpdated?: () => void;
}

export function CalendarReviewDraftCard({ weekStart, onPlanUpdated }: CalendarReviewDraftCardProps) {
  const { push } = useToast();
  const toast = useCallback((message: string, type: "success" | "error" | "info" = "info") => {
    push(type, message);
  }, [push]);
  const [loading, setLoading] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [proposals, setProposals] = useState<CalendarConflictProposal[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Record<string, boolean>>({});
  const [lastChecked, setLastChecked] = useState<string | null>(null);

  const checkAgenda = useCallback(
    async (manual = false) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/calendar/review-week?weekStart=${weekStart}&t=${Date.now()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (data.ok) {
          setProposals(data.proposals || []);
          setLastChecked(new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }));
          if (manual) {
            const count = (data.proposals || []).length;
            if (count === 0) {
              toast("Agenda revisada: sin conflictos con tus entrenamientos.", "success");
            } else {
              toast(`Se detectaron ${count} posibles conflictos en tu agenda. Revisa el borrador.`, "info");
            }
          }
        }
      } catch {
        if (manual) {
          toast("No se pudo revisar Google Calendar en este momento.", "error");
        }
      } finally {
        setLoading(false);
      }
    },
    [weekStart, toast]
  );

  useEffect(() => {
    setDismissedIds({});
    void checkAgenda(false);
  }, [checkAgenda]);

  const handleAction = async (proposal: CalendarConflictProposal, action: "confirm" | "discard") => {
    setApplyingId(proposal.id);
    try {
      const res = await fetch("/api/calendar/review-week", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, proposal }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast(data.error || "No se pudo procesar la propuesta.", "error");
        return;
      }
      setDismissedIds((prev) => ({ ...prev, [proposal.id]: true }));
      if (action === "confirm") {
        toast(data.message || "Cambio confirmado y guardado.", "success");
        onPlanUpdated?.();
      } else {
        toast("Propuesta descartada. Se mantiene el plan actual.", "info");
      }
    } catch {
      toast("Error de red al procesar la propuesta.", "error");
    } finally {
      setApplyingId(null);
    }
  };

  const visibleProposals = proposals.filter((p) => !dismissedIds[p.id]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="secondary"
          onClick={() => void checkAgenda(true)}
          disabled={loading}
          className="inline-flex items-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarRange className="w-4 h-4" />}
          <span>Revisar Agenda / Adaptar Semana</span>
        </Button>
        {lastChecked && (
          <span className="text-xs tabular-nums" style={{ color: "var(--color-text-muted)" }}>
            Agenda comprobada a las {lastChecked}
          </span>
        )}
      </div>

      {visibleProposals.length > 0 && (
        <div
          className="rounded-2xl p-4 sm:p-5 space-y-4"
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-warning)",
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: "var(--color-warning-bg)", color: "var(--color-warning)" }}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>
                  Borrador de Adaptación Semanal (Google Calendar)
                </h3>
                <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                  Modo borrador: ningún cambio se aplicará hasta que pulses Confirmar y Aplicar.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void checkAgenda(true)}
              className="p-1.5 rounded-lg hover:opacity-80 transition-opacity"
              aria-label="Volver a comprobar agenda"
              style={{ color: "var(--color-text-muted)" }}
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            {visibleProposals.map((p) => {
              const isBusy = applyingId === p.id;
              return (
                <div
                  key={p.id}
                  className="rounded-xl p-3.5 space-y-3"
                  style={{
                    background: "var(--color-surface-raised)",
                    border: "1px solid var(--color-border)",
                  }}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                      <span
                        className="px-2 py-0.5 rounded-md tabular-nums"
                        style={{ background: "var(--color-warning-bg)", color: "var(--color-warning)" }}
                      >
                        Evento detectado
                      </span>
                      <span className="tabular-nums" style={{ color: "var(--color-text)" }}>
                        {p.event.title} · {p.event.start_time.slice(0, 10)}{" "}
                        {p.event.all_day ? "(Todo el día)" : `(${p.event.start_time.slice(11, 16)}h)`}
                      </span>
                    </div>

                    <div className="flex items-start gap-2 text-xs" style={{ color: "var(--color-text-secondary)" }}>
                      <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span>
                        <strong>Cambio propuesto:</strong> {p.proposedChange.description}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <Button
                      variant="primary"
                      disabled={isBusy}
                      onClick={() => void handleAction(p, "confirm")}
                      className="inline-flex items-center justify-center gap-1.5"
                    >
                      {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>Confirmar y Aplicar</span>
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={isBusy}
                      onClick={() => void handleAction(p, "discard")}
                      className="inline-flex items-center justify-center gap-1.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Descartar / Mantener Plan</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
