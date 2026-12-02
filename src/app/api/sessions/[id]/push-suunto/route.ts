import { NextRequest, NextResponse } from "next/server";
import { getSessionById } from "@/lib/repo/sessions";
import { getSessionSuuntoSync } from "@/lib/repo/suunto-sync";
import { pushSessionToSuunto } from "@/lib/suunto-cloud";
import { buildStructuredWorkoutForSession, buildStructuredWorkoutFitBuffer } from "@/lib/suunto-workout-builder";
import { flushDbPersistence, refreshDbFromBlobIfNewer } from "@/lib/db";

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  await refreshDbFromBlobIfNewer();
  const { id } = await ctx.params;
  const sessionId = Number(id);
  if (!Number.isFinite(sessionId)) {
    return NextResponse.json({ error: "ID de sesión inválido" }, { status: 400 });
  }

  const session = getSessionById(sessionId);
  if (!session) {
    return NextResponse.json({ error: "Sesión no encontrada" }, { status: 404 });
  }

  const format = req.nextUrl.searchParams.get("format");
  if (format === "fit") {
    const isAdapted =
      req.nextUrl.searchParams.get("adaptation") === "1" ||
      Boolean(session.notes && (session.notes.includes("[Ajuste inteligente]") || session.notes.includes("[ADAPTACIÓN]")));
    const effectiveSession =
      isAdapted && !(session.planned_code || "").startsWith("[ADAPTACIÓN]")
        ? { ...session, planned_code: `[ADAPTACIÓN] ${session.planned_code || session.discipline}` }
        : session;
    const fitBuf = buildStructuredWorkoutFitBuffer(effectiveSession);
    // Generar nombre de archivo ASCII estricto para Safari iOS / Suunto App
    const asciiTitle = (effectiveSession.planned_code || effectiveSession.discipline)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .replace(/_+/g, "_")
      .slice(0, 36);
    const filename = `${session.date}_${asciiTitle || "entreno"}.fit`;

    return new NextResponse(new Uint8Array(fitBuf), {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Content-Length": String(fitBuf.length),
        "Cache-Control": "no-cache, no-store, must-revalidate",
        "Pragma": "no-cache",
        "Expires": "0",
        "Content-Transfer-Encoding": "binary",
      },
    });
  }

  const syncRecord = getSessionSuuntoSync(sessionId) ?? null;
  const structuredPreview = buildStructuredWorkoutForSession(session);
  return NextResponse.json({ syncRecord, structuredPreview });
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const sessionId = Number(id);
  if (!Number.isFinite(sessionId)) {
    return NextResponse.json({ error: "ID de sesión inválido" }, { status: 400 });
  }

  try {
    await refreshDbFromBlobIfNewer();
    const body = await req.json().catch(() => null);
    const override =
      body && (body.overrideSession || body.isAdaptation)
        ? {
            ...(body.overrideSession || {}),
            isAdaptation: Boolean(body.isAdaptation),
          }
        : undefined;
    const result = await pushSessionToSuunto(sessionId, override);
    await flushDbPersistence();
    if (!result.success) {
      return NextResponse.json(result, { status: result.needsReauth ? 401 : 400 });
    }
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Error al enviar entrenamiento a Suunto";
    return NextResponse.json({ success: false, error: msg, message: msg }, { status: 400 });
  }
}
