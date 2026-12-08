import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { ParsedCalendarEvent } from "@/lib/ical-parser";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface SessionRow {
  id: number;
  date: string;
  discipline: string;
  distance_km: number | null;
  duration_min: number | null;
  is_long_run: number;
  status: string;
  notes: string | null;
}

export interface CalendarConflictProposal {
  id: string;
  date: string;
  conflictType: "direct_overlap" | "physiological_indirect";
  event: {
    id: string;
    title: string;
    start_time: string;
    end_time: string;
    all_day: number;
    location: string | null;
  };
  currentSession: {
    id: number;
    date: string;
    discipline: string;
    duration_min: number | null;
    distance_km: number | null;
    is_long_run: boolean;
    summary: string;
  };
  proposedChange: {
    title: string;
    description: string;
    recommendedTime: string;
    newDurationMin: number | null;
    adaptationNote: string;
  };
}

const HOLIDAY_KEYWORDS = [
  "festivo",
  "navidad",
  "año nuevo",
  "reyes",
  "constitución",
  "inmaculada",
  "todos los santos",
  "viernes santo",
  "jueves santo",
  "holiday",
  "public holiday",
  "día de",
];

const SOCIAL_OR_LOAD_KEYWORDS = [
  "comida",
  "cena",
  "partido",
  "boda",
  "cumpleaños",
  "fiesta",
  "viaje",
  "vuelo",
  "tren",
  "reunión",
  "evento",
];

