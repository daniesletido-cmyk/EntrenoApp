import { listSessionsBetween, SessionRow } from "@/lib/repo/sessions";
import { listSleepBetween, SleepRow } from "@/lib/repo/sleep";
import { addDays, weekStartOf } from "@/lib/dates";
import { getDb } from "@/lib/db";

export interface ReadinessFactor {
  id: "sleep" | "acute_fatigue" | "weekly_load";
  title: string;
  score: number; // 0 a 100
  status: "optimo" | "bueno" | "moderado" | "bajo";
  badge: string;
  headline: string;
  detail: string;
  metrics: { label: string; value: string }[];
}

export type VerdictType = "push" | "maintain" | "reduce" | "rest";

export interface ReadinessVerdict {
  type: VerdictType;
  badgeLabel: string;
  tone: "success" | "brand" | "warning" | "danger";
  title: string;
  description: string;
  actionGuidance: string;
  canPushMore: boolean;
  shouldRest: boolean;
  paceAdvice: {
    r0: string; // >5:23 (5:25 - 5:50)
    r1: string; // 5:23 - 4:59
    r2: string; // 4:59 - 4:35
    r3: string; // 4:23 - 4:11
    rmc: string; // 5:00 - 5:15
    activeRecommendation: string;
  };
}

export interface ProposedMicroAdjustment {
  sessionId: number;
  date: string;
  discipline: string;
  originalPlannedCode: string | null;
  suggestedDiscipline: string;
  suggestedPlannedCode: string | null;
  suggestedPaceGuidance: string | null;
  action: "modulate_run" | "convert_recovery" | "convert_rest" | "modulate_wod" | "boost_session";
  reason: string;
  isApplied: boolean;
}

export interface DailyReadiness {
  date: string;
  score: number; // 0 a 100
  level: "optimo" | "bueno" | "moderado" | "bajo";
  levelLabel: string;
  tone: "success" | "brand" | "warning" | "danger";
  headline: string;
  summary: string;
  coachAdvice: string;
  verdict: ReadinessVerdict;
  proposedMicroAdjustments: ProposedMicroAdjustment[];
  factors: ReadinessFactor[];
  stats: {
    sleepHours: number | null;
    sleepScore: number | null;
    sleepQuality: number | null;
    sleepTrend3dAvg: number | null;
    napMin: number | null;
    totalSleepHours: number | null;
    hrvMs?: number | null;
    hrvBaseline?: number | null;
    restingHr?: number | null;
    rhrBaseline?: number | null;
    respRate?: number | null;
    respBaseline?: number | null;
    lastSyncDate?: string | null;
    morningBaseScore?: number;
    trainingStrainPct?: number;
    fatiguePenaltyPct?: number;
    strainBreakdown?: { label: string; pct: number }[];
    todayTrained?: boolean;
    todayLoad?: number;
    yesterdayTrained: boolean;
    yesterdayDiscipline: string | null;
    yesterdayRpe: number | null;
    last48hLoad: number;
    prevWeekCompletedSessions: number;
    prevWeekLoad: number;
    todayDiscipline: string | null;
    todayPlannedCode: string | null;
  };
}

