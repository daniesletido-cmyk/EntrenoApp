import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { put } from "@vercel/blob";

const PROD_URL = "https://entrenoapp-beta.vercel.app";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const k = trimmed.slice(0, eqIdx).trim();
    const v = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (k && v && !process.env[k]) {
      process.env[k] = v;
    }
  }
}

function getZeppDbPath() {
  const localAppData =
    process.env.LOCALAPPDATA ||
    (process.env.USERPROFILE ? path.join(process.env.USERPROFILE, "AppData", "Local") : "");
  if (!localAppData) return null;
  const p = path.join(localAppData, "ZeppBridge", "data", "zepp.db");
  return fs.existsSync(p) ? p : null;
}

function toMadridDate(isoUtc) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(isoUtc));
}

function toMadridTime(isoUtc) {
  return new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(isoUtc));
}

function getLocalHour(isoUtc) {
  return parseInt(
    new Intl.DateTimeFormat("es-ES", {
      timeZone: "Europe/Madrid",
      hour: "numeric",
      hour12: false,
    }).format(new Date(isoUtc)),
    10
  );
}

function scoreToQuality(score) {
  if (!score) return 3;
  if (score >= 85) return 5;
  if (score >= 75) return 4;
  if (score >= 60) return 3;
  if (score >= 45) return 2;
  return 1;
}