function addDaysISO(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function isInformationalHoliday(ev: ParsedCalendarEvent): boolean {
  if (!ev.all_day) return false;
  const lower = (ev.title || "").toLowerCase();
  return HOLIDAY_KEYWORDS.some((kw) => lower.includes(kw));
}

function formatTimeHHMM(isoDateTime: string): string {
  if (!isoDateTime || isoDateTime.length < 16) return "Todo el día";
  return isoDateTime.slice(11, 16);
}

function summarizeSession(s: SessionRow): string {
  const firstLine = (s.notes || "").split("\n")[0]?.trim();
  if (firstLine) return firstLine.slice(0, 90);
  return `${s.discipline.toUpperCase()} (${s.duration_min || 45} min)`;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const weekStart = searchParams.get("weekStart") || new Date().toISOString().slice(0, 10);
    const windowEnd = addDaysISO(weekStart, 13);

    const db = getDb();

    const rawEvents = db
      .prepare<ParsedCalendarEvent>(
        `SELECT id, title, start_time, end_time, all_day, location, description, source
         FROM calendar_events
         WHERE substr(start_time, 1, 10) <= ? AND substr(end_time, 1, 10) >= ?
         ORDER BY start_time ASC`
      )
      .all(windowEnd, weekStart);

    const blockingEvents = rawEvents.filter((ev) => !isInformationalHoliday(ev));

    const sessions = db
      .prepare<SessionRow>(
        `SELECT id, date, discipline, distance_km, duration_min, is_long_run, status, notes
         FROM sessions
         WHERE date >= ? AND date <= ?
         ORDER BY date ASC`
      )
      .all(weekStart, windowEnd);

    const proposals: CalendarConflictProposal[] = [];

    for (const s of sessions) {
      if (s.discipline === "descanso" || s.status === "realizada") continue;

      const dayEvents = blockingEvents.filter((ev) => {
        const startD = ev.start_time.slice(0, 10);
        const endD = ev.end_time.slice(0, 10);
        return startD <= s.date && endD >= s.date;
      });

      if (dayEvents.length > 0) {
        const ev = dayEvents[0];
        const timeStr = ev.all_day ? "Todo el día" : `${formatTimeHHMM(ev.start_time)}h`;
        const isMorningConflict = !ev.all_day && formatTimeHHMM(ev.start_time) < "12:30";
        const recommendedTime = isMorningConflict ? "18:30h" : "09:30h";

        proposals.push({
          id: `${s.date}-${ev.id}`,
          date: s.date,
          conflictType: "direct_overlap",
          event: {
            id: ev.id,
            title: ev.title,
            start_time: ev.start_time,
            end_time: ev.end_time,
            all_day: ev.all_day ? 1 : 0,
            location: ev.location || null,
          },
          currentSession: {
            id: s.id,
            date: s.date,
            discipline: s.discipline,
            duration_min: s.duration_min,
            distance_km: s.distance_km,
            is_long_run: Boolean(s.is_long_run),
            summary: summarizeSession(s),
          },
          proposedChange: {
            title: `Mover sesión a las ${recommendedTime}`,
            description: `${s.date} · Mover ${s.discipline} a las ${recommendedTime} por "${ev.title}" (${timeStr}).`,
            recommendedTime,
            newDurationMin: s.duration_min,
            adaptationNote: `[Agenda ${s.date}] Adaptado a las ${recommendedTime} por evento en calendario: ${ev.title} (${timeStr}).`,
          },
        });
        continue;
      }

      // Indirect physiological conflict: social/heavy event the day before a long run or intervals
      const isKeySession =
        Boolean(s.is_long_run) ||
        (s.notes || "").toLowerCase().includes("intervalos") ||
        (s.notes || "").toLowerCase().includes("r3");

      if (isKeySession) {
        const prevDate = addDaysISO(s.date, -1);
        const prevEvents = blockingEvents.filter((ev) => {
          const startD = ev.start_time.slice(0, 10);
          const lower = (ev.title || "").toLowerCase();
          return startD === prevDate && SOCIAL_OR_LOAD_KEYWORDS.some((kw) => lower.includes(kw));
        });

        if (prevEvents.length > 0) {
          const ev = prevEvents[0];
          const timeStr = ev.all_day ? "Todo el día" : `${formatTimeHHMM(ev.start_time)}h`;
          proposals.push({
            id: `${s.date}-prev-${ev.id}`,
            date: s.date,
            conflictType: "physiological_indirect",
            event: {
              id: ev.id,
              title: ev.title,
              start_time: ev.start_time,
              end_time: ev.end_time,
              all_day: ev.all_day ? 1 : 0,
              location: ev.location || null,
            },
            currentSession: {
              id: s.id,
              date: s.date,
              discipline: s.discipline,
              duration_min: s.duration_min,
              distance_km: s.distance_km,
              is_long_run: Boolean(s.is_long_run),
              summary: summarizeSession(s),
            },
            proposedChange: {
              title: "Ajustar ritmo e hidratación previa",
              description: `${s.date} · Conflicto fisiológico indirecto por "${ev.title}" el ${prevDate} (${timeStr}). Priorizar hidratación y salida suave.`,
              recommendedTime: "09:30h",
              newDurationMin: s.duration_min,
              adaptationNote: `[Agenda ${s.date}] Precaución fisiológica por "${ev.title}" el día previo (${prevDate} ${timeStr}): hidratación extra y arranque progresivo.`,
            },
          });
        }
      }
    }

    return NextResponse.json({
      ok: true,
      weekStart,
      windowEnd,
      eventsChecked: blockingEvents.length,
      proposals,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[CALENDAR_REVIEW_WEEK_GET] Error:", msg);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const action = body.action as "confirm" | "discard" | undefined;
    const proposal = body.proposal as CalendarConflictProposal | undefined;

    if (!action || !proposal) {
      return NextResponse.json({ ok: false, error: "Faltan parámetros action o proposal" }, { status: 400 });
    }

    if (action === "discard") {
      return NextResponse.json({
        ok: true,
        applied: false,
        message: "Propuesta descartada. Se mantiene el plan actual sin cambios.",
      });
    }

    const db = getDb();
    const session = db
      .prepare<SessionRow>("SELECT id, date, discipline, status, notes, duration_min FROM sessions WHERE id = ?")
      .get(proposal.currentSession.id);

    if (!session) {
      return NextResponse.json({ ok: false, error: "Sesión no encontrada" }, { status: 404 });
    }

    if (session.status === "realizada") {
      return NextResponse.json(
        { ok: false, error: "No se puede modificar una sesión ya realizada." },
        { status: 409 }
      );
    }

    const existingNotes = session.notes || "";
    const noteLine = proposal.proposedChange.adaptationNote;
    const updatedNotes = existingNotes.includes(noteLine)
      ? existingNotes
      : `${noteLine}\n\n${existingNotes}`.trim();

    const nextDuration = proposal.proposedChange.newDurationMin ?? session.duration_min;

    db.prepare("UPDATE sessions SET notes = ?, duration_min = ? WHERE id = ?").run(
      updatedNotes,
      nextDuration,
      session.id
    );

    return NextResponse.json({
      ok: true,
      applied: true,
      sessionId: session.id,
      message: "Cambio confirmado y guardado en la base de datos. Listo para enviar a Suunto.",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[CALENDAR_REVIEW_WEEK_POST] Error:", msg);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
