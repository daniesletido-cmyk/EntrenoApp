import { NextRequest, NextResponse } from "next/server";
import { computeDailyReadiness } from "@/lib/readiness";
import { addDays, todayISO } from "@/lib/dates";
import { flushDbPersistence, getDb, refreshDbFromBlobIfNewer } from "@/lib/db";
import {
  isSupabaseConfigured,
  fetchSleepFromSupabase,
  fetchDailyReadinessFromSupabase,
  upsertDailyReadinessToSupabase,
} from "@/lib/supabase";
import { upsertSleepLog } from "@/lib/repo/sleep";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
};

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date") ?? todayISO();
  try {
    await refreshDbFromBlobIfNewer();

    // Sincronizar datos reales de sueño y base matutina desde Supabase antes de calcular
    if (isSupabaseConfigured()) {
      try {
        const cloudSleep = await fetchSleepFromSupabase(addDays(date, -30), date);
        if (cloudSleep && cloudSleep.length > 0) {
          for (const row of cloudSleep) {
            upsertSleepLog({
              date: row.date,
              hours: row.hours ?? undefined,
              score: row.score ?? undefined,
              quality: row.quality ?? undefined,
              deep_min: row.deep_min ?? undefined,
              rem_min: row.rem_min ?? undefined,
              light_min: row.light_min ?? undefined,
              awake_min: row.awake_min ?? undefined,
              resting_hr: row.resting_hr ?? undefined,
              hrv_rmssd: row.hrv_rmssd ?? undefined,
              respiratory_rate: row.respiratory_rate ?? undefined,
              sleep_start: row.sleep_start ?? undefined,
              sleep_end: row.sleep_end ?? undefined,
              efficiency: row.efficiency ?? undefined,
              nap_min: row.nap_min ?? undefined,
              nap_count: row.nap_count ?? undefined,
              nap_notes: row.nap_notes ?? undefined,
              notes: row.notes ?? undefined,
              source: row.source ?? "zepp",
            });
          }
        }

        const cloudReadiness = await fetchDailyReadinessFromSupabase(date);
        if (cloudReadiness) {
          const db = getDb();
          db.exec(`
            CREATE TABLE IF NOT EXISTS daily_recovery (
              user_id TEXT NOT NULL DEFAULT 'default_user',
              date TEXT NOT NULL,
              morning_base_score INTEGER NOT NULL,
              sleep_sync_at TEXT,
              training_strain_pct INTEGER NOT NULL DEFAULT 0,
              fatigue_penalty_pct INTEGER NOT NULL DEFAULT 0,
              current_score INTEGER NOT NULL,
              strain_breakdown TEXT,
              updated_at TEXT NOT NULL,
              PRIMARY KEY (user_id, date)
            )
          `);
          db.prepare(
            `INSERT INTO daily_recovery (
              user_id, date, morning_base_score, sleep_sync_at, training_strain_pct, fatigue_penalty_pct, current_score, strain_breakdown, updated_at
            ) VALUES ('default_user', ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, date) DO UPDATE SET
              morning_base_score = excluded.morning_base_score,
              sleep_sync_at = excluded.sleep_sync_at`
          ).run(
            cloudReadiness.date,
            cloudReadiness.morning_base_score,
            cloudReadiness.sleep_sync_at,
            cloudReadiness.training_strain_pct,
            cloudReadiness.fatigue_penalty_pct,
            cloudReadiness.current_score,
            JSON.stringify(cloudReadiness.strain_breakdown ?? []),
            cloudReadiness.updated_at || new Date().toISOString()
          );
        }
      } catch (cloudErr) {
        console.warn("[Readiness GET] Aviso sincronizando con Supabase:", cloudErr);
      }
    }

    const readiness = computeDailyReadiness(date);

    // Persistir resultado determinista en Supabase y Vercel Blob
    if (isSupabaseConfigured()) {
      try {
        const db = getDb();
        const row = db
          .prepare<{
            morning_base_score: number;
            sleep_sync_at: string | null;
            training_strain_pct: number;
            fatigue_penalty_pct: number;
            current_score: number;
            strain_breakdown: string | null;
            updated_at: string;
          }>("SELECT * FROM daily_recovery WHERE user_id = 'default_user' AND date = ?")
          .get(date);
        if (row) {
          await upsertDailyReadinessToSupabase({
            date,
            morning_base_score: row.morning_base_score,
            sleep_sync_at: row.sleep_sync_at,
            training_strain_pct: row.training_strain_pct,
            fatigue_penalty_pct: row.fatigue_penalty_pct,
            current_score: row.current_score,
            strain_breakdown: readiness.stats.strainBreakdown ?? [],
            updated_at: row.updated_at,
          });
        }
      } catch {}
    }

    try {
      await flushDbPersistence();
    } catch {}

    return NextResponse.json({ readiness }, { headers: NO_CACHE_HEADERS });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Error calculando readiness" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
