import type { SessionRow } from "@/lib/repo/sessions";

export type MuscleId =
  | "hombros"
  | "pectoral"
  | "biceps"
  | "antebrazos"
  | "core"
  | "cuadriceps"
  | "aductores"
  | "tibiales"
  | "trapecio"
  | "dorsal"
  | "triceps"
  | "lumbar"
  | "gluteos"
  | "isquios"
  | "gemelos";

export interface MuscleMeta {
  id: MuscleId;
  name: string;
  view: "frontal" | "dorsal";
  physioHigh: string;
  physioModerate: string;
  physioOptimal: string;
  physioNone: string;
}

export const MUSCLE_CATALOG: Record<MuscleId, MuscleMeta> = {
  hombros: {
    id: "hombros",
    name: "Hombros (Deltoides)",
    view: "frontal",
    physioHigh: "Sobrecarga escapulohumeral. Aplica movilidad torácica, rotadores externos con banda suave y evita press pesado 48h.",
    physioModerate: "Estímulo moderado en deltoides. Mantén buena retracción escapular y suelta trapecio superior.",
    physioOptimal: "Carga óptima en hombros. Estabilidad escapular lista para natación o empuje técnico.",
    physioNone: "Sin carga directa esta semana en deltoides.",
  },
  pectoral: {
    id: "pectoral",
    name: "Pectoral",
    view: "frontal",
    physioHigh: "Alta tensión en pectoral mayor/menor. Estira en puerta (90° y 120°) para no cerrar hombros al correr.",
    physioModerate: "Estímulo medio de empuje. Cuida la apertura torácica tras el entrenamiento.",
    physioOptimal: "Estímulo óptimo de hipertrofia pectoral compatible con la zancada de carrera.",
    physioNone: "Sin estímulo de empuje horizontal esta semana.",
  },
  biceps: {
    id: "biceps",
    name: "Bíceps",
    view: "frontal",
    physioHigh: "Carga elevada en flexores del codo. Descarga tendón distal y antebrazo antes de más tracción.",
    physioModerate: "Fatiga media en bíceps por tracciones/remos. Hidratación y estiramiento suave.",
    physioOptimal: "Carga asimilada en bíceps sin interferencia para la técnica de carrera.",
    physioNone: "Sin carga directa de tracción en bíceps esta semana.",
  },
  antebrazos: {
    id: "antebrazos",
    name: "Antebrazos",
    view: "frontal",
    physioHigh: "Agarre muy fatigado. Suelta flexores/extensores de muñeca y usa straps si repites tirón.",
    physioModerate: "Tensión moderada de agarre. Movilidad de muñecas y liberación miofascial suave.",
    physioOptimal: "Tolerancia de agarre en rango saludable.",
    physioNone: "Sin sobrecarga de agarre esta semana.",
  },
  core: {
    id: "core",
    name: "Core / Abdomen",
    view: "frontal",
    physioHigh: "Fatiga alta en recto abdominal/psoas. Prioriza respiración diafragmática y extensión suave de cadera (esfinge).",
    physioModerate: "Estímulo sólido de core. Buen soporte pélvico; añade descompresión lumbar breve.",
    physioOptimal: "Activación óptima de faja abdominal para estabilizar la pelvis al correr.",
    physioNone: "Sin carga directa de core registrada esta semana.",
  },
  cuadriceps: {
    id: "cuadriceps",
    name: "Cuádriceps",
    view: "frontal",
    physioHigh: "Alta carga excéntrica en cuádriceps/tendón rotuliano. Descarga con rodillo suave y evita cuestas o sentadillas 48h.",
    physioModerate: "Fatiga media en cara anterior del muslo. Mantén cadencia alta y pasos cortos en rodajes suaves.",
    physioOptimal: "Carga óptima en cuádriceps. Buena capacidad reactiva sin sobrecarga rotuliana.",
    physioNone: "Sin carga relevante en cuádriceps esta semana.",
  },
  aductores: {
    id: "aductores",
    name: "Aductores",
    view: "frontal",
    physioHigh: "Tensión alta en aductores/pubis. Evita cambios bruscos de dirección y trabaja movilidad controlada en mariposa.",
    physioModerate: "Fatiga moderada en cara interna del muslo. Vigila simetría de zancada.",
    physioOptimal: "Estabilidad pélvica y aductores en rango saludable.",
    physioNone: "Sin carga directa en aductores esta semana.",
  },
  tibiales: {
    id: "tibiales",
    name: "Tibiales",
    view: "frontal",
    physioHigh: "Impacto acumulado en tibial anterior/periostio. Prioriza superficie blanda y descarga de fascia plantar.",
    physioModerate: "Carga media por impacto o cuestas. Realiza elevaciones excéntricas suaves de punteras.",
    physioOptimal: "Impacto tibial bien asimilado esta semana.",
    physioNone: "Sin estrés tibial significativo esta semana.",
  },
  trapecio: {
    id: "trapecio",
    name: "Trapecio y Espalda Alta",
    view: "dorsal",
    physioHigh: "Sobrecarga cervical/trapecio superior. Aplica calor local y movilidad cervical suave para no tensar los hombros al correr.",
    physioModerate: "Tensión media en espalda alta por cargas o tracciones. Suelta con pelota contra la pared.",
    physioOptimal: "Tono saludable en cintura escapular.",
    physioNone: "Sin carga directa en trapecio esta semana.",
  },
  dorsal: {
    id: "dorsal",
    name: "Dorsal Ancho",
    view: "dorsal",
    physioHigh: "Dorsal muy fatigado. Estira en suspensión suave o en niño lateral para mantener amplitud respiratoria.",
    physioModerate: "Buen volumen de tracción/agua en dorsal. Mantén movilidad de hombro en flexión.",
    physioOptimal: "Estímulo óptimo de dorsal ancho sin rigidez torácica.",
    physioNone: "Sin carga directa en dorsal esta semana.",
  },
  triceps: {
    id: "triceps",
    name: "Tríceps",
    view: "dorsal",
    physioHigh: "Fatiga alta en tríceps/codo. Estira cabeza larga por encima de la cabeza y modera fondos o HSPU.",
    physioModerate: "Carga moderada en tríceps por empuje o natación.",
    physioOptimal: "Carga asimilada en tríceps.",
    physioNone: "Sin carga directa en tríceps esta semana.",
  },
  lumbar: {
    id: "lumbar",
    name: "Zona Lumbar",
    view: "dorsal",
    physioHigh: "Alta carga en erectores espinales. Descomprime con cat-cow, rodillas al pecho y evita peso muerto pesado 72h.",
    physioModerate: "Tensión lumbar moderada. Prioriza bisagra de cadera limpia y activación de glúteo antes de correr.",
    physioOptimal: "Estabilidad lumbar óptima y bien recuperada.",
    physioNone: "Sin carga lumbar relevante esta semana.",
  },
  gluteos: {
    id: "gluteos",
    name: "Glúteos",
    view: "dorsal",
    physioHigh: "Glúteo medio y mayor muy solicitados. Descarga piramidal con pelota y prioriza sueño para asimilar.",
    physioModerate: "Estímulo medio en cadera/glúteos. Excelente motor de propulsión; mantén movilidad de cadera.",
    physioOptimal: "Carga óptima en glúteos; buena activación estabilizadora.",
    physioNone: "Sin carga significativa en glúteos esta semana.",
  },
  isquios: {
    id: "isquios",
    name: "Isquiosurales",
    view: "dorsal",
    physioHigh: "Doble estímulo exigente en cadena posterior (riesgo de distensión). Evita sprints/cuestas 48-72h y haz movilidad neural suave.",
    physioModerate: "Fatiga media en isquios. Calienta progresivamente en R0 antes de acelerar.",
    physioOptimal: "Carga óptima y elástica en isquiosurales.",
    physioNone: "Sin carga relevante en isquiosurales esta semana.",
  },
  gemelos: {
    id: "gemelos",
    name: "Gemelos / Sóleos",
    view: "dorsal",
    physioHigh: "Sobrecarga alta en complejo gemelo-sóleo-Aquiles. Descarga con rodillo/automasaje, elevaciones isométricas suaves y evita impacto extra.",
    physioModerate: "Fatiga media por volumen de carrera. Alterna zapatilla amortiguada y estira sóleo con rodilla flexionada.",
    physioOptimal: "Carga óptima en gemelos y sóleos; buena reactividad del tendón de Aquiles.",
    physioNone: "Sin impacto en gemelos esta semana.",
  },
};