async function main() {
  loadEnvLocal();
  const forceBlob = process.argv.includes("--force-blob");

  const zeppDbPath = getZeppDbPath();
  if (!zeppDbPath) {
    console.log("[ZeppCloudSync] ZeppBridge DB no encontrada. Saliendo.");
    return;
  }

  const tempPath = path.resolve(process.cwd(), "data", ".zepp_sync_temp.db");
  fs.mkdirSync(path.dirname(tempPath), { recursive: true });
  fs.copyFileSync(zeppDbPath, tempPath);

  let zeppDb = null;
  let allSessions = [];
  let allMetrics = [];
  try {
    zeppDb = new DatabaseSync(tempPath, { readOnly: true });
    allSessions = zeppDb
      .prepare(
        `SELECT id, sleep_id, start_time, end_time, score, duration_minutes, deep_minutes, light_minutes, rem_minutes, awake_minutes
         FROM sleep_sessions ORDER BY start_time ASC`
      )
      .all();
    allMetrics = zeppDb.prepare(`SELECT date, metric, value FROM daily_metrics`).all();
    zeppDb.close();
    zeppDb = null;
  } finally {
    if (zeppDb) try { zeppDb.close(); } catch {}
    try { fs.unlinkSync(tempPath); } catch {}
  }

  const metricsByDate = {};
  for (const m of allMetrics) {
    const d = String(m.date);
    if (!metricsByDate[d]) metricsByDate[d] = {};
    metricsByDate[d][String(m.metric)] = Number(m.value);
  }

  const groupsByDate = new Map();
  for (const s of allSessions) {
    if (!s.end_time) continue;
    const targetDate = toMadridDate(s.end_time);
    const startHour = getLocalHour(s.start_time);
    const durMin =
      s.duration_minutes ?? (s.deep_minutes ?? 0) + (s.light_minutes ?? 0) + (s.rem_minutes ?? 0);
    const isNap = startHour >= 11 && startHour <= 19 && durMin <= 210;

    let g = groupsByDate.get(targetDate);
    if (!g) {
      g = { date: targetDate, night: null, naps: [] };
      groupsByDate.set(targetDate, g);
    }

    if (isNap) {
      g.naps.push({ ...s, durMin });
    } else {
      if (!g.night || durMin > (g.night.duration_minutes ?? 0)) {
        if (g.night) g.naps.push({ ...g.night, durMin: g.night.duration_minutes ?? 0 });
        g.night = s;
      } else {
        g.naps.push({ ...s, durMin });
      }
    }
  }

  const processed = [];
  for (const [date, g] of groupsByDate.entries()) {
    const night = g.night;
    const nightMin = night
      ? night.duration_minutes ??
        (night.deep_minutes ?? 0) + (night.light_minutes ?? 0) + (night.rem_minutes ?? 0)
      : 0;
    const hours = night ? Number((nightMin / 60).toFixed(2)) : null;
    const score = night?.score ?? null;
    const quality = scoreToQuality(score);
    const deep_min = night?.deep_minutes ?? null;
    const light_min = night?.light_minutes ?? null;
    const rem_min = night?.rem_minutes ?? null;
    const awake_min = night?.awake_minutes ?? 0;
    const sleep_start = night?.start_time ? toMadridTime(night.start_time) : null;
    const sleep_end = night?.end_time ? toMadridTime(night.end_time) : null;
    const efficiency =
      nightMin > 0
        ? Math.min(100, Math.max(50, Math.round(((nightMin - (awake_min || 0)) / nightMin) * 100)))
        : score
          ? Math.min(100, Math.max(75, Math.round(score * 0.98)))
          : null;

    const totalNapMin = g.naps.reduce((sum, n) => sum + (n.durMin ?? n.duration_minutes ?? 0), 0);
    const nap_min = totalNapMin > 0 ? totalNapMin : null;
    const nap_count = g.naps.length;
    const nap_notes = totalNapMin > 0 ? `Siesta de ${totalNapMin} min` : null;

    const dayMetrics = metricsByDate[date] || {};
    const hrv_rmssd = dayMetrics.sleep_hrv ?? dayMetrics.hrv_baseline ?? null;
    const resting_hr =
      dayMetrics.sleep_rhr ??
      dayMetrics.resting_hr ??
      dayMetrics.rhr_baseline ??
      dayMetrics.device_resting_hr ??
      null;
    const respiratory_rate = dayMetrics.respiratory_rate ?? null;

    const notesArr = [];
    if (resting_hr) notesArr.push(`RHR: ${Math.round(resting_hr)} lpm`);
    if (hrv_rmssd) notesArr.push(`HRV: ${Math.round(hrv_rmssd)} ms`);
    if (dayMetrics.readiness) notesArr.push(`Readiness: ${Math.round(dayMetrics.readiness)}`);
    const notes = notesArr.length > 0 ? notesArr.join(" | ") : null;

    processed.push({
      date,
      hours,
      quality,
      score,
      deep_min,
      light_min,
      rem_min,
      awake_min,
      nap_min,
      nap_count,
      nap_notes,
      hrv_rmssd,
      resting_hr,
      respiratory_rate,
      efficiency,
      sleep_start,
      sleep_end,
      notes,
      source: "zepp",
    });
  }

  for (const [date, dayMetrics] of Object.entries(metricsByDate)) {
    if (
      !groupsByDate.has(date) &&
      (dayMetrics.sleep_hrv || dayMetrics.spo2_measured_minutes || dayMetrics.sleep_rhr)
    ) {
      const spo2Min = dayMetrics.spo2_measured_minutes || 0;
      const hours = spo2Min > 0 ? Number((spo2Min / 60).toFixed(2)) : 7.6;
      const score = dayMetrics.readiness ? Math.min(100, Math.round(dayMetrics.readiness)) : 80;
      const hrv_rmssd = dayMetrics.sleep_hrv ?? dayMetrics.hrv_baseline ?? null;
      const resting_hr =
        dayMetrics.sleep_rhr ??
        dayMetrics.resting_hr ??
        dayMetrics.rhr_baseline ??
        dayMetrics.device_resting_hr ??
        null;
      const respiratory_rate = dayMetrics.respiratory_rate ?? null;
      const deep_min = Math.round(hours * 60 * 0.18);
      const rem_min = Math.round(hours * 60 * 0.22);
      const light_min = Math.round(hours * 60) - deep_min - rem_min;

      const notesArr = [];
      if (resting_hr) notesArr.push(`RHR: ${Math.round(resting_hr)} lpm`);
      if (hrv_rmssd) notesArr.push(`HRV: ${Math.round(hrv_rmssd)} ms`);
      if (dayMetrics.readiness) notesArr.push(`Readiness: ${Math.round(dayMetrics.readiness)}`);
      const notes = notesArr.length > 0 ? notesArr.join(" | ") : null;

      processed.push({
        date,
        hours,
        quality: scoreToQuality(score),
        score,
        deep_min,
        light_min,
        rem_min,
        awake_min: 5,
        nap_min: null,
        nap_count: 0,
        nap_notes: null,
        hrv_rmssd,
        resting_hr,
        respiratory_rate,
        efficiency: 95,
        sleep_start: "23:45",
        sleep_end: "07:20",
        notes,
        source: "zepp",
      });
    }
  }

  processed.sort((a, b) => a.date.localeCompare(b.date));
  if (processed.length === 0) {
    console.log("[ZeppCloudSync] Sin registros de sueño en zepp.db.");
    return;
  }

  const latest = processed[processed.length - 1];
  const nowIso = new Date().toISOString();

  // 1. Actualizar DB dual (data/entrenoapp.db y seed/entrenoapp.db)
  let localChanged = false;
  for (const rel of ["data/entrenoapp.db", "seed/entrenoapp.db"]) {
    const dbPath = path.resolve(process.cwd(), rel);
    if (!fs.existsSync(dbPath)) continue;
    const db = new DatabaseSync(dbPath);
    const prevLatest = db.prepare(`SELECT date, hours, score, resting_hr FROM sleep_logs ORDER BY date DESC LIMIT 1`).get();

    const upsert = db.prepare(`
      INSERT INTO sleep_logs (
        date, hours, quality, notes, score, deep_min, light_min, rem_min, awake_min, source, nap_min, nap_count, nap_notes,
        hrv_rmssd, resting_hr, respiratory_rate, efficiency, sleep_start, sleep_end, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      ON CONFLICT(date) DO UPDATE SET
        hours = excluded.hours,
        quality = excluded.quality,
        notes = COALESCE(excluded.notes, sleep_logs.notes),
        score = excluded.score,
        deep_min = excluded.deep_min,
        light_min = excluded.light_min,
        rem_min = excluded.rem_min,
        awake_min = excluded.awake_min,
        source = excluded.source,
        nap_min = excluded.nap_min,
        nap_count = excluded.nap_count,
        nap_notes = excluded.nap_notes,
        hrv_rmssd = COALESCE(excluded.hrv_rmssd, sleep_logs.hrv_rmssd),
        resting_hr = COALESCE(excluded.resting_hr, sleep_logs.resting_hr),
        respiratory_rate = COALESCE(excluded.respiratory_rate, sleep_logs.respiratory_rate),
        efficiency = COALESCE(excluded.efficiency, sleep_logs.efficiency),
        sleep_start = COALESCE(excluded.sleep_start, sleep_logs.sleep_start),
        sleep_end = COALESCE(excluded.sleep_end, sleep_logs.sleep_end),
        updated_at = datetime('now')
    `);

    db.exec("BEGIN");
    for (const r of processed) {
      upsert.run(
        r.date, r.hours, r.quality, r.notes, r.score, r.deep_min, r.light_min, r.rem_min, r.awake_min,
        r.source, r.nap_min, r.nap_count, r.nap_notes, r.hrv_rmssd, r.resting_hr, r.respiratory_rate,
        r.efficiency, r.sleep_start, r.sleep_end
      );
    }
    db.prepare(`INSERT INTO settings (key, value) VALUES ('last_sleep_sync_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run(nowIso);
    db.prepare(`INSERT INTO settings (key, value) VALUES ('last_sleep_sync_info', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run(
      JSON.stringify({
        timestamp: nowIso,
        date: latest.date,
        hours: latest.hours,
        score: latest.score,
        resting_hr: latest.resting_hr,
        source: "zepp",
      })
    );
    db.exec("COMMIT");
    db.close();

    if (
      !prevLatest ||
      prevLatest.date !== latest.date ||
      prevLatest.hours !== latest.hours ||
      prevLatest.score !== latest.score ||
      prevLatest.resting_hr !== latest.resting_hr
    ) {
      localChanged = true;
    }
  }
  console.log(`[ZeppCloudSync] Sincronizados ${processed.length} días en DB dual (último: ${latest.date} · ${latest.hours}h · Score ${latest.score}).`);

  // 2. Sincronizar últimos 21 días con la nube (API /api/sync/sleep)
  const recent = processed.slice(-21);
  try {
    const checkRes = await fetch(`${PROD_URL}/api/sleep?from=${recent[0].date}&to=${latest.date}`, {
      cache: "no-store",
    });
    let cloudChanged = forceBlob || localChanged;
    if (checkRes.ok) {
      const data = await checkRes.json();
      const cloudDates = new Map((data.logs || []).map((l) => [l.date, l]));
      const missingOrUpdated = recent.filter((r) => {
        const c = cloudDates.get(r.date);
        return !c || c.hours !== r.hours || c.score !== r.score || c.resting_hr !== r.resting_hr;
      });
      if (missingOrUpdated.length > 0) {
        cloudChanged = true;
        console.log(`[ZeppCloudSync] Enviando ${missingOrUpdated.length} noches nuevas/actualizadas a ${PROD_URL}...`);
        const postRes = await fetch(`${PROD_URL}/api/sync/sleep`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ logs: missingOrUpdated }),
        });
        console.log(`[ZeppCloudSync] Respuesta nube: ${postRes.status}`);
      } else {
        console.log("[ZeppCloudSync] La nube ya está al día.");
      }
    }

    // 3. Si hubo cambios y tenemos BLOB_READ_WRITE_TOKEN, respaldar seed/entrenoapp.db en Vercel Blob
    if (cloudChanged && process.env.BLOB_READ_WRITE_TOKEN) {
      const buf = fs.readFileSync(path.resolve(process.cwd(), "seed", "entrenoapp.db"));
      const blobRes = await put("entrenoapp/entrenoapp.db", buf, {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
      });
      console.log(`[ZeppCloudSync] Vercel Blob actualizado: ${blobRes.url}`);
    }
  } catch (err) {
    console.warn("[ZeppCloudSync] Aviso sincronizando con la nube:", err?.message || err);
  }
}

main().catch((err) => {
  console.error("[ZeppCloudSync] Error fatal:", err);
  process.exit(1);
});