function avg(nums: number[]): number | null {
  const valid = nums.filter((n) => Number.isFinite(n));
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

function sessionLoad(s: SessionRow): number {
  if ((s.status !== "realizada" && s.status !== "parcial") || !s.rpe || !s.duration_min) return 0;
  return s.rpe * s.duration_min;
}

function getSportSpecificReadinessAdvice(
  overallScore: number,
  todaySession: SessionRow | null
): {
  verdictType: VerdictType;
  verdictBadgeLabel: string;
  verdictTitle: string;
  verdictDesc: string;
  actionGuidance: string;
  coachAdvice: string;
  activeRecPace: string;
} {
  const discipline = todaySession?.discipline ?? "descanso";
  const code = todaySession?.planned_code ? ` · ${todaySession.planned_code}` : "";
  const name = todaySession ? `${todaySession.discipline}${code}` : "descanso";

  if (overallScore >= 82) {
    const verdictType: VerdictType = "push";
    const verdictBadgeLabel = "PUEDES APRETAR MÁS";
    const verdictTitle = "Luz Verde Total · Máxima Capacidad";
    const verdictDesc = "Recuperación plena y sistema nervioso fresco. Tienes luz verde para dar el 100% en tu sesión programada.";
    const activeRecPace = "Zona alta / Ritmo rápido / Cargas al 100%";

    let actionGuidance = "";
    let coachAdvice = "";

    switch (discipline) {
      case "crossfit":
        actionGuidance = `Hoy toca CrossFit (${todaySession?.planned_code || "WOD + Skill"}): Depósito de energía al 100% y sistema neuromuscular fresco. Tienes luz verde para dar máxima intensidad en el WOD, clavar ritmos altos y atacar las transiciones con agresividad (RPE 8.5–9).`;
        coachAdvice = `Hoy toca CrossFit (${todaySession?.planned_code || "WOD"}): Tienes luz verde total para afrontar el entrenamiento con máxima intensidad, controlando la técnica en fatiga.`;
        break;
      case "carrera":
        actionGuidance = `Hoy toca Carrera (${todaySession?.planned_code || "Running"}): Piernas frescas y pulso basal descansado. Puedes rodar con soltura en la parte rápida de tu zona objetivo (R1 a 5:00 min/km, buscar R2 a 4:35 min/km o clavar RMC a 5:00–5:15 min/km).`;
        coachAdvice = `Hoy toca Carrera (${todaySession?.planned_code || "Running"}): Tus piernas están frescas y el pulso descansado. Puedes buscar la parte más rápida de tus zonas VAM con total soltura.`;
        break;
      case "gimnasio":
        actionGuidance = `Hoy toca Fuerza / Gimnasio (${todaySession?.planned_code || "Pesas"}): Recuperación neuromuscular óptima. Puedes mover los pesos objetivo con máxima aceleración concéntrica y añadir 2.5–5 kg si la técnica en básicos es sólida (RIR 1-2).`;
        coachAdvice = `Hoy toca Gimnasio (${todaySession?.planned_code || "Pesas"}): Luz verde total para mover los pesos objetivo con técnica firme y buscar tu mejor rendimiento en los básicos.`;
        break;
      case "natacion":
        actionGuidance = `Hoy toca Natación (${todaySession?.planned_code || "Piscina"}): Energía y coordinación al máximo. Excelente día para meter metros de calidad, buscando brazadas potentes, óptimo deslizamiento y ritmo constante por /100m.`;
        coachAdvice = `Hoy toca Natación (${todaySession?.planned_code || "Piscina"}): Excelente coordinación para deslizar bien en el agua y mantener brazadas eficientes.`;
        break;
      case "ciclismo":
        actionGuidance = `Hoy toca Ciclismo (${todaySession?.planned_code || "Bici"}): Frescura muscular total. Tienes luz verde para sostener vatios altos en subidas o tramos de tempo y rodar ágil a 85–95 rpm.`;
        coachAdvice = `Hoy toca Ciclismo (${todaySession?.planned_code || "Bici"}): Buenas piernas para rodar a ritmo vivo y mantener una cadencia fluida.`;
        break;
      case "caminata":
        actionGuidance = `Hoy toca Caminata / Senderismo (${todaySession?.planned_code || "Caminata"}): Excelente activación aeróbica sin impacto articular. Mantén un paso ágil y constante para oxigenar la musculatura.`;
        coachAdvice = `Hoy toca Caminata: Actividad aeróbica perfecta para sumar movimiento activo sin fatiga articular.`;
        break;
      case "descanso":
        actionGuidance = `Hoy es día de Descanso programado: Supercompensación óptima. Tu cuerpo está asimilando la carga acumulada y recargando glucógeno al 100% para los próximos entrenos.`;
        coachAdvice = `Día de descanso programado: Aprovecha para recuperar profundamente y llegar fresco a la siguiente sesión.`;
        break;
      default:
        actionGuidance = `Hoy toca ${todaySession?.planned_code || "Entrenamiento"}: Luz verde total. Tienes los depósitos llenos y la energía al máximo para rendir al 100%.`;
        coachAdvice = `Día perfecto para entrenar con calidad y aprovechar tu excelente recuperación.`;
        break;
    }

    return { verdictType, verdictBadgeLabel, verdictTitle, verdictDesc, actionGuidance, coachAdvice, activeRecPace };
  } else if (overallScore >= 66) {
    const verdictType: VerdictType = "maintain";
    const verdictBadgeLabel = "MANTÉN EL RITMO";
    const verdictTitle = "Buen Tono · Ritmo Crucero";
    const verdictDesc = "Nivel de energía y recuperación equilibrado. Cumple el entrenamiento programado según lo planeado.";
    const activeRecPace = "Ritmo planificado / RPE 6-7";

    let actionGuidance = "";
    let coachAdvice = "";

    switch (discipline) {
      case "crossfit":
        actionGuidance = `Hoy toca CrossFit (${todaySession?.planned_code || "WOD"}): Nivel de energía estable. Completa el WOD a ritmo crucero constante (RPE 7-8), gestionando bien las pausas y sin quemarte en las primeras rondas.`;
        coachAdvice = `Hoy toca CrossFit (${todaySession?.planned_code || "WOD"}): Mantén un ritmo sostenido y buena técnica en cada movimiento.`;
        break;
      case "carrera":
        actionGuidance = `Hoy toca Carrera (${todaySession?.planned_code || "Running"}): Tono físico estable. Cumple con precisión los ritmos pautados en tu zona VAM (R1 a 5:15–5:23 min/km) manteniendo RPE 5–7 sin forzar de más.`;
        coachAdvice = `Hoy toca Carrera (${todaySession?.planned_code || "Running"}): Mantén el plan pautado y rueda con fluidez sin exceder los ritmos objetivo.`;
        break;
      case "gimnasio":
        actionGuidance = `Hoy toca Fuerza / Gimnasio (${todaySession?.planned_code || "Pesas"}): Buen tono muscular. Cumple las series y repeticiones prescritas manteniendo RIR 2 y descansos completos entre series.`;
        coachAdvice = `Hoy toca Gimnasio (${todaySession?.planned_code || "Pesas"}): Ejecuta las series pautadas con técnica impecable y buena recuperación entre series.`;
        break;
      case "natacion":
        actionGuidance = `Hoy toca Natación (${todaySession?.planned_code || "Piscina"}): Tono aeróbico adecuado. Sigue la pauta de metros e intervalos buscando ritmo constante y buen SWOLF.`;
        coachAdvice = `Hoy toca Natación (${todaySession?.planned_code || "Piscina"}): Concéntrate en la fluidez del nado y la respiración regular.`;
        break;
      case "ciclismo":
        actionGuidance = `Hoy toca Ciclismo (${todaySession?.planned_code || "Bici"}): Buen nivel de energía. Rueda en zona Z2 aeróbica con cadencia ágil y cómoda sin sobrepasar el umbral.`;
        coachAdvice = `Hoy toca Ciclismo (${todaySession?.planned_code || "Bici"}): Mantén un pedaleo redondo y constante a lo largo de la ruta.`;
        break;
      case "caminata":
        actionGuidance = `Hoy toca Caminata (${todaySession?.planned_code || "Caminata"}): Paso continuo y cómodo para favorecer el retorno venoso y la quema aeróbica.`;
        coachAdvice = `Hoy toca Caminata: Mantén un paso regular y oxigenante.`;
        break;
      case "descanso":
        actionGuidance = `Hoy es día de Descanso programado: Recuperación adecuada. Mantén una buena hidratación y nutrición equilibrada para llegar a punto mañana.`;
        coachAdvice = `Día de descanso: Asimilando el trabajo de la semana.`;
        break;
      default:
        actionGuidance = `Sesión prevista: ${name}. Mantén las intensidades pautadas y RPE entre 5 y 7 según el plan.`;
        coachAdvice = `Sesión prevista: ${name}. Mantén el plan pautado y escucha a tu cuerpo en el calentamiento.`;
        break;
    }

    return { verdictType, verdictBadgeLabel, verdictTitle, verdictDesc, actionGuidance, coachAdvice, activeRecPace };
  } else if (overallScore >= 48) {
    const verdictType: VerdictType = "reduce";
    const verdictBadgeLabel = "BAJA LA INTENSIDAD";
    const verdictTitle = "Precaución · Modula la Carga";
    const verdictDesc = "Existe fatiga muscular residual o descanso incompleto. Conviene adaptar la sesión para no sobrecargar el organismo.";
    const activeRecPace = "Ritmo regenerativo / RPE 4-5";

    let actionGuidance = "";
    let coachAdvice = "";

    switch (discipline) {
      case "crossfit":
        actionGuidance = `Hoy toca CrossFit (${todaySession?.planned_code || "WOD"}): Fatiga acumulada detectada. Modula la intensidad del WOD: baja el ritmo a RPE 6, escala cargas o impactos si lo necesitas y prioriza técnica limpia sobre cronómetro.`;
        coachAdvice = `Hoy toca CrossFit (${todaySession?.planned_code || "WOD"}): Calienta 5-10 min extra y no busques ir al fallo; entrena con margen de seguridad.`;
        break;
      case "carrera":
        actionGuidance = `Hoy toca Carrera (${todaySession?.planned_code || "Running"}): Fatiga o deuda de sueño detectada. Rueda exclusivamente en zona R0/R1 regenerativa (>5:25 min/km, ej. 5:35–5:50 min/km) a RPE ≤ 5 sin meter series ni cambios de ritmo.`;
        coachAdvice = `Hoy toca Carrera (${todaySession?.planned_code || "Running"}): Si notas pesadez o pulso alto, reduce ritmos a trote conversacional suave (RPE 4-5).`;
        break;
      case "gimnasio":
        actionGuidance = `Hoy toca Fuerza / Gimnasio (${todaySession?.planned_code || "Pesas"}): Fatiga neuromuscular. Trabaja con pesos submáximos dejando 3–4 repeticiones en recámara (RIR 3-4) y evita series al fallo.`;
        coachAdvice = `Hoy toca Gimnasio (${todaySession?.planned_code || "Pesas"}): Prioriza la calidad técnica y no fuerces kilos extras hoy.`;
        break;
      case "natacion":
        actionGuidance = `Hoy toca Natación (${todaySession?.planned_code || "Piscina"}): Energía moderada. Realiza un nado suave y continuo sin series lácticas, buscando soltar hombros y espalda.`;
        coachAdvice = `Hoy toca Natación (${todaySession?.planned_code || "Piscina"}): Nado regenerativo para soltar tensión articular.`;
        break;
      case "ciclismo":
        actionGuidance = `Hoy toca Ciclismo (${todaySession?.planned_code || "Bici"}): Fatiga en piernas. Rueda suave en llano en Z1/Z2 regenerativo con desarrollo blando y cadencia suelta.`;
        coachAdvice = `Hoy toca Ciclismo (${todaySession?.planned_code || "Bici"}): Pedaleo regenerativo sin forzar en repechos.`;
        break;
      case "caminata":
        actionGuidance = `Hoy toca Caminata: Paseo suave y regenerativo a paso muy cómodo para favorecer la recuperación.`;
        coachAdvice = `Paseo regenerativo suave para soltar piernas.`;
        break;
      case "descanso":
        actionGuidance = `Hoy es día de Descanso: Excelente momento para recuperar la fatiga acumulada en las últimas 48h. Prioriza descanso, siesta e hidratación.`;
        coachAdvice = `Descanso necesario: Permite que tus músculos y sistema nervioso se regeneren.`;
        break;
      default:
        actionGuidance = `Hoy toca ${todaySession?.planned_code || "Entrenamiento"}: Reduce la exigencia hoy a un nivel suave o regenerativo (RPE ≤ 5).`;
        coachAdvice = `Modula la sesión de hoy para no acumular sobreentrenamiento.`;
        break;
    }

    return { verdictType, verdictBadgeLabel, verdictTitle, verdictDesc, actionGuidance, coachAdvice, activeRecPace };
  } else {
    const verdictType: VerdictType = "rest";
    const verdictBadgeLabel = "PRIORIZA DESCANSO";
    const verdictTitle = "Descanso / Descarga Necesaria";
    const verdictDesc = "Déficit agudo de sueño o saturación de carga. El entrenamiento duro hoy sería contraproducente para el rendimiento.";
    const activeRecPace = "Descanso total o movilidad suave";

    let actionGuidance = "";
    let coachAdvice = "";

    switch (discipline) {
      case "crossfit":
        actionGuidance = `Hoy toca CrossFit: Fatiga alta o descanso muy deficiente. Se aconseja cambiar el WOD de alta intensidad por una sesión suave de movilidad articular, estiramientos o descanso total para no sobrecargar el SNC.`;
        coachAdvice = `Valora cambiar el CrossFit de hoy por descanso o movilidad articular para permitir que el cuerpo recupere.`;
        break;
      case "carrera":
        actionGuidance = `Hoy toca Carrera: Sobrecarga o fatiga aguda. Se recomienda descanso total o paseo suave. Si decides trotar, no pases de 20 min en R0 regenerativo (>5:45 min/km).`;
        coachAdvice = `Valora cambiar la carrera de hoy por descanso total o trote muy suave regenerativo.`;
        break;
      case "gimnasio":
        actionGuidance = `Hoy toca Gimnasio: Fatiga alta. Reduce el volumen a la mitad o cambia la sesión por trabajo de movilidad y estiramientos para proteger tendones y articulaciones.`;
        coachAdvice = `Descanso o descarga activa aconsejada para proteger el sistema muscular y articular.`;
        break;
      case "natacion":
        actionGuidance = `Hoy toca Natación: Nivel de energía bajo. Limita la sesión a un baño regenerativo muy suave para soltar musculatura o tómate el día libre.`;
        coachAdvice = `Sesión de descarga muy suave o descanso total.`;
        break;
      case "ciclismo":
        actionGuidance = `Hoy toca Ciclismo: Fatiga alta. Limita el tiempo a un rodaje muy suave o sustituye por descanso total.`;
        coachAdvice = `Descanso o rodaje regenerativo muy corto.`;
        break;
      case "descanso":
        actionGuidance = `Hoy es día de Descanso crucial: El cuerpo necesita recuperación total. Hidrátate bien y prioriza dormir al menos 8 horas esta noche.`;
        coachAdvice = `Descanso prioritario hoy.`;
        break;
      default:
        actionGuidance = `Se recomienda descanso total o sesión suave de movilidad para permitir la recuperación.`;
        coachAdvice = `Prioriza la recuperación y el descanso hoy.`;
        break;
    }

    return { verdictType, verdictBadgeLabel, verdictTitle, verdictDesc, actionGuidance, coachAdvice, activeRecPace };
  }
}

export interface MorningBaseInput {
  hrv: number | null | undefined;
  rhr: number | null | undefined;
  sleepHours: number | null | undefined;
  sleepScore: number | null | undefined;
  respRate?: number | null | undefined;
  baselineHrv?: number | null | undefined;
  baselineRhr?: number | null | undefined;
  baselineResp?: number | null | undefined;
}

/**
 * Función matemática 100% pura e inmutable para calcular la Base Matutina (0-100%).
 * Sin efectos secundarios, sin dependencias de fecha/hora ni sesiones diurnas.
 */
export function calcularBaseMatutina(input: MorningBaseInput): number {
  const {
    hrv,
    rhr,
    sleepHours,
    sleepScore,
    respRate = null,
    baselineHrv = 55,
    baselineRhr = 54,
    baselineResp = null,
  } = input;

  const weighted: { score: number; weight: number }[] = [];

  if (hrv != null && Number.isFinite(hrv)) {
    const refHrv = baselineHrv && baselineHrv > 0 ? baselineHrv : 55;
    const ratio = hrv / refHrv;
    let hrvScore = 75;
    if (ratio >= 1.08) hrvScore = 96;
    else if (ratio >= 1.0) hrvScore = 88;
    else if (ratio >= 0.94) hrvScore = 76;
    else if (ratio >= 0.85) hrvScore = 60;
    else hrvScore = Math.max(18, Math.round(60 - (0.85 - ratio) * 180));
    weighted.push({ score: hrvScore, weight: 0.40 });
  }

  if (rhr != null && Number.isFinite(rhr)) {
    const refRhr = baselineRhr && baselineRhr > 0 ? baselineRhr : 54;
    const deltaRhr = rhr - refRhr;
    let rhrScore = 80;
    if (deltaRhr <= -2) rhrScore = 96;
    else if (deltaRhr <= 0) rhrScore = 88;
    else if (deltaRhr <= 2) rhrScore = 76;
    else if (deltaRhr <= 4) rhrScore = 62;
    else if (deltaRhr <= 8) rhrScore = 40;
    else rhrScore = Math.max(15, Math.round(40 - (deltaRhr - 8) * 5));
    weighted.push({ score: rhrScore, weight: 0.25 });
  }

  if (sleepHours != null || sleepScore != null) {
    const hrs = sleepHours ?? 0;
    let hoursPts = 48;
    if (hrs >= 8.5) hoursPts = 60;
    else if (hrs >= 7.8) hoursPts = 58;
    else if (hrs >= 7.0) hoursPts = 48;
    else if (hrs >= 6.0) hoursPts = 34;
    else if (hrs >= 5.0) hoursPts = 22;
    else if (hrs > 0) hoursPts = 15;

    let qualityPts = 26;
    if (sleepScore != null) {
      if (sleepScore >= 85) qualityPts = 40;
      else if (sleepScore >= 75) qualityPts = 34;
      else if (sleepScore >= 65) qualityPts = 26;
      else qualityPts = 12;
    }
    const sleepVal = Math.min(100, Math.max(10, hoursPts + qualityPts));
    weighted.push({ score: sleepVal, weight: 0.25 });
  }

  let respScore = 85;
  if (respRate != null && baselineResp != null && baselineResp > 0) {
    const respDelta = respRate - baselineResp;
    if (respDelta > 2.0) respScore = 65;
    else if (respDelta > 1.0) respScore = 75;
  }
  weighted.push({ score: respScore, weight: 0.10 });

  const totalW = weighted.reduce((acc, c) => acc + c.weight, 0);
  const raw = totalW > 0 ? weighted.reduce((acc, c) => acc + c.score * c.weight, 0) / totalW : 75;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function computeDailyReadiness(targetDate: string): DailyReadiness {
  const yesterday = addDays(targetDate, -1);
  const twoDaysAgo = addDays(targetDate, -2);
  const threeDaysAgo = addDays(targetDate, -3);
  const thirtyDaysAgo = addDays(targetDate, -30);

  // 1. Obtener sueño y biometría (últimos 30 días para línea base personal 14-30d)
  const sleepHistory = listSleepBetween(thirtyDaysAgo, targetDate);
  const sleepToday = sleepHistory.find((s) => s.date === targetDate);
  const sleepYesterday = sleepHistory.find((s) => s.date === yesterday);
  const latestWithSleep = [...sleepHistory]
    .reverse()
    .find((s) => s.hours != null || s.hrv_rmssd != null || s.resting_hr != null);
  const lastNightSleep: SleepRow | undefined = sleepToday ?? sleepYesterday ?? latestWithSleep;

  const recent3DaysSleep = sleepHistory.filter((s) => s.date >= threeDaysAgo && s.date <= targetDate);
  const sleepTrend3dAvg = avg(recent3DaysSleep.map((s) => s.hours ?? NaN));

  // Línea base personal (últimos 14-30 días excluyendo el registro más reciente si hay suficientes muestras)
  const fourteenDaysAgo = addDays(targetDate, -14);
  const baselinePool = sleepHistory.filter((s) => s.date >= thirtyDaysAgo && s.date < (lastNightSleep?.date ?? targetDate));
  const baselineHrv = avg(baselinePool.map((s) => s.hrv_rmssd ?? NaN));
  const baselineRhr = avg(baselinePool.map((s) => s.resting_hr ?? NaN));
  const baselineResp = avg(baselinePool.map((s) => s.respiratory_rate ?? NaN));

  const latestHrv = lastNightSleep?.hrv_rmssd ?? [...sleepHistory].reverse().find((s) => s.hrv_rmssd != null)?.hrv_rmssd ?? null;
  const latestRhr = lastNightSleep?.resting_hr ?? [...sleepHistory].reverse().find((s) => s.resting_hr != null)?.resting_hr ?? null;
  const latestResp = lastNightSleep?.respiratory_rate ?? [...sleepHistory].reverse().find((s) => s.respiratory_rate != null)?.respiratory_rate ?? null;
  const lastSyncDate = lastNightSleep?.date ?? null;

  // 2. Obtener sesiones (últimos 14 días y próximos 4 días)
  const fourDaysAhead = addDays(targetDate, 4);
  const allSessions = listSessionsBetween(fourteenDaysAgo, fourDaysAhead);

  const pastAndTodaySessions = allSessions.filter((s) => s.date <= targetDate);

  // Sesión de hoy
  const todaySessions = pastAndTodaySessions.filter((s) => s.date === targetDate && s.discipline !== "descanso");
  const todaySession = todaySessions[0];

  // Sesiones de hoy realizadas (fatiga intrínseca del mismo día)
  const todayCompletedSessions = pastAndTodaySessions.filter(
    (s) => s.date === targetDate && (s.status === "realizada" || s.status === "parcial")
  );
  const loadTodayCompleted = todayCompletedSessions.reduce((sum, s) => sum + sessionLoad(s), 0);
  const todayTrained = todayCompletedSessions.length > 0;
  const todayRpe = todayCompletedSessions[0]?.rpe ?? null;

  // Sesiones de ayer y anteayer
  const yesterdaySessions = pastAndTodaySessions.filter(
    (s) => s.date === yesterday && (s.status === "realizada" || s.status === "parcial")
  );
  const twoDaysAgoSessions = pastAndTodaySessions.filter(
    (s) => s.date === twoDaysAgo && (s.status === "realizada" || s.status === "parcial")
  );

  const yesterdayTrained = yesterdaySessions.length > 0;
  const yesterdayDiscipline = yesterdaySessions[0]?.discipline ?? null;
  const yesterdayRpe = yesterdaySessions[0]?.rpe ?? null;

  const loadYesterday = yesterdaySessions.reduce((sum, s) => sum + sessionLoad(s), 0);
  const loadTwoDaysAgo = twoDaysAgoSessions.reduce((sum, s) => sum + sessionLoad(s), 0);
  const last48hLoad = loadTodayCompleted + loadYesterday + loadTwoDaysAgo;

  // Carga de la semana anterior completa
  const currentWeekMonday = weekStartOf(targetDate);
  const prevWeekMonday = addDays(currentWeekMonday, -7);
  const prevWeekSunday = addDays(currentWeekMonday, -1);
  const prevWeekSessions = pastAndTodaySessions.filter(
    (s) =>
      s.date >= prevWeekMonday &&
      s.date <= prevWeekSunday &&
      (s.status === "realizada" || s.status === "parcial") &&
      s.discipline !== "descanso"
  );
  const prevWeekLoad = prevWeekSessions.reduce((sum, s) => sum + sessionLoad(s), 0);
  const prevWeekCompletedSessions = prevWeekSessions.length;

  // ==========================================
  // PUNTUACIÓN FACTOR 1: SUEÑO (0 - 100)
  // ==========================================
  let sleepScoreVal = 70; // fallback neutro
  let sleepHeadline = "Sin datos recientes de sueño";
  let sleepDetail = "No se ha registrado sueño para la noche anterior. Registra o importa tu sueño para afinar el readiness.";
  let sleepStatus: ReadinessFactor["status"] = "bueno";
  const sleepMetrics: { label: string; value: string }[] = [];

  if (lastNightSleep && (lastNightSleep.hours != null || (lastNightSleep.nap_min != null && lastNightSleep.nap_min > 0))) {
    const hrs = lastNightSleep.hours ?? 0;
    const napMin = lastNightSleep.nap_min ?? 0;
    const napHours = napMin / 60;
    const totalEffectiveHours = hrs + napHours;
    const score = lastNightSleep.score;
    const quality = lastNightSleep.quality ?? 3;

    // Horas dormidas efectivas (base 60 pts)
    let hoursPts = 0;
    if (totalEffectiveHours >= 8.5) hoursPts = 60;
    else if (totalEffectiveHours >= 7.8) hoursPts = 58;
    else if (totalEffectiveHours >= 7.0) hoursPts = 48;
    else if (totalEffectiveHours >= 6.0) hoursPts = 34;
    else if (totalEffectiveHours >= 5.0) hoursPts = 22;
    else hoursPts = 15;

    // Calidad / Score Zepp (base 40 pts)
    let qualityPts = 0;
    if (score != null) {
      if (score >= 85) qualityPts = 40;
      else if (score >= 75) qualityPts = 34;
      else if (score >= 65) qualityPts = 26;
      else qualityPts = 12;
    } else {
      qualityPts = quality >= 5 ? 40 : quality >= 4 ? 32 : quality >= 3 ? 24 : 12;
    }

    // BONUS CIENTÍFICO POR SIESTA REPARADORA (Medicina del Deporte y Fatiga Central):
    // La siesta reduce adenosina diurna, estimula hormona de crecimiento (GH) y alivia el SNC
    let napBonus = 0;
    if (napMin >= 60) {
      napBonus = 12; // Ciclo completo / sueño profundo diurno
    } else if (napMin >= 30) {
      napBonus = 8; // Siesta reparadora estándar
    } else if (napMin >= 15) {
      napBonus = 5; // Power nap
    }

    sleepScoreVal = Math.min(100, Math.max(10, hoursPts + qualityPts + napBonus));

    // Ajuste por tendencia 3 días (si hubo déficit previo)
    if (sleepTrend3dAvg !== null && sleepTrend3dAvg < 6.5) {
      // Una siesta reparadora (>= 30 min) amortigua a la mitad la penalización del déficit acumulado
      const deficitPenalty = napMin >= 30 ? 5 : 10;
      sleepScoreVal = Math.max(20, sleepScoreVal - deficitPenalty);
    }

    if (hrs > 0) {
      sleepMetrics.push({ label: "Noche", value: `${hrs.toFixed(1)} h` });
    }
    if (napMin > 0) {
      sleepMetrics.push({ label: "Siesta", value: `${Math.round(napMin)} min (+${napBonus} pts)` });
      sleepMetrics.push({ label: "Total descanso", value: `${totalEffectiveHours.toFixed(1)} h` });
    } else {
      sleepMetrics.push({ label: "Duración", value: `${hrs.toFixed(1)} h` });
    }
    if (score != null) sleepMetrics.push({ label: "Puntuación Zepp", value: `${score}/100` });
    else sleepMetrics.push({ label: "Calidad", value: `${quality}/5` });
    if (lastNightSleep.deep_min != null) sleepMetrics.push({ label: "Sueño profundo", value: `${lastNightSleep.deep_min} min` });

    if (napMin > 0) {
      if (sleepScoreVal >= 85) {
        sleepStatus = "optimo";
        sleepHeadline = `Recuperación excelente con siesta (${hrs > 0 ? `${hrs.toFixed(1)}h noche + ` : ""}${Math.round(napMin)}m siesta)`;
        sleepDetail = `Has acumulado ${totalEffectiveHours.toFixed(1)} horas de descanso total gracias a una siesta de ${Math.round(napMin)} minutos. El descanso diurno ha optimizado tu sistema nervioso, acelerando la regeneración muscular y bajando la fatiga central.`;
      } else if (sleepScoreVal >= 70) {
        sleepStatus = "bueno";
        sleepHeadline = `Buen descanso impulsado por siesta (${Math.round(napMin)}m siesta)`;
        sleepDetail = `La siesta de ${Math.round(napMin)} minutos complementa tu descanso (total ${totalEffectiveHours.toFixed(1)}h), aportando un impulso directo a tu recuperación para afrontar el entreno con garantías.`;
      } else {
        sleepStatus = "moderado";
        sleepHeadline = `Sueño justo, aliviado por siesta (${Math.round(napMin)}m)`;
        sleepDetail = `El descanso nocturno fue ajustado (${hrs.toFixed(1)}h), pero la siesta de ${Math.round(napMin)} min ha frenado el déficit agudo y elevado tu energía.`;
      }
    } else {
      if (sleepScoreVal >= 85) {
        sleepStatus = "optimo";
        sleepHeadline = `Excelente descanso (${hrs.toFixed(1)}h dormidas)`;
        sleepDetail = `Has dormido ${hrs.toFixed(1)} horas con gran calidad y descanso reparador. Tu sistema nervioso y muscular están completamente recargados.`;
      } else if (sleepScoreVal >= 70) {
        sleepStatus = "bueno";
        sleepHeadline = `Buen descanso (${hrs.toFixed(1)}h)`;
        sleepDetail = `Sueño dentro del rango objetivo. Recuperación adecuada para afrontar las demandas del día con normalidad.`;
      } else if (sleepScoreVal >= 50) {
        sleepStatus = "moderado";
        sleepHeadline = `Sueño justo o algo interrumpido (${hrs.toFixed(1)}h)`;
        sleepDetail = `Menos descanso del óptimo. Puedes entrenar, pero conviene calentar con calma y vigilar si notas pesadez o falta de reflejos.`;
      } else {
        sleepStatus = "bajo";
        sleepHeadline = `Déficit de sueño notable (${hrs.toFixed(1)}h)`;
        sleepDetail = `Menos de 6 horas o descanso muy fragmentado. La coordinación y recuperación muscular están mermadas.`;
      }
    }
  }

  // ==========================================
  // PUNTUACIÓN FACTOR 2: FATIGA AGUDA 24-48H (0 - 100)
  // ==========================================
  let fatigueScoreVal = 85;
  let fatigueStatus: ReadinessFactor["status"] = "bueno";
  let fatigueHeadline = "";
  let fatigueDetail = "";
  const fatigueMetrics: { label: string; value: string }[] = [];

  fatigueMetrics.push({ label: "Carga 48h", value: `${Math.round(last48hLoad)} pts` });
  if (todayTrained) {
    const mainToday = todayCompletedSessions[0];
    fatigueMetrics.push({ label: "Hoy", value: `${mainToday.discipline} (${mainToday.duration_min ?? 0}m · RPE ${mainToday.rpe ?? "—"})` });
  } else {
    fatigueMetrics.push({ label: "Ayer", value: yesterdayTrained ? `${yesterdayDiscipline} (RPE ${yesterdayRpe ?? "—"})` : "Descanso" });
  }

  if (todayTrained) {
    // Si ya se ha entrenado hoy, la fatiga aguda sube de forma reactiva e inmediata
    const hardToday = (todayRpe ?? 0) >= 8 || loadTodayCompleted >= 350;
    const moderateToday = (todayRpe ?? 0) >= 6 || loadTodayCompleted >= 200;
    const mainToday = todayCompletedSessions[0];

    if (hardToday) {
      fatigueScoreVal = 42;
      fatigueStatus = "bajo";
      fatigueHeadline = `Fatiga alta post-entrenamiento de hoy (${mainToday.discipline})`;
      fatigueDetail = `Has completado una sesión exigente hoy (RPE ${todayRpe}, carga ${Math.round(loadTodayCompleted)} pts). Los depósitos de glucógeno y el sistema neuromuscular están en proceso de vaciado y demanda de descanso.`;
    } else if (moderateToday) {
      fatigueScoreVal = 58;
      fatigueStatus = "moderado";
      fatigueHeadline = `Recuperando de la sesión completada hoy (${mainToday.discipline})`;
      fatigueDetail = `Has entrenado hoy (${mainToday.duration_min ?? 0} min, RPE ${todayRpe}). Tu Readiness baja temporalmente para reflejar la fatiga acumulada hasta que descanses esta noche.`;
    } else {
      fatigueScoreVal = 68;
      fatigueStatus = "moderado";
      fatigueHeadline = `Entrenamiento suave realizado hoy (${mainToday.discipline})`;
      fatigueDetail = `Estímulo aeróbico moderado hoy (${mainToday.duration_min ?? 0} min). La fatiga es ligera pero activa.`;
    }

    if (yesterdayTrained && (yesterdayRpe ?? 0) >= 7) {
      fatigueScoreVal = Math.max(25, fatigueScoreVal - 10);
      fatigueDetail += " Se suma además la fatiga del entrenamiento de ayer.";
    }
  } else if (!yesterdayTrained) {
    fatigueScoreVal = 95;
    fatigueStatus = "optimo";
    fatigueHeadline = "Cuerpo fresco tras día de descanso ayer";
    fatigueDetail = "Ayer no hubo impacto de entrenamiento, lo que ha permitido al cuerpo asimilar la carga anterior y reparar fibras.";
  } else {
    const isVeryHardYesterday = (yesterdayRpe ?? 0) >= 8 || loadYesterday >= 400;
    const isModerateYesterday = (yesterdayRpe ?? 0) >= 6 || loadYesterday >= 220;

    if (isVeryHardYesterday) {
      fatigueScoreVal = 55;
      fatigueStatus = "moderado";
      fatigueHeadline = `Fatiga residual de la sesión de ayer (${yesterdayDiscipline})`;
      fatigueDetail = `Ayer metiste una sesión intensa (RPE ${yesterdayRpe}). Las piernas y el glucógeno pueden estar parcialmente recuperados pero con tono muscular alto.`;
    } else if (isModerateYesterday) {
      fatigueScoreVal = 75;
      fatigueStatus = "bueno";
      fatigueHeadline = `Carga asimilada de ayer (${yesterdayDiscipline})`;
      fatigueDetail = `La sesión de ayer tuvo una intensidad asumible. Tienes tono muscular activo sin sobrecarga excesiva.`;
    } else {
      fatigueScoreVal = 88;
      fatigueStatus = "optimo";
      fatigueHeadline = "Sesión ligera ayer, mínima fatiga residual";
      fatigueDetail = "El estímulo de ayer fue suave y aeróbico, favoreciendo la circulación sin mermar tu energía para hoy.";
    }

    if (twoDaysAgoSessions.length > 0 && (twoDaysAgoSessions[0]?.rpe ?? 0) >= 8) {
      fatigueScoreVal = Math.max(30, fatigueScoreVal - 15);
      fatigueDetail += " Además, sumas la intensidad acumulada de hace dos días.";
    }

    // Detección de telemetría Suunto Oficial (PTE, Horas de Recuperación y Desacoplamiento)
    let suuntoRecHours: number | null = null;
    let suuntoPte: number | null = null;
    let suuntoDecoupling: number | null = null;

    const targetSessionForSuunto = todayTrained ? todayCompletedSessions[0] : yesterdaySessions[0];
    if (targetSessionForSuunto?.fit_data) {
      try {
        const parsedFit = JSON.parse(targetSessionForSuunto.fit_data);
        suuntoRecHours = parsedFit.recoveryTimeHours ?? parsedFit.deepAnalysis?.recoveryTimeHours ?? parsedFit.suuntoMetrics?.recoveryTimeHours ?? null;
        suuntoPte = parsedFit.pte ?? parsedFit.deepAnalysis?.pte ?? parsedFit.suuntoMetrics?.pte ?? null;
        suuntoDecoupling = parsedFit.deepAnalysis?.aerobicDecouplingPct ?? parsedFit.suuntoMetrics?.decouplingPct ?? null;
      } catch {}
    }

    if (suuntoRecHours != null && suuntoRecHours > 0) {
      fatigueMetrics.push({
        label: "⌚ Recuperación Suunto",
        value: `${Math.round(suuntoRecHours)}h recomendadas${suuntoPte ? ` (PTE ${suuntoPte})` : ""}`,
      });
      if (suuntoRecHours >= 36 || (suuntoPte && suuntoPte >= 4.2)) {
        fatigueScoreVal = Math.max(30, fatigueScoreVal - 12);
        fatigueDetail += ` (Tu Suunto 9 Peak Pro detectó un impacto neuromuscular elevado: PTE ${suuntoPte || "alto"} con ${Math.round(suuntoRecHours)}h de recuperación recomendada).`;
      } else if (suuntoRecHours <= 18 && (suuntoPte && suuntoPte <= 2.8)) {
        fatigueScoreVal = Math.min(100, fatigueScoreVal + 5);
        fatigueDetail += ` (Suunto confirma asimilación óptima: PTE ${suuntoPte} aeróbico controlado).`;
      }
    }

    if (suuntoDecoupling != null && Math.abs(suuntoDecoupling) > 0) {
      fatigueMetrics.push({
        label: "Deriva Cardíaca",
        value: `${suuntoDecoupling > 0 ? "+" : ""}${suuntoDecoupling.toFixed(1)}%`,
      });
    }

    // La siesta diurna (>= 25 min) reduce la fatiga aguda al activar el tono parasimpático y acelerar síntesis de glucógeno
    if (lastNightSleep && lastNightSleep.nap_min && lastNightSleep.nap_min >= 25) {
      fatigueScoreVal = Math.min(100, fatigueScoreVal + 6);
      fatigueDetail += ` (La siesta de ${Math.round(lastNightSleep.nap_min)} min ha acelerado el vaciado de fatiga residual y la reparación muscular).`;
    }
  }

  // ==========================================
  // PUNTUACIÓN FACTOR 3: CARGA SEMANAL PREVIA (0 - 100)
  // ==========================================
  let weeklyScoreVal = 80;
  let weeklyStatus: ReadinessFactor["status"] = "bueno";
  let weeklyHeadline = "";
  let weeklyDetail = "";
  const weeklyMetrics: { label: string; value: string }[] = [];

  weeklyMetrics.push({ label: "Sesiones semana pasada", value: `${prevWeekCompletedSessions}` });
  weeklyMetrics.push({ label: "Carga Foster semana", value: `${Math.round(prevWeekLoad)} pts` });

  if (prevWeekCompletedSessions >= 4) {
    weeklyScoreVal = 90;
    weeklyStatus = "optimo";
    weeklyHeadline = `Gran base construida la semana anterior (${prevWeekCompletedSessions} entrenos)`;
    weeklyDetail = `Completaste ${prevWeekCompletedSessions} sesiones con buen volumen y variedad de disciplinas. Tu capacidad aeróbica y de tolerancia a la carga está en un punto óptimo.`;
  } else if (prevWeekCompletedSessions >= 2) {
    weeklyScoreVal = 80;
    weeklyStatus = "bueno";
    weeklyHeadline = `Carga regular la semana pasada (${prevWeekCompletedSessions} entrenos)`;
    weeklyDetail = `Entrenaste con regularidad suficiente para mantener las adaptaciones sin generar saturación crónica.`;
  } else {
    weeklyScoreVal = 70;
    weeklyStatus = "moderado";
    weeklyHeadline = `Semana anterior de volumen bajo o descarga (${prevWeekCompletedSessions} entrenos)`;
    weeklyDetail = `Pocos entrenamientos registrados en la semana previa. El cuerpo está fresco, pero conviene retomar el ritmo progresivamente sin picos bruscos.`;
  }

  // ==========================================
  // SCORE GLOBAL DE RECUPERACIÓN (100% DETERMINISTA)
  // 40% HRV + 25% RHR + 25% Sueño + 10% Carga 48h & Resp.
  // Redistribución dinámica de pesos si falta algún sensor hoy
  // ==========================================
  const weightedComponents: { score: number; weight: number }[] = [];

  if (latestHrv != null && Number.isFinite(latestHrv)) {
    const refHrv = baselineHrv && baselineHrv > 0 ? baselineHrv : 55;
    const ratio = latestHrv / refHrv;
    let hrvScore = 75;
    if (ratio >= 1.08) hrvScore = 96;
    else if (ratio >= 1.0) hrvScore = 88;
    else if (ratio >= 0.94) hrvScore = 76;
    else if (ratio >= 0.85) hrvScore = 60;
    else hrvScore = Math.max(18, Math.round(60 - (0.85 - ratio) * 180));
    weightedComponents.push({ score: hrvScore, weight: 0.40 });
  }

  if (latestRhr != null && Number.isFinite(latestRhr)) {
    const refRhr = baselineRhr && baselineRhr > 0 ? baselineRhr : 54;
    const deltaRhr = latestRhr - refRhr;
    let rhrScore = 80;
    if (deltaRhr <= -2) rhrScore = 96;
    else if (deltaRhr <= 0) rhrScore = 88;
    else if (deltaRhr <= 2) rhrScore = 76;
    else if (deltaRhr <= 4) rhrScore = 62;
    else if (deltaRhr <= 8) rhrScore = 40;
    else rhrScore = Math.max(15, Math.round(40 - (deltaRhr - 8) * 5));
    weightedComponents.push({ score: rhrScore, weight: 0.25 });
  }

  if (lastNightSleep && (lastNightSleep.hours != null || lastNightSleep.score != null)) {
    weightedComponents.push({ score: sleepScoreVal, weight: 0.25 });
  }

  // Carga Aguda 48h + Frecuencia Respiratoria (10%)
  let acuteScore = fatigueScoreVal;
  if (latestResp != null && baselineResp != null && baselineResp > 0) {
    const respDelta = latestResp - baselineResp;
    if (respDelta > 2.0) acuteScore = Math.max(20, acuteScore - 18);
    else if (respDelta > 1.0) acuteScore = Math.max(30, acuteScore - 8);
  }
  weightedComponents.push({ score: acuteScore, weight: 0.10 });

  const totalWeight = weightedComponents.reduce((acc, c) => acc + c.weight, 0);
  const rawMorningScore =
    totalWeight > 0
      ? weightedComponents.reduce((acc, c) => acc + c.score * c.weight, 0) / totalWeight
      : Math.round(sleepScoreVal * 0.45 + weeklyScoreVal * 0.55);

  const computedMorningBase = calcularBaseMatutina({
    hrv: latestHrv,
    rhr: latestRhr,
    sleepHours: lastNightSleep?.hours ?? null,
    sleepScore: lastNightSleep?.score ?? null,
    respRate: latestResp,
    baselineHrv,
    baselineRhr,
    baselineResp,
  });
  // Stamp determinista basado únicamente en valores biométricos reales (nunca updated_at)
  const sleepSyncStamp = lastNightSleep
    ? `${lastNightSleep.date}:${lastNightSleep.hours ?? ""}:${lastNightSleep.score ?? ""}:${lastNightSleep.hrv_rmssd ?? ""}:${lastNightSleep.resting_hr ?? ""}:${lastNightSleep.respiratory_rate ?? ""}:${lastNightSleep.nap_min ?? ""}`
    : "none";

  // Capa 1: Base Matutina persistida en daily_recovery (fija si no hay nuevos datos nocturnos)
  let morningBaseScore = computedMorningBase;
  try {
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
    const existing = db
      .prepare<{ morning_base_score: number; sleep_sync_at: string | null }>(
        "SELECT morning_base_score, sleep_sync_at FROM daily_recovery WHERE user_id = 'default_user' AND date = ?"
      )
      .get(targetDate);
    if (existing && existing.sleep_sync_at === sleepSyncStamp) {
      morningBaseScore = existing.morning_base_score;
    }
  } catch {}

  // Capa 2: Desgaste real durante el día por entrenamientos completados/sincronizados hoy
  const strainBreakdown: { label: string; pct: number }[] = [];
  let trainingStrainPct = 0;
  for (const s of todayCompletedSessions) {
    if (s.discipline === "descanso") continue;
    const loadVal = sessionLoad(s) || ((s.distance_km ?? 0) > 0 ? (s.distance_km ?? 0) * 32 : (s.duration_min ?? 40) * 5);
    let pctDrop = 6;
    if (loadVal >= 450) pctDrop = Math.min(18, Math.round(loadVal / 36));
    else if (loadVal >= 250) pctDrop = Math.min(11, Math.round(loadVal / 40));
    else pctDrop = Math.max(4, Math.round(loadVal / 42));

    const label = s.planned_code || (s.distance_km ? `${s.discipline} ${s.distance_km} km` : s.discipline);
    strainBreakdown.push({ label, pct: -pctDrop });
    trainingStrainPct += pctDrop;
  }
  trainingStrainPct = Math.min(25, trainingStrainPct);

  // Fatiga acumulada determinista si encadena 3+ días seguidos con carga >= 220 sin descarga
  let consecutiveHardDays = 0;
  for (let dOff = 1; dOff <= 4; dOff++) {
    const dStr = addDays(targetDate, -dOff);
    const dayLoad = pastAndTodaySessions
      .filter((s) => s.date === dStr && (s.status === "realizada" || s.status === "parcial"))
      .reduce((sum, s) => sum + sessionLoad(s), 0);
    if (dayLoad >= 220) consecutiveHardDays++;
    else break;
  }
  const fatiguePenaltyPct = consecutiveHardDays >= 3 ? 4 : 0;

  const overallScore = Math.max(
    0,
    Math.min(100, morningBaseScore - trainingStrainPct - fatiguePenaltyPct)
  );

  // Persistir en daily_recovery
  try {
    const db = getDb();
    db.prepare(
      `INSERT INTO daily_recovery (
        user_id, date, morning_base_score, sleep_sync_at, training_strain_pct, fatigue_penalty_pct, current_score, strain_breakdown, updated_at
      ) VALUES ('default_user', ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, date) DO UPDATE SET
        morning_base_score = excluded.morning_base_score,
        sleep_sync_at = excluded.sleep_sync_at,
        training_strain_pct = excluded.training_strain_pct,
        fatigue_penalty_pct = excluded.fatigue_penalty_pct,
        current_score = excluded.current_score,
        strain_breakdown = excluded.strain_breakdown,
        updated_at = excluded.updated_at`
    ).run(
      targetDate,
      morningBaseScore,
      sleepSyncStamp,
      trainingStrainPct,
      fatiguePenaltyPct,
      overallScore,
      JSON.stringify(strainBreakdown),
      new Date().toISOString()
    );
  } catch {}

  let level: DailyReadiness["level"] = "bueno";
  let levelLabel = "Bueno";
  let tone: DailyReadiness["tone"] = "brand";
  let headline = "";
  let summary = "";

  if (overallScore >= 82) {
    level = "optimo";
    levelLabel = "Óptimo · Luz Verde";
    tone = "success";
    headline = "¡Estado de forma y recuperación excelente!";
    summary = "Tu cuerpo ha descansado profundamente y ha asimilado la carga previa. Tienes luz verde total para rendir al máximo.";
  } else if (overallScore >= 66) {
    level = "bueno";
    levelLabel = "Bueno · Listo para entrenar";
    tone = "brand";
    headline = "Recuperación adecuada y buen tono físico";
    summary = "Tus niveles de fatiga y descanso están equilibrados. Puedes completar el entreno programado según lo planeado.";
  } else if (overallScore >= 48) {
    level = "moderado";
    levelLabel = "Moderado · Con cautela";
    tone = "warning";
    headline = "Fatiga residual o sueño insuficiente";
    summary = "Existe deuda de descanso o fatiga muscular de las últimas 48h. Conviene modular la intensidad para no acumular sobreentrenamiento.";
  } else {
    level = "bajo";
    levelLabel = "Fatiga Alta · Priorizar Descanso";
    tone = "danger";
    headline = "Señales de fatiga alta o descanso deficiente";
    summary = "La combinación de poco sueño y esfuerzo reciente aconseja prudencia para evitar sobrecargas musculares o sobreentrenamiento.";
  }

  // Obtener diagnóstico y guía 100% personalizada al deporte de hoy
  const sportAdvice = getSportSpecificReadinessAdvice(overallScore, todaySession);

  if (todayTrained) {
    const mainToday = todayCompletedSessions[0];
    sportAdvice.verdictBadgeLabel = "SESIÓN DE HOY COMPLETADA";
    sportAdvice.verdictTitle = `Entrenamiento realizado · Asimilando carga`;
    sportAdvice.verdictDesc = `Has completado ${mainToday.discipline}${mainToday.distance_km ? ` (${Number(mainToday.distance_km).toFixed(1)} km)` : ""}. La fatiga aguda reduce el readiness hasta el descanso nocturno. Prioriza hidratación, proteína limpia y descanso.`;
    sportAdvice.actionGuidance = `Trabajo del día completado con éxito. Dedica la tarde/noche a nutrición reparadora y movilidad suave para acelerar la recuperación.`;
    sportAdvice.coachAdvice = `¡Gran trabajo hoy! La fatiga es natural tras entrenar. Descansa bien esta noche para rebotar con supercompensación.`;
  }

  const verdict: ReadinessVerdict = {
    type: sportAdvice.verdictType,
    badgeLabel: sportAdvice.verdictBadgeLabel,
    tone,
    title: sportAdvice.verdictTitle,
    description: sportAdvice.verdictDesc,
    actionGuidance: sportAdvice.actionGuidance,
    canPushMore: sportAdvice.verdictType === "push",
    shouldRest: sportAdvice.verdictType === "rest",
    paceAdvice: {
      r0: "> 5:23 min/km (5:25 - 5:50)",
      r1: "5:23 - 4:59 min/km",
      r2: "4:59 - 4:35 min/km",
      r3: "4:23 - 4:11 min/km",
      rmc: "5:00 - 5:15 min/km",
      activeRecommendation: sportAdvice.activeRecPace,
    },
  };

  const coachAdvice = sportAdvice.coachAdvice;

  // ==========================================
  // PROPUESTA DE AJUSTES MICRO (Hoy y próximos 3 días)
  // ==========================================
  const proposedMicroAdjustments: ProposedMicroAdjustment[] = [];
  const upcomingSessions = allSessions.filter(
    (s) => s.date >= targetDate && s.date <= addDays(targetDate, 3) && s.discipline !== "descanso" && s.status !== "realizada"
  );

  for (const s of upcomingSessions) {
    const isAlreadyApplied = !!s.notes && s.notes.includes("[Ajuste inteligente]");
    const originalMatch = s.notes ? s.notes.match(/\(Original:\s*([^)]+)\)/i) : null;
    const originalCode = originalMatch ? originalMatch[1].trim() : s.planned_code;
    
    // Regla: Si Readiness es Óptimo / Luz Verde (>= 75%), NO proponer adaptaciones de fatiga
    // Se mantiene el plan original programado al 100%
    if (overallScore < 75) {
      const code = (originalCode ?? s.planned_code ?? "").toLowerCase();
      const isIntenseRun =
        code.includes("r2") ||
        code.includes("r3") ||
        code.includes("r4") ||
        code.includes("serie") ||
        code.includes("fartlek") ||
        code.includes("cuestas") ||
        code.includes("umbral") ||
        s.is_long_run === 1;

      // Nivel 1: Fatiga Alta (< 50%) -> Reducción drástica o descanso
      if (overallScore < 50) {
        if (s.discipline === "carrera") {
          proposedMicroAdjustments.push({
            sessionId: s.id,
            date: s.date,
            discipline: s.discipline,
            originalPlannedCode: originalCode,
            suggestedDiscipline: "carrera",
            suggestedPlannedCode: "R0 Regenerativo Suave (30-35 min)",
            suggestedPaceGuidance: "> 5:35 - 5:50 min/km (Zona R0 suave) a RPE ≤ 3-4",
            action: "modulate_run",
            reason: `Fatiga alta detectada (Readiness ${overallScore}% · Sueño ${sleepScoreVal}/100). Se reduce el volumen e intensidad a trote regenerativo R0 muy suave para recuperar el sistema neuromuscular y drenar musculatura.`,
            isApplied: isAlreadyApplied,
          });
        } else if (s.discipline === "crossfit" || s.discipline === "gimnasio") {
          proposedMicroAdjustments.push({
            sessionId: s.id,
            date: s.date,
            discipline: s.discipline,
            originalPlannedCode: originalCode,
            suggestedDiscipline: "descanso",
            suggestedPlannedCode: "Descanso Activo & Movilidad Lumbo-Pélvica",
            suggestedPaceGuidance: null,
            action: "convert_rest",
            reason: `Fatiga alta acumulada (Readiness ${overallScore}%). Se recomienda suspender cargas en el Box para permitir la recuperación del sistema nervioso central y articulaciones.`,
            isApplied: isAlreadyApplied,
          });
        }
      }
      // Nivel 2: Fatiga Moderada (50% - 74%) -> Reducción real de volumen e intensidad
      else {
        if (s.discipline === "carrera" && isIntenseRun) {
          proposedMicroAdjustments.push({
            sessionId: s.id,
            date: s.date,
            discipline: s.discipline,
            originalPlannedCode: originalCode,
            suggestedDiscipline: "carrera",
            suggestedPlannedCode: "R1 Base Aeróbica Suave (5:25 - 5:10 min/km)",
            suggestedPaceGuidance: "5:25 - 5:10 min/km (Zona R1 continua) a RPE 4-5",
            action: "modulate_run",
            reason: `Fatiga moderada detectada (Readiness ${overallScore}%). Se sustituyen las series e intensidad por un rodaje continuo cómodo en zona R1 para asimilar la carga sin sobreentrenamiento.`,
            isApplied: isAlreadyApplied,
          });
        } else if ((s.discipline === "crossfit" || s.discipline === "gimnasio") && ((yesterdayRpe !== null && yesterdayRpe >= 8) || last48hLoad > 350)) {
          proposedMicroAdjustments.push({
            sessionId: s.id,
            date: s.date,
            discipline: s.discipline,
            originalPlannedCode: originalCode,
            suggestedDiscipline: s.discipline,
            suggestedPlannedCode: "WOD con Carga Moderada (Técnica & Movilidad)",
            suggestedPaceGuidance: "Cargas al 60% · Evitar fallo muscular",
            action: "modulate_wod",
            reason: `Fatiga moderada tras alta carga previa (Readiness ${overallScore}%). Dosificar los pesos máximos y reducir el volumen de impacto en el Box.`,
            isApplied: isAlreadyApplied,
          });
        }
      }
    }
  }

  const factors: ReadinessFactor[] = [
    {
      id: "sleep",
      title: "Sueño y Recuperación",
      score: sleepScoreVal,
      status: sleepStatus,
      badge: `${sleepScoreVal}/100`,
      headline: sleepHeadline,
      detail: sleepDetail,
      metrics: sleepMetrics,
    },
    {
      id: "acute_fatigue",
      title: "Fatiga Aguda (24-48h)",
      score: fatigueScoreVal,
      status: fatigueStatus,
      badge: `${fatigueScoreVal}/100`,
      headline: fatigueHeadline,
      detail: fatigueDetail,
      metrics: fatigueMetrics,
    },
    {
      id: "weekly_load",
      title: "Carga y Asimilación Previa",
      score: weeklyScoreVal,
      status: weeklyStatus,
      badge: `${weeklyScoreVal}/100`,
      headline: weeklyHeadline,
      detail: weeklyDetail,
      metrics: weeklyMetrics,
    },
  ];

  return {
    date: targetDate,
    score: overallScore,
    level,
    levelLabel,
    tone,
    headline,
    summary,
    coachAdvice,
    verdict,
    proposedMicroAdjustments,
    factors,
    stats: {
      sleepHours: lastNightSleep?.hours ?? null,
      sleepScore: lastNightSleep?.score ?? null,
      sleepQuality: lastNightSleep?.quality ?? null,
      sleepTrend3dAvg,
      napMin: lastNightSleep?.nap_min ?? null,
      totalSleepHours:
        lastNightSleep && (lastNightSleep.hours != null || lastNightSleep.nap_min != null)
          ? (lastNightSleep.hours ?? 0) + ((lastNightSleep.nap_min ?? 0) / 60)
          : null,
      hrvMs: latestHrv,
      hrvBaseline: baselineHrv ? Math.round(baselineHrv) : null,
      restingHr: latestRhr,
      rhrBaseline: baselineRhr ? Math.round(baselineRhr) : null,
      respRate: latestResp,
      respBaseline: baselineResp ? Number(baselineResp.toFixed(1)) : null,
      lastSyncDate,
      morningBaseScore,
      trainingStrainPct,
      fatiguePenaltyPct,
      strainBreakdown,
      todayTrained,
      todayLoad: loadTodayCompleted,
      yesterdayTrained,
      yesterdayDiscipline,
      yesterdayRpe,
      last48hLoad,
      prevWeekCompletedSessions,
      prevWeekLoad,
      todayDiscipline: todaySession?.discipline ?? null,
      todayPlannedCode: todaySession?.planned_code ?? null,
    },
  };
}