export interface MuscleSessionContribution {
  id: number;
  date: string;
  title: string;
  discipline: string;
  status: string;
  points: number;
  decayed: boolean;
}

export interface MuscleLoadEntry {
  meta: MuscleMeta;
  loadScore: number;
  stimuliCount: number;
  sessions: MuscleSessionContribution[];
  status: "none" | "optimal" | "moderate" | "high";
  statusLabel: string;
  fillColor: string;
  badgeClass: string;
  physioAdvice: string;
}

function diffDaysISO(fromDate: string, toDate: string): number {
  const a = new Date(`${fromDate.slice(0, 10)}T00:00:00Z`).getTime();
  const b = new Date(`${toDate.slice(0, 10)}T00:00:00Z`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86400000);
}

function detectSessionStress(s: SessionRow): Map<MuscleId, number> {
  const map = new Map<MuscleId, number>();
  if (s.discipline === "descanso") return map;

  // Prioridad 1 (Datos reales del reloj / .FIT) & Prioridad 2 (Variante Adaptación)
  const isAdaptedVariant =
    (s as { active_variant?: string }).active_variant === "adapted" ||
    /\[adaptaci[oó]n\]|\[ajust[e]?\s*inteligente\]/i.test(`${s.planned_code || ""} ${s.notes || ""}`);

  const text = isAdaptedVariant
    ? `${s.notes || ""}`.toLowerCase()
    : `${s.planned_code || ""} ${s.notes || ""}`.toLowerCase();

  const addMax = (m: MuscleId, pts: number) => {
    map.set(m, Math.max(map.get(m) ?? 0, pts));
  };

  if (s.discipline === "carrera" || s.discipline === "caminata") {
    const dist = s.distance_km ?? 0;
    const isAdaptedEasy =
      isAdaptedVariant &&
      /regenerativ|suave|\br0\b|\br1\b|sin\s*(?:cuestas|series|impacto)|trote/i.test(text);
    const isLongRun = !isAdaptedEasy && (dist >= 14 || /tirada\s*larga|\br5\b/i.test(text));
    const isIntense =
      !isAdaptedEasy &&
      (/cuesta|serie|interval|vam|umbral|\br3\b|\br4\b/i.test(text) ||
        (s.rpe != null && s.rpe >= 8));

    if (isLongRun) {
      addMax("gemelos", 4.0);
      addMax("cuadriceps", 3.5);
      addMax("isquios", 3.0);
      addMax("gluteos", 3.0);
      addMax("core", 1.5);
      addMax("lumbar", 1.5);
    } else if (isIntense) {
      addMax("gemelos", 3.5);
      addMax("isquios", 3.0);
      addMax("gluteos", 2.8);
      addMax("cuadriceps", 2.5);
      addMax("tibiales", 2.0);
      addMax("lumbar", 1.0);
    } else {
      addMax("gemelos", 2.0);
      addMax("cuadriceps", 1.2);
      addMax("isquios", 1.2);
      addMax("gluteos", 1.0);
      addMax("tibiales", 1.0);
      addMax("core", 0.5);
    }
    return map;
  }

  if (s.discipline === "natacion") {
    addMax("dorsal", 2.8);
    addMax("hombros", 2.5);
    addMax("triceps", 2.0);
    addMax("core", 1.2);
    addMax("pectoral", 1.2);
    // Pull-buoy descarga tren inferior (0 pts en piernas)
    return map;
  }

  if (s.discipline === "ciclismo") {
    addMax("cuadriceps", 2.8);
    addMax("gluteos", 2.2);
    addMax("gemelos", 1.2);
    return map;
  }

  // CrossFit / Gimnasio / Otro: parseo línea por línea SOLO de bloques principales (excluyendo calentamiento, vuelta a la calma, nutrición y meta)
  const rawLines = (s.notes || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const workLines: string[] = [];
  let inExcludedSection = false;
  const hasWorkHeaders = rawLines.some((l) =>
    /^(?:bloque\s*[12]|wod|metcon|fuerza|strength)/i.test(l)
  );

  for (const line of rawLines) {
    if (/^(?:calentamiento|vuelta\s*a\s*la\s*calma|descarga|estrategia\s*nutricional|qu[eé]\s*se\s*trabaja)/i.test(line)) {
      inExcludedSection = true;
      continue;
    }
    if (/^(?:bloque\s*[12]|wod|metcon|fuerza|strength|desglose)/i.test(line)) {
      inExcludedSection = false;
      continue;
    }
    if (inExcludedSection) continue;
    if (hasWorkHeaders && /^(?:-?\s*grupos\s*musculares|-?\s*est[ií]mulo|-?\s*pacing)/i.test(line)) {
      continue;
    }
    workLines.push(line.toLowerCase());
  }

  const lines = [
    ...(s.planned_code ? [s.planned_code.toLowerCase()] : []),
    ...workLines,
  ];

  for (const line of lines) {
    // 1. Bisagra de cadera / Cadena posterior pesada
    if (/deadlift|peso\s*muerto|\bclean\b|cargada|\bsnatch\b|arrancada|kettlebell|\bswing\b/i.test(line)) {
      addMax("lumbar", 3.5);
      addMax("isquios", 3.2);
      addMax("gluteos", 3.0);
      addMax("trapecio", 2.0);
      addMax("antebrazos", 2.0);
      addMax("cuadriceps", 1.5);
    }
    // 2. Dominantes de rodilla / Saltos
    if (/squat|sentadilla|thruster|wall\s*ball|box\s*jump|caj[oó]n|\blunges?\b|\bzancadas\b|step-?up/i.test(line)) {
      addMax("cuadriceps", 3.5);
      addMax("gluteos", 3.0);
      addMax("core", 1.5);
      addMax("gemelos", 1.2);
    }
    // 3. Empuje tren superior (Shoulder Press / Push Press / HSPU / Bench / Fondos)
    if (/shoulder\s*press|push\s*press|\bhspu\b|\bjerk\b|press\s*banca|\bbench\b|push-?up|flexi[oó]n|fondo|\bdip\b/i.test(line)) {
      addMax("hombros", 3.2);
      addMax("triceps", 2.5);
      addMax("pectoral", 1.5);
      addMax("core", 1.2);
    }
    // 4. Tracción tren superior (Muscle-Up / Pull-Ups / Remo)
    if (/muscle-?up|pull-?up|dominada|\bremo\b|\brow\b|rope\s*climb|cuerda/i.test(line)) {
      addMax("hombros", 3.2);
      addMax("dorsal", 2.8);
      addMax("biceps", 2.5);
      addMax("core", 1.2);
      addMax("antebrazos", 1.5);
    }
    // 5. Core directo (GHDs / Sit-ups / Toes to Bar / Plank)
    if (/\bghd\b|sit-?up|toes\s*to\s*bar|\bt2b\b|\bplank\b|plancha|hollow|abdom/i.test(line)) {
      addMax("core", 3.5);
      addMax("cuadriceps", 1.5);
      addMax("lumbar", 1.2);
    }
    // 6. Carrera integrada dentro del WOD (ej. 400m Run)
    if (/\b\d+\s*m\s*run\b|\brun\b/i.test(line)) {
      addMax("gemelos", 1.5);
      addMax("cuadriceps", 1.2);
      addMax("isquios", 1.0);
      addMax("gluteos", 1.0);
    }
  }

  return map;
}

/**
 * Filtro estricto: una sesión SOLO suma carga/fatiga si está completada
 * (`realizada` / `parcial`) y su fecha es <= fechaActual.
 */
export function esEntrenoRealizado(s: SessionRow, fechaActual: string): boolean {
  if (s.discipline === "descanso") return false;
  const isDone = s.status === "realizada" || s.status === "parcial";
  if (!isDone) return false;
  return s.date.slice(0, 10) <= fechaActual.slice(0, 10);
}

/**
 * Motor biomecánico puro y determinista de carga muscular semanal (Lunes a Domingo).
 */
export function calcularCargaMuscularSemanal(
  sesionesSemana: SessionRow[],
  fechaActual: string
): Record<MuscleId, MuscleLoadEntry> {
  // Leer únicamente sesiones reales ya ejecutadas (nunca sesiones pendientes ni futuras)
  const relevantSessions = sesionesSemana.filter((s) => esEntrenoRealizado(s, fechaActual));

  const rawByMuscle: Record<
    MuscleId,
    {
      entries: {
        session: SessionRow;
        basePoints: number;
        daysAgo: number;
      }[];
    }
  > = {
    hombros: { entries: [] },
    pectoral: { entries: [] },
    biceps: { entries: [] },
    antebrazos: { entries: [] },
    core: { entries: [] },
    cuadriceps: { entries: [] },
    aductores: { entries: [] },
    tibiales: { entries: [] },
    trapecio: { entries: [] },
    dorsal: { entries: [] },
    triceps: { entries: [] },
    lumbar: { entries: [] },
    gluteos: { entries: [] },
    isquios: { entries: [] },
    gemelos: { entries: [] },
  };

  for (const s of relevantSessions) {
    const stressMap = detectSessionStress(s);
    const daysAgo = Math.max(0, diffDaysISO(s.date, fechaActual));
    stressMap.forEach((pts, muscle) => {
      if (pts > 0) {
        rawByMuscle[muscle].entries.push({ session: s, basePoints: pts, daysAgo });
      }
    });
  }

  const result = {} as Record<MuscleId, MuscleLoadEntry>;

  (Object.keys(MUSCLE_CATALOG) as MuscleId[]).forEach((id) => {
    const meta = MUSCLE_CATALOG[id];
    const items = rawByMuscle[id].entries;
    const hasRecentStimulus = items.some((it) => it.daysAgo <= 1);

    let totalScore = 0;
    const contributions: MuscleSessionContribution[] = items
      .slice()
      .sort((a, b) => a.session.date.localeCompare(b.session.date))
      .map((it) => {
        // Decaimiento del 35% si ocurrió hace >= 48h y no se ha vuelto a estimular ese músculo
        const decayed = it.daysAgo >= 2 && !hasRecentStimulus;
        const effectivePoints = Number((it.basePoints * (decayed ? 0.65 : 1.0)).toFixed(1));
        totalScore += effectivePoints;
        return {
          id: it.session.id,
          date: it.session.date,
          title: it.session.planned_code || it.session.discipline,
          discipline: it.session.discipline,
          status: it.session.status,
          points: effectivePoints,
          decayed,
        };
      });

    const loadScore = Number(totalScore.toFixed(1));
    let status: MuscleLoadEntry["status"] = "none";
    let statusLabel = "Sin carga semanal";
    let fillColor = "#A1A1AA";
    let badgeClass =
      "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800";
    let physioAdvice = meta.physioNone;

    if (loadScore <= 0 || contributions.length === 0) {
      status = "none";
    } else if (loadScore >= 5.5) {
      status = "high";
      statusLabel = "Alta carga · Prioridad Descarga";
      fillColor = "#EF4444";
      badgeClass =
        "bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800/80";
      physioAdvice = meta.physioHigh;
    } else if (loadScore >= 3.0) {
      status = "moderate";
      statusLabel = "Fatiga media · Vigilar";
      fillColor = "#F97316";
      badgeClass =
        "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/80";
      physioAdvice = meta.physioModerate;
    } else {
      status = "optimal";
      statusLabel = "Óptimo · Carga asimilable";
      fillColor = "#22C55E";
      badgeClass =
        "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/80";
      physioAdvice = meta.physioOptimal;
    }

    result[id] = {
      meta,
      loadScore,
      stimuliCount: contributions.length,
      sessions: contributions,
      status,
      statusLabel,
      fillColor,
      badgeClass,
      physioAdvice,
    };
  });

  return result;
}
