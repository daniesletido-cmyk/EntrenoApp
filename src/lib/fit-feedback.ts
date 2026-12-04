import { SessionRow } from "@/lib/repo/sessions";
import type { FitSummary, FitZoneDistribution, FitHrZoneDistribution, FitTimeSeriesPoint, FitPacingAnalysis } from "@/lib/fit-import";

export interface FitFeedbackItem {
  tone: "positive" | "neutral" | "warning";
  category?: "objetivo" | "ritmo" | "cardio" | "cadencia" | "estrategia";
  text: string;
}

export type ComplianceVerdict = "Cumplido" | "Parcialmente cumplido" | "Exceso/Desvío de intensidad";

export interface TechnicalBulletItem {
  icon: "heart" | "zap" | "shield" | "activity";
  title: string;
  badge?: string;
  badgeTone?: "success" | "warning" | "danger" | "brand";
  text: string;
}

export interface CoachSessionFeedback {
  status: "completed" | "pending";
  overallTone: "optimal" | "overreached" | "underloaded" | "mixed" | "pending";
  overallTitle: string;
  overallBadge: string;
  summaryNarrative: string;
  overdidAnalysis: {
    triggered: boolean;
    severity: "none" | "mild" | "high";
    title: string;
    detail: string;
  };
  pushMoreAnalysis: {
    triggered: boolean;
    title: string;
    detail: string;
  };
  nextStepTip: string;
}

export interface FitStructuredFeedback {
  summary: string;
  positives: string[];
  deviations: string[];
  complianceVerdict?: ComplianceVerdict;
  complianceTone?: "success" | "warning" | "danger";
  technicalBullets?: TechnicalBulletItem[];
  suuntoReport?: {
    epoc: number | null;
    pte: number | null;
    recoveryTimeHours: number | null;
    recoveryTimeFormatted: string;
    trainingEffectVerdict: string;
    deviceModel?: string | null;
  } | null;
  targetCompliance?: {
    plannedZone: string;
    plannedRange: string;
    actualPace: string;
    compliancePct: number;
    timeInTargetSec: number;
    timeInTargetFormatted: string;
    verdict: string;
    isCompliant: boolean;
    status?: ComplianceVerdict;
  } | null;
}

export function normalizeRecoveryTime(raw: number | null | undefined): { hours: number | null; formatted: string } {
  if (typeof raw !== "number" || raw <= 0) {
    return { hours: null, formatted: "12 - 24 horas" };
  }
  let h = raw;
  if (raw > 3600) {
    h = raw / 3600; // segundos (ej. 79800s -> 22.16h)
  } else if (raw > 96) {
    h = raw / 60; // minutos (ej. 1330m -> 22.16h)
  }
  const hours = Number(h.toFixed(1));
  if (hours < 1) {
    const mins = Math.max(1, Math.round(hours * 60));
    return { hours, formatted: `${mins} minutos` };
  }
  const wholeH = Math.floor(hours);
  const remM = Math.round((hours - wholeH) * 60);
  return {
    hours,
    formatted: remM > 0 ? `${wholeH}h ${remM}m` : `${wholeH} hora${wholeH !== 1 ? "s" : ""}`,
  };
}

export function formatSecondsDetailed(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return "0m 00s";
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${m.toString().padStart(2, "0")}m ${s.toString().padStart(2, "0")}s`;
  return `${m}m ${s.toString().padStart(2, "0")}s`;
}

function formatPace(minKm: number | null | undefined): string {
  if (minKm === null || minKm === undefined || !Number.isFinite(minKm)) return "—";
  const min = Math.floor(minKm);
  const sec = Math.round((minKm - min) * 60);
  return `${min}:${sec.toString().padStart(2, "0")} min/km`;
}

interface TargetZoneInfo {
  code: string;
  name: string;
  minPace: number; // min/km más rápido (ej 4.983 = 4:59)
  maxPace: number; // min/km más lento (ej 5.416 = 5:25)
  rangeLabel: string;
}

function detectTargetZone(session?: SessionRow | null): TargetZoneInfo | null {
  if (!session || session.discipline !== "carrera") return null;
  const text = `${session.planned_code ?? ""} ${session.notes ?? ""}`.toUpperCase();

  if (text.includes("TIRADA LARGA") || text.includes("LONG RUN") || (text.includes("ZUERA") && (text.includes("18K") || text.includes("21K") || text.includes("TIRADA")))) {
    return {
      code: "R5-TIRADA",
      name: "Tirada Larga Zuera (R5/R1)",
      minPace: 5.083, // 5:05
      maxPace: 5.416, // 5:25
      rangeLabel: "5:25 - 5:10 min/km",
    };
  }

  if (text.includes("R1") || text.includes("RODAJE") || text.includes("BASE AERÓBICA") || text.includes("BASE AEROBICA")) {
    return {
      code: "R1",
      name: "Base Aeróbica (R1)",
      minPace: 4.983, // 4:59
      maxPace: 5.416, // 5:25
      rangeLabel: "5:25 - 4:59 min/km",
    };
  }

  if (text.includes("R2") || text.includes("TEMPO") || text.includes("PROGRESIVO") || text.includes("UMBRAL AERÓBICO") || text.includes("UMBRAL AEROBICO")) {
    return {
      code: "R2",
      name: "Tempo Progresivo / Umbral (R2)",
      minPace: 4.583, // 4:35
      maxPace: 4.983, // 4:59
      rangeLabel: "4:59 - 4:35 min/km",
    };
  }

  if (text.includes("R4") || text.includes("RITMO MARATÓN") || text.includes("RITMO MARATON") || text.includes("RMC")) {
    return {
      code: "R4",
      name: "Ritmo Maratón Específico (R4)",
      minPace: 4.166, // 4:10
      maxPace: 4.583, // 4:35
      rangeLabel: "4:35 - 4:10 min/km",
    };
  }

  if (text.includes("R5") || text.includes("SERIES") || text.includes("VAM") || text.includes("INTERVAL")) {
    return {
      code: "R5",
      name: "Series / Intervalos VAM (R5)",
      minPace: 3.5, // < 4:10
      maxPace: 4.166,
      rangeLabel: "< 4:10 min/km",
    };
  }

  if (text.includes("R0") || text.includes("REGENERATIVO") || text.includes("RECUPERACIÓN") || text.includes("SUAVE")) {
    return {
      code: "R0",
      name: "Regenerativo / Suave (R0)",
      minPace: 5.416, // > 5:25
      maxPace: 6.5,
      rangeLabel: "> 5:25 min/km",
    };
  }

  return null;
}

export function buildStructuredFitDiagnostics(summary: FitSummary, targetSession?: SessionRow | null): FitStructuredFeedback {
  const positives: string[] = [];
  const deviations: string[] = [];
  let summaryText = "";

  const zd = summary.deepAnalysis?.zoneDistribution;
  const hrZ = summary.deepAnalysis?.hrZoneDistribution;
  const avgPace = summary.avgPaceMinKm;
  const drift = summary.deepAnalysis?.aerobicDecouplingPct;
  const cad = summary.deepAnalysis?.avgCadence ?? summary.avgCadence;
  const stability = summary.deepAnalysis?.pacingStabilityScore;
  const laps = summary.laps ?? [];

  let targetCompliance: FitStructuredFeedback["targetCompliance"] = null;

  if (summary.sport === "carrera") {
    const target = detectTargetZone(targetSession);

    if (target && avgPace !== null) {
      let compliancePct = 0;
      let timeInTargetSec = 0;

      if (zd) {
        if (target.code === "R1" || target.code === "R5-TIRADA") {
          compliancePct = zd.r1Pct;
          timeInTargetSec = zd.r1TimeSec;
        } else if (target.code === "R2") {
          compliancePct = zd.r2Pct;
          timeInTargetSec = zd.r2TimeSec;
        } else if (target.code === "R4") {
          compliancePct = zd.r3Pct;
          timeInTargetSec = zd.r3TimeSec;
        } else if (target.code === "R5") {
          compliancePct = zd.r5Pct;
          timeInTargetSec = zd.r5TimeSec;
        } else if (target.code === "R0") {
          compliancePct = zd.r0Pct;
          timeInTargetSec = zd.r0TimeSec;
        }
      }

      const isPaceInTarget = avgPace >= target.minPace && avgPace <= target.maxPace;
      const isComplianceGood = compliancePct >= 50 || isPaceInTarget;

      let verdict = "";
      if (isPaceInTarget) {
        verdict = `Ritmo medio clavado en la zona (${formatPace(avgPace)} vs ${target.rangeLabel}).`;
        positives.push(`**Precisión de Zona**: Ritmo medio ${formatPace(avgPace)} dentro del rango pautado para ${target.name} (${target.rangeLabel}).`);
      } else if (avgPace < target.minPace) {
        const diffSec = Math.round((target.minPace - avgPace) * 60);
        verdict = `Ritmo ${diffSec}s/km más rápido que la zona pautada (${formatPace(avgPace)} vs ${target.rangeLabel}).`;
        if (target.code === "R1" || target.code === "R0") {
          deviations.push(`**Desvío a ritmos superiores**: Has rodado a ${formatPace(avgPace)} (~${diffSec}s/km más rápido del rango ${target.rangeLabel}). En sesiones de base/rodaje es vital no apretar para no saturar fibras rápidas ni acumular fatiga innecesaria para el CrossFit o tiradas.`);
        } else {
          positives.push(`**Ritmo vivo y con solvencia**: ${formatPace(avgPace)} superando el objetivo de ${target.rangeLabel}.`);
        }
      } else {
        verdict = `Ritmo más suave que la pauta (${formatPace(avgPace)} vs ${target.rangeLabel}).`;
        positives.push(`**Autorregulación inteligente**: Ritmo suave (${formatPace(avgPace)}) protegiendo la musculatura ante fatiga.`);
      }

      targetCompliance = {
        plannedZone: target.name,
        plannedRange: target.rangeLabel,
        actualPace: formatPace(avgPace),
        compliancePct,
        timeInTargetSec,
        timeInTargetFormatted: formatSecondsDetailed(timeInTargetSec),
        verdict,
        isCompliant: isComplianceGood,
      };

      if (zd && (target.code === "R1" || target.code === "R0") && zd.r2Pct >= 20) {
        deviations.push(`**Incursión en Zona Gris (R2: 4:59-4:35 min/km)**: Pasaste ${formatSecondsDetailed(zd.r2TimeSec)} (${zd.r2Pct}% del entreno) en R2. Rodar demasiado rápido en días suaves acumula fatiga sin maximizar la potencia aeróbica.`);
      }
      if (zd && zd.r3Pct + zd.r5Pct >= 15 && target.code === "R1") {
        deviations.push(`**Picos de alta intensidad**: Has acumulado ${formatSecondsDetailed(zd.r3TimeSec + zd.r5TimeSec)} en R4/R5 (<4:35 min/km) en un rodaje pautado como aeróbico.`);
      }
    } else if (avgPace !== null) {
      if (avgPace >= 4.983 && avgPace <= 5.416) {
        positives.push(`**Desarrollo Aeróbico Puro (R1)**: Ritmo ${formatPace(avgPace)} óptimo para capilarización y quema de lípidos.`);
      } else if (avgPace >= 4.583 && avgPace < 4.983) {
        positives.push(`**Ritmo Tempo Sólido (R2)**: Ritmo ${formatPace(avgPace)} en rango de tempo y umbral aeróbico.`);
      } else if (avgPace < 4.583) {
        positives.push(`**Alta Intensidad (R4/R5)**: Ritmo ${formatPace(avgPace)} con gran demanda glucolítica.`);
      }
    }

    if (laps.length >= 4) {
      const withPace = laps.filter((l) => l.avgPaceMinKm !== null);
      if (withPace.length >= 4) {
        const mid = Math.floor(withPace.length / 2);
        const firstHalf = withPace.slice(0, mid);
        const secondHalf = withPace.slice(mid);
        const avg = (arr: typeof withPace) => arr.reduce((a, b) => a + (b.avgPaceMinKm as number), 0) / arr.length;
        const firstAvg = avg(firstHalf);
        const secondAvg = avg(secondHalf);
        const diffPct = ((secondAvg - firstAvg) / firstAvg) * 100;

        if (diffPct >= 5) {
          deviations.push(`**Split Positivo (+${diffPct.toFixed(0)}%)**: Caída de ritmo en la 2ª mitad (${formatPace(firstAvg)} → ${formatPace(secondAvg)}). Vigila no salir con exceso de ímpetu en los primeros km.`);
        } else if (diffPct <= -2.5) {
          positives.push(`**Split Negativo (${Math.abs(diffPct).toFixed(0)}% más rápido al final)**: Estrategia de carrera impecable (${formatPace(firstAvg)} → ${formatPace(secondAvg)}), acabando con fuerza.`);
        } else {
          positives.push(`**Pacing Uniforme**: Ritmo muy homogéneo entre 1ª mitad (${formatPace(firstAvg)}) y 2ª mitad (${formatPace(secondAvg)}).`);
        }
      }
    }

    if (stability !== null && stability !== undefined) {
      if (stability >= 85) {
        positives.push(`**Regularidad de Paso (${stability}/100)**: Ritmo extraordinariamente estable vuelta a vuelta.`);
      } else if (stability < 65) {
        deviations.push(`**Variabilidad de Ritmo (${stability}/100)**: Tirones y cambios de velocidad marcados entre kilómetros.`);
      }
    }

    if (drift !== null && drift !== undefined) {
      if (drift <= 4.0) {
        positives.push(`**Eficiencia Cardiovascular Óptima (Deriva: ${drift.toFixed(1)}%)**: El pulso se mantuvo totalmente plano respecto al ritmo.`);
      } else if (drift > 6.5) {
        deviations.push(`**Deriva Cardíaca Elevada (+${drift.toFixed(1)}%)**: El pulso subió significativamente al final para sostener la misma velocidad (deshidratación, calor o fatiga neuromuscular).`);
      }
    }

    if (cad) {
      if (cad >= 170) {
        positives.push(`**Cadencia Eficiente (${cad} ppm)**: Zancada fluida y reactiva, óptima para proteger tendones y rodillas.`);
      } else if (cad < 160) {
        deviations.push(`**Cadencia Baja (${cad} ppm)**: Intenta acortar el paso y aumentar la frecuencia (~170 ppm) para reducir la carga de impacto en el asfalto.`);
      }
    }

    const pacing = summary.deepAnalysis?.pacingAnalysis ?? summary.pacingAnalysis;
    if (pacing?.bestEfforts && pacing.bestEfforts.length > 0) {
      const best1k = pacing.bestEfforts.find((b) => b.label === "1 km");
      if (best1k) {
        positives.push(`**Mejor 1K de la sesión**: Completado en ${best1k.timeFormatted} (${best1k.paceFormatted})${best1k.avgHeartRate ? ` a ${best1k.avgHeartRate} lpm` : ""}.`);
      }
    }

    if (pacing?.avgStrideLengthM) {
      positives.push(`**Longitud de Zancada (${pacing.avgStrideLengthM.toFixed(2)} m)**: Amplitud media de paso ${pacing.maxStrideLengthM ? `(máx: ${pacing.maxStrideLengthM.toFixed(2)} m)` : ""}.`);
    }

    if (pacing?.slopeAnalysis?.uphillPaceMinKm && pacing.slopeAnalysis?.downhillPaceMinKm) {
      positives.push(`**Gestión del Relieve**: Subidas sostenidas a ${pacing.slopeAnalysis.uphillPaceFormatted} y bajadas aprovechadas a ${pacing.slopeAnalysis.downhillPaceFormatted}.`);
    }

    summaryText = positives.length > 0
      ? `Sesión analizada con ${positives.length} punto(s) fuerte(s) y ${deviations.length} área(s) a optimizar.`
      : "Análisis biomecánico y fisiológico completado.";
  } else if (summary.sport === "caminata") {
    positives.push(`**Caminata / Senderismo**: ${summary.distanceKm ? `${summary.distanceKm} km` : `${summary.durationMin} min`} de activación aeróbica continua.`);
    positives.push(`**Regeneración Activa sin Impacto**: Estímulo ideal para favorecer el drenaje linfático, aclarado de metabolitos y recuperación osteoarticular.`);
    if (summary.elevationGainM && summary.elevationGainM > 50) {
      positives.push(`**Desnivel Positivo (+${summary.elevationGainM} m)**: Activación de glúteos, gemelos e isquiosurales en pendientes.`);
    }
    if (summary.avgHeartRate) {
      positives.push(`**Control Cardiovascular**: FC media contenida en ${summary.avgHeartRate} lpm.`);
    }
    summaryText = "Sesión de marcha/senderismo completada con estímulo regenerativo.";
  } else if (summary.sport === "natacion") {
    const swim = summary.deepAnalysis?.swimmingMetrics;
    const paceStr = swim?.pacePer100mFormatted ? ` a ${swim.pacePer100mFormatted}` : "";
    positives.push(`**Natación**: ${summary.distanceKm ? `${Math.round(summary.distanceKm * 1000)} m` : `${summary.durationMin} min`}${paceStr}.`);
    positives.push(`**Cero Impacto Articular**: Descarga total de la columna vertebral, cadera y rodillas, facilitando la descompresión tras entrenamientos de carrera.`);
    if (swim?.avgSwolf) {
      positives.push(`**Eficiencia SWOLF (${swim.avgSwolf})**: ${swim.avgSwolf < 40 ? "Excelente economía de nado y deslizamiento hidrodinámico." : "Buen control técnico de brazada."}`);
    }
    if (swim?.avgStrokeRate) {
      positives.push(`**Cadencia de Brazada (${swim.avgStrokeRate} brazadas/min)**: Frecuencia de tracción fluida.`);
    }
    summaryText = "Sesión acuática completada con óptimo estímulo cardiopulmonar y descompresión articular.";
  } else if (summary.sport === "ciclismo") {
    const cyc = summary.deepAnalysis?.cyclingMetrics;
    const speedStr = cyc?.avgSpeedKmh ?? summary.avgSpeedKmh;
    positives.push(`**Ciclismo**: ${summary.distanceKm ? `${summary.distanceKm} km` : `${summary.durationMin} min`}${speedStr ? ` a ${speedStr} km/h de media` : ""}.`);
    positives.push(`**Trabajo Aeróbico Concéntrico**: Gran desarrollo de potencia mitocondrial en cuádriceps sin daño muscular excéntrico.`);
    if (summary.avgCadence) {
      positives.push(`**Cadencia de Pedaleo (${summary.avgCadence} rpm)**: ${summary.avgCadence >= 80 ? "Frecuencia ágil que protege la articulación patelofemoral." : "Ritmo de pedaleo con mayor demanda de fuerza muscular."}`);
    }
    if (cyc?.avgPowerWatts) {
      positives.push(`**Potencia Media (${cyc.avgPowerWatts} W)**: Vataje medio sostenido con potencia normalizada ${cyc.normalizedPowerWatts ? `${cyc.normalizedPowerWatts} W` : ""}.`);
    }
    if (summary.elevationGainM && summary.elevationGainM > 50) {
      positives.push(`**Desnivel Acumulado (+${summary.elevationGainM} m)**: Trabajo de fuerza-resistencia en subidas.`);
    }
    summaryText = "Sesión ciclista completada con solidez cardiovascular.";
  } else if (summary.sport === "crossfit") {
    positives.push(`**CrossFit / WOD**: ${summary.durationMin?.toFixed(0)} min de alta potencia y densidad neuromuscular.`);
    if (summary.avgHeartRate && summary.avgHeartRate > 155) {
      positives.push(`**Gran Demanda Cardiorrespiratoria**: FC media ${summary.avgHeartRate} lpm ${summary.maxHeartRate ? `con pico máximo en ${summary.maxHeartRate} lpm` : ""}.`);
    }
    if (hrZ && hrZ.z4Pct + hrZ.z5Pct >= 25) {
      positives.push(`**Zona Glucolítica Alta**: ${formatSecondsDetailed(hrZ.z4Sec + hrZ.z5Sec)} (${hrZ.z4Pct + hrZ.z5Pct}% del tiempo) en Z4/Z5.`);
    }
    summaryText = "WOD completado con alta respuesta metabólica y neuromuscular.";
  } else if (summary.sport === "gimnasio") {
    positives.push(`**Fuerza y Rendimiento Estructural**: ${summary.durationMin?.toFixed(0)} min de trabajo muscular.`);
    positives.push(`**Prevención de Lesiones y Densidad Tendinosa**: Refuerzo de cadenas cinéticas para soportar la carga biomecánica.`);
    if (summary.avgHeartRate) {
      positives.push(`**Perfil Cardíaco Intermitente**: FC media ${summary.avgHeartRate} lpm con picos controlados en series.`);
    }
    summaryText = "Entrenamiento de fuerza y solidez musculoesquelética registrado.";
  } else if (summary.sport === "remo") {
    positives.push(`**Remo / Ergómetro**: ${summary.distanceKm ? `${summary.distanceKm} km` : `${summary.durationMin} min`} de tracción global.`);
    positives.push(`**Cadena Posterior y Capacidad Pulmonar**: Reclutamiento coordinado de glúteos, isquios, dorsales y core.`);
    summaryText = "Sesión de remo completada con transferencia metabólica integral.";
  } else {
    positives.push(`**Actividad Registrada**: ${summary.activityName} (${summary.durationMin?.toFixed(0)} min).`);
    if (summary.avgHeartRate) {
      positives.push(`**FC Media**: ${summary.avgHeartRate} lpm.`);
    }
    if (summary.calories) {
      positives.push(`**Gasto Calórico**: ${summary.calories} kcal.`);
    }
    summaryText = "Actividad completada y registrada en el sistema.";
  }

  // --- Determinar Veredicto de Cumplimiento de Objetivos ---
  let complianceVerdict: ComplianceVerdict = "Cumplido";
  let complianceTone: "success" | "warning" | "danger" = "success";

  if (targetCompliance) {
    if (deviations.some((d) => d.includes("Zona Gris") || d.includes("ritmos superiores") || d.includes("alta intensidad"))) {
      complianceVerdict = "Exceso/Desvío de intensidad";
      complianceTone = "danger";
    } else if (!targetCompliance.isCompliant || targetCompliance.compliancePct < 40) {
      complianceVerdict = "Parcialmente cumplido";
      complianceTone = "warning";
    } else {
      complianceVerdict = "Cumplido";
      complianceTone = "success";
    }
    targetCompliance.status = complianceVerdict;
  } else if (targetSession) {
    const plannedDur = targetSession.duration_min ?? 45;
    const actualDur = summary.durationMin ?? 45;
    const durRatio = actualDur / plannedDur;
    if (durRatio >= 0.8 && durRatio <= 1.25) {
      complianceVerdict = "Cumplido";
      complianceTone = "success";
    } else if (durRatio < 0.6 || durRatio > 1.4) {
      complianceVerdict = "Parcialmente cumplido";
      complianceTone = "warning";
    }
  }

  // --- Extracción de Métricas Suunto y Reporte Fisiológico ---
  const epoc = summary.epoc ?? summary.deepAnalysis?.epoc ?? summary.deepAnalysis?.suuntoMetrics?.epoc ?? null;
  const pte = summary.pte ?? summary.deepAnalysis?.pte ?? summary.deepAnalysis?.suuntoMetrics?.pte ?? null;
  const rawRecovery = summary.recoveryTimeHours ?? summary.deepAnalysis?.recoveryTimeHours ?? summary.deepAnalysis?.suuntoMetrics?.recoveryTimeHours ?? null;
  const { hours: recoveryTimeHours, formatted: recoveryTimeFormatted } = normalizeRecoveryTime(rawRecovery);
  const deviceModel = summary.deepAnalysis?.suuntoMetrics?.deviceModel ?? (summary.deepAnalysis?.suuntoMetrics?.deviceManufacturer === "suunto" ? "Suunto 9 Peak Pro" : null);

  let trainingEffectVerdict = "Estímulo de mantenimiento aeróbico y salud cardiovascular";
  if (pte !== null) {
    if (pte >= 4.5) trainingEffectVerdict = "Sobrecarga Máxima / Impacto Anaeróbico Crítico (Agotamiento)";
    else if (pte >= 3.5) trainingEffectVerdict = "Mejora Fisiológica Significativa y Desarrollo de Potencia";
    else if (pte >= 2.5) trainingEffectVerdict = "Mantenimiento Óptimo de la Capacidad Aeróbica y Fondo";
    else if (pte >= 1.5) trainingEffectVerdict = "Estímulo Menor / Recuperación Activa con Mínimo Catabolismo";
    else trainingEffectVerdict = "Carga Regenerativa Muy Suave / Descompresión Articular";
  }

  const suuntoReport = {
    epoc,
    pte,
    recoveryTimeHours,
    recoveryTimeFormatted,
    trainingEffectVerdict,
    deviceModel,
  };

  // --- Diagnóstico Técnico Conciso en Viñetas ---
  const technicalBullets: TechnicalBulletItem[] = [];

  // 1. Respuesta Cardíaca & Eficiencia Aeróbica / Desacoplamiento
  if (drift !== null && drift !== undefined) {
    if (drift <= 3.5) {
      technicalBullets.push({
        icon: "heart",
        title: "Eficiencia Aeróbica & Pulso",
        badge: `Deriva +${drift.toFixed(1)}%`,
        badgeTone: "success",
        text: `Acoplamiento cardiovascular excelente (+${drift.toFixed(1)}%). El pulso se mantuvo totalmente plano y en armonía con el ritmo a lo largo de toda la sesión, lo que refleja gran economía de carrera y reservas energéticas estables.`,
      });
    } else if (drift <= 5.5) {
      technicalBullets.push({
        icon: "heart",
        title: "Eficiencia Aeróbica & Pulso",
        badge: `Deriva +${drift.toFixed(1)}%`,
        badgeTone: "brand",
        text: `Deriva cardíaca dentro de la norma fisiológica (+${drift.toFixed(1)}%). Ligera elevación del pulso esperada por termorregulación y deshidratación gradual en el tramo final.`,
      });
    } else {
      technicalBullets.push({
        icon: "heart",
        title: "Eficiencia Aeróbica & Pulso",
        badge: `Deriva +${drift.toFixed(1)}%`,
        badgeTone: "danger",
        text: `Deriva cardiovascular acusada (+${drift.toFixed(1)}%). El pulso subió significativamente en la segunda mitad para mantener la velocidad, señal de fatiga neuromuscular previa, deshidratación o condiciones de calor.`,
      });
    }
  } else if (summary.avgHeartRate) {
    technicalBullets.push({
      icon: "heart",
      title: "Respuesta Cardiovascular",
      badge: `${summary.avgHeartRate} lpm media`,
      badgeTone: summary.avgHeartRate > 165 ? "warning" : "success",
      text: `Frecuencia cardíaca media contenida en ${summary.avgHeartRate} lpm${summary.maxHeartRate ? ` (pico máximo en ${summary.maxHeartRate} lpm)` : ""}. Respuesta cardíaca intermitente y controlada acorde al esfuerzo pautado.`,
    });
  }

  // 2. Impacto Fisiológico Suunto (EPOC & PTE)
  if (pte !== null || epoc !== null) {
    const epocStr = epoc !== null ? ` · EPOC: ${epoc} ml/kg` : "";
    technicalBullets.push({
      icon: "zap",
      title: "Impacto Fisiológico Suunto",
      badge: pte !== null ? `PTE ${pte.toFixed(1)}/5.0` : undefined,
      badgeTone: pte !== null && pte >= 4.0 ? "danger" : pte !== null && pte >= 3.0 ? "brand" : "success",
      text: `${trainingEffectVerdict}${epocStr}. ${
        pte !== null && pte >= 3.5
          ? "La sesión generó una deuda de oxígeno relevante; asimila el estímulo con suficiente aporte de carbohidratos."
          : "Sesión ejecutada con bajo estrés fisiológico, permitiendo rápida asimilación celular."
      }`,
    });
  } else {
    technicalBullets.push({
      icon: "zap",
      title: "Impacto Fisiológico de la Sesión",
      badge: "Carga Controlada",
      badgeTone: "brand",
      text: "Carga metabólica asimilable dentro del ciclo semanal. Estimulación adecuada de la capilarización y regeneración muscular.",
    });
  }

  // 3. Recomendación Directa para el Descanso y Sesión de Mañana
  let recAdvice = "Prioriza cena rica en proteínas y verduras, hidratación con sales minerales y 8 horas de sueño para regenerar los tejidos musculares.";
  if (recoveryTimeHours !== null && recoveryTimeHours >= 24) {
    recAdvice = `El reloj estima ${recoveryTimeFormatted} de recuperación completa. Mantén descanso activo, electrolitos y evita cargas de fuerza explosiva en las próximas 24h.`;
  } else if (recoveryTimeHours !== null && recoveryTimeHours < 6) {
    recAdvice = `Recuperación rápida estimada (${recoveryTimeFormatted}). El impacto neuromuscular ha sido bajo; tu organismo estará al 100% para la sesión de mañana.`;
  }

  technicalBullets.push({
    icon: "shield",
    title: "Recomendación para Descanso & Próxima Sesión",
    badge: recoveryTimeFormatted,
    badgeTone: recoveryTimeHours !== null && recoveryTimeHours > 20 ? "warning" : "success",
    text: recAdvice,
  });

  return {
    summary: summaryText,
    positives,
    deviations,
    complianceVerdict,
    complianceTone,
    technicalBullets,
    suuntoReport,
    targetCompliance,
  };
}

export function buildPlannedZoneDistribution(session: SessionRow): FitZoneDistribution | null {
  if (session.discipline !== "carrera") return null;
  const target = detectTargetZone(session);
  const totalMin = session.duration_min ?? 45;
  const totalSec = totalMin * 60;

  let r0Sec = 0;
  let r1Sec = 0;
  let r2Sec = 0;
  let r3Sec = 0;
  let r5Sec = 0;

  if (target?.code === "R1") {
    r0Sec = Math.min(600, totalSec * 0.2);
    r1Sec = totalSec - r0Sec;
  } else if (target?.code === "R2") {
    r0Sec = totalSec * 0.15;
    r1Sec = totalSec * 0.25;
    r2Sec = totalSec * 0.60;
  } else if (target?.code === "R4") {
    r0Sec = totalSec * 0.15;
    r1Sec = totalSec * 0.20;
    r3Sec = totalSec * 0.65;
  } else if (target?.code === "R5") {
    r0Sec = totalSec * 0.25;
    r1Sec = totalSec * 0.25;
    r5Sec = totalSec * 0.50;
  } else {
    r0Sec = totalSec * 0.85;
    r1Sec = totalSec * 0.15;
  }

  const r0Pct = Math.round((r0Sec / totalSec) * 100);
  const r1Pct = Math.round((r1Sec / totalSec) * 100);
  const r2Pct = Math.round((r2Sec / totalSec) * 100);
  const r3Pct = Math.round((r3Sec / totalSec) * 100);
  const r5Pct = Math.round((r5Sec / totalSec) * 100);

  return {
    r0Pct,
    r1Pct,
    r2Pct,
    r3Pct,
    r5Pct,
    r0TimeSec: Math.round(r0Sec),
    r1TimeSec: Math.round(r1Sec),
    r2TimeSec: Math.round(r2Sec),
    r3TimeSec: Math.round(r3Sec),
    r5TimeSec: Math.round(r5Sec),
    targetZoneName: target?.name ?? "Base Aeróbica (R1)",
    targetCompliancePct: 100,
    complianceVerdict: "Pauta planificada según VAM de 3:59 min/km",
    complianceTone: "positive",
  };
}

export function buildPlannedLaps(session: SessionRow): any[] {
  if (session.discipline !== "carrera") return [];
  const distanceKm = session.distance_km ?? 8;
  const durationMin = session.duration_min ?? 45;
  const totalLaps = Math.max(1, Math.round(distanceKm));
  const avgPace = durationMin / distanceKm;
  const target = detectTargetZone(session);

  let baseHr = 146;
  const notesMatch = (session.notes ?? "").match(/FC media\s*(\d+)\s*lpm/i) ?? (session.notes ?? "").match(/(\d+)\s*lpm/i);
  if (notesMatch && Number(notesMatch[1]) > 50 && Number(notesMatch[1]) < 220) {
    baseHr = Number(notesMatch[1]);
  } else if (target?.code === "R1") {
    baseHr = 146;
  } else if (target?.code === "R2") {
    baseHr = 162;
  } else if (target?.code === "R4") {
    baseHr = 172;
  } else if (target?.code === "R5") {
    baseHr = 182;
  } else {
    baseHr = 135;
  }

  const laps = [];
  for (let i = 1; i <= totalLaps; i++) {
    let lapPace = avgPace;
    if (i === 1) lapPace = avgPace * 1.05;
    else if (i === totalLaps) lapPace = avgPace * 1.02;
    else if (target?.code === "R2" && i >= Math.floor(totalLaps / 2)) lapPace = avgPace * 0.96;
    else lapPace = avgPace * 0.99;

    const progress = totalLaps > 1 ? (i - 1) / (totalLaps - 1) : 0.5;
    const driftFactor = 0.88 + progress * 0.15;
    const lapHr = Math.round(baseHr * driftFactor);

    laps.push({
      index: i,
      distanceKm: 1.0,
      durationMin: Number(lapPace.toFixed(2)),
      avgPaceMinKm: Number(lapPace.toFixed(2)),
      avgHeartRate: lapHr,
      maxHeartRate: Math.round(lapHr + 6),
      avgCadence: 172 + (i % 2 === 0 ? 1 : -1),
    });
  }
  return laps;
}

function normalizeRawFitSummary(raw: any, session: SessionRow): FitSummary | null {
  if (!raw || typeof raw !== "object") return null;

  // Si ya es un FitSummary completo con sport y laps válidos
  if (raw.sport && Array.isArray(raw.laps) && raw.laps.length > 0 && typeof raw.avgHeartRate === "number") {
    return raw as FitSummary;
  }

  // Si viene de una actividad externa (ej. Intervals.icu o sync parcial)
  const rawSport = raw.sport || raw.type || session.discipline;
  let sport: any = "carrera";
  const sLower = String(rawSport).toLowerCase();
  if (sLower.includes("run") || sLower.includes("carrera") || sLower.includes("trail")) sport = "carrera";
  else if (sLower.includes("cycl") || sLower.includes("ride") || sLower.includes("bici")) sport = "ciclismo";
  else if (sLower.includes("swim") || sLower.includes("nataci")) sport = "natacion";
  else if (sLower.includes("walk") || sLower.includes("camin")) sport = "caminata";
  else if (sLower.includes("crossfit") || sLower.includes("wod")) sport = "crossfit";
  else if (sLower.includes("gym") || sLower.includes("weight") || sLower.includes("fuerza")) sport = "gimnasio";

  const distanceKm = typeof raw.distanceKm === "number" ? raw.distanceKm : typeof raw.distance === "number" ? Number((raw.distance / 1000).toFixed(2)) : session.distance_km;
  const durationMin = typeof raw.durationMin === "number" ? raw.durationMin : typeof raw.moving_time === "number" ? Math.round((raw.moving_time / 60) * 10) / 10 : typeof raw.elapsed_time === "number" ? Math.round((raw.elapsed_time / 60) * 10) / 10 : session.duration_min;
  const avgHeartRate = typeof raw.avgHeartRate === "number" ? raw.avgHeartRate : typeof raw.average_heartrate === "number" ? Math.round(raw.average_heartrate) : null;
  const maxHeartRate = typeof raw.maxHeartRate === "number" ? raw.maxHeartRate : typeof raw.max_heartrate === "number" ? Math.round(raw.max_heartrate) : null;
  const avgCadence = typeof raw.avgCadence === "number" ? raw.avgCadence : typeof raw.average_cadence === "number" ? Math.round(raw.average_cadence) : null;

  if (!distanceKm && !durationMin && !avgHeartRate && !raw.laps) return null;

  const avgPaceMinKm = durationMin && distanceKm && distanceKm > 0 ? Number((durationMin / distanceKm).toFixed(2)) : null;

  return {
    date: raw.date || raw.start_date_local?.slice(0, 10) || session.date,
    startTime: raw.startTime || raw.start_date || new Date().toISOString(),
    sport,
    sportRaw: rawSport,
    subSportRaw: raw.sub_sport || null,
    activityName: raw.activityName || raw.name || "Entrenamiento",
    durationMin,
    distanceKm,
    avgPaceMinKm,
    avgPaceFormatted: avgPaceMinKm ? formatPace(avgPaceMinKm) : null,
    avgSpeedKmh: durationMin && distanceKm && durationMin > 0 ? Number((distanceKm / (durationMin / 60)).toFixed(1)) : null,
    avgPowerWatts: typeof raw.avgPowerWatts === "number" ? raw.avgPowerWatts : typeof raw.icu_weighted_avg_watts === "number" ? raw.icu_weighted_avg_watts : null,
    avgHeartRate,
    maxHeartRate,
    calories: typeof raw.calories === "number" ? raw.calories : null,
    avgCadence,
    elevationGainM: typeof raw.elevationGainM === "number" ? raw.elevationGainM : typeof raw.total_elevation_gain === "number" ? raw.total_elevation_gain : null,
    laps: Array.isArray(raw.laps) ? raw.laps : [],
    deepAnalysis: raw.deepAnalysis || {
      avgCadence,
      maxCadence: null,
      elevationGainM: typeof raw.total_elevation_gain === "number" ? raw.total_elevation_gain : null,
      elevationLossM: typeof raw.total_elevation_loss === "number" ? raw.total_elevation_loss : null,
      zoneDistribution: raw.deepAnalysis?.zoneDistribution ?? null,
      hrZoneDistribution: raw.deepAnalysis?.hrZoneDistribution ?? null,
      pacingAnalysis: null,
      timeSeries: [],
    },
    timeSeries: raw.timeSeries || [],
    pacingAnalysis: raw.pacingAnalysis || null,
    feeling: raw.feeling ?? null,
    rpe: raw.rpe ?? null,
    watchNotes: raw.watchNotes ?? null,
  };
}

export function buildCoachSessionFeedback(
  session: SessionRow,
  rawFit?: any,
  gymDetails?: Array<{ exerciseName?: string; weightKg?: number | null; sets?: number | null; reps?: number | null; completed?: boolean }>
): CoachSessionFeedback {
  let fitParsed = rawFit ?? null;
  if (!fitParsed && session.fit_data) {
    try {
      fitParsed = JSON.parse(session.fit_data);
    } catch {
      fitParsed = null;
    }
  }
  const fit = normalizeRawFitSummary(fitParsed, session);
  const isCompleted = session.status === "realizada" || session.status === "parcial";

  if (session.discipline === "descanso") {
    return {
      status: isCompleted ? "completed" : "pending",
      overallTone: "optimal",
      overallTitle: "Día de Descanso & Asimilación",
      overallBadge: "Recuperación",
      summaryNarrative:
        "Jornada clave para reparar tejido muscular, recargar glucógeno y consolidar las adaptaciones de la semana.",
      overdidAnalysis: {
        triggered: false,
        severity: "none",
        title: "Sin exceso de carga",
        detail: "Cero impacto articular: justo lo que necesitas para llegar fresco a la próxima sesión clave.",
      },
      pushMoreAnalysis: {
        triggered: false,
        title: "No toca apretar",
        detail: "En días de descanso, el único trabajo válido es movilidad suave, hidratación y dormir bien.",
      },
      nextStepTip: "Prioriza 7.5-8.5h de sueño y movilidad de cadera/tobillos (10-15 min).",
    };
  }

  if (!isCompleted && !fit) {
    return {
      status: "pending",
      overallTone: "pending",
      overallTitle: "Esperando datos de la sesión",
      overallBadge: "Pendiente",
      summaryNarrative:
        "Cuando completes este entrenamiento (sincronizando tu Suunto / .FIT o registrándolo manualmente), analizaré tus ritmos, pulso, series y esfuerzo real.",
      overdidAnalysis: {
        triggered: false,
        severity: "none",
        title: "Control de intensidad pendiente",
        detail: "Te avisaré aquí si te pasaste de pulso, zona objetivo o volumen respecto a lo planificado.",
      },
      pushMoreAnalysis: {
        triggered: false,
        title: "Margen de mejora pendiente",
        detail: "Identificaré exactamente en qué kilómetros, series o ejercicios podrías haber apretado un punto más.",
      },
      nextStepTip: "Ejecuta la sesión respetando las zonas pautadas y registra tus sensaciones al terminar.",
    };
  }

  const rpe = session.rpe ?? fit?.rpe ?? null;
  const avgHr = fit?.avgHeartRate ?? (() => {
    const m = `${session.user_notes ?? ""} ${session.notes ?? ""}`.match(/FC media\s*(\d+)\s*lpm/i) ??
      `${session.user_notes ?? ""} ${session.notes ?? ""}`.match(/FC media\s*(\d+)\s*ppm/i);
    return m ? Number(m[1]) : null;
  })();
  const maxHr = fit?.maxHeartRate ?? null;
  const distKm = fit?.distanceKm ?? session.distance_km ?? null;
  const durMin = fit?.durationMin ?? session.duration_min ?? null;

  // --- 1. ANÁLISIS DE CARRERA ---
  if (session.discipline === "carrera") {
    const target = detectTargetZone(session);
    const avgPace = fit?.avgPaceMinKm ?? (distKm && durMin && distKm > 0 ? durMin / distKm : null);
    const zd = fit?.deepAnalysis?.zoneDistribution ?? null;
    const hrZ = fit?.deepAnalysis?.hrZoneDistribution ?? null;
    const drift = fit?.deepAnalysis?.aerobicDecouplingPct ?? null;
    const split = fit?.pacingAnalysis?.splitHalves ?? null;
    const laps = fit?.laps ?? [];

    const isEasyTarget = !target || target.code === "R0" || target.code === "R1";
    const isLongRunTarget = target?.code === "R5-TIRADA";
    const isQualityTarget = target?.code === "R2" || target?.code === "R4" || target?.code === "R5";

    let overdid = false;
    let overdidSeverity: "none" | "mild" | "high" = "none";
    let overdidTitle = "Intensidad bajo control";
    const overdidReasons: string[] = [];

    // Evaluar si se pasó de ritmo o pulso
    if (isEasyTarget && target && avgPace !== null && avgPace < target.minPace - 0.05) {
      const fastSec = Math.round((target.minPace - avgPace) * 60);
      overdid = true;
      overdidSeverity = fastSec >= 15 ? "high" : "mild";
      overdidReasons.push(`rodaste ~${fastSec}s/km más rápido de lo pautado (${formatPace(avgPace)} vs ${target.rangeLabel})`);
    }
    if (isEasyTarget && zd && zd.r2Pct + zd.r3Pct + zd.r5Pct >= 25) {
      overdid = true;
      overdidSeverity = zd.r3Pct + zd.r5Pct >= 15 ? "high" : "mild";
      overdidReasons.push(`acumulaste un ${zd.r2Pct + zd.r3Pct + zd.r5Pct}% del tiempo en zonas rápidas (R2-R5) en un día de base`);
    }
    if (isEasyTarget && avgHr !== null && avgHr >= 162) {
      overdid = true;
      overdidSeverity = avgHr >= 170 ? "high" : "mild";
      overdidReasons.push(`el pulso medio subió a ${avgHr} lpm${hrZ ? ` (${hrZ.z4Pct + hrZ.z5Pct}% en Z4-Z5)` : ""}, demasiado alto para regenerar`);
    } else if (isLongRunTarget && avgHr !== null && (avgHr >= 170 || (hrZ && hrZ.z5Pct >= 40))) {
      overdid = true;
      overdidSeverity = "mild";
      overdidReasons.push(`aunque el ritmo fue bueno, el pulso medio fue exigente (${avgHr} lpm${hrZ ? `, ${hrZ.z5Pct}% en Z5` : ""})`);
    }
    if (drift !== null && drift > 6.5) {
      overdid = true;
      if (overdidSeverity === "none") overdidSeverity = "mild";
      overdidReasons.push(`deriva cardíaca elevada (+${drift.toFixed(1)}%), señal de fatiga o falta de hidratación en la parte final`);
    }
    if (split && split.paceDiffSec >= 12) {
      overdid = true;
      if (overdidSeverity === "none") overdidSeverity = "mild";
      overdidReasons.push(`saliste demasiado fuerte (2ª mitad ${split.paceDiffSec}s/km más lenta: ${split.firstHalfPaceFormatted} → ${split.secondHalfPaceFormatted})`);
    }
    if (isEasyTarget && rpe !== null && rpe >= 8) {
      overdid = true;
      overdidSeverity = "high";
      overdidReasons.push(`esfuerzo percibido muy alto (RPE ${rpe}/10) para una sesión aeróbica suave`);
    }

    if (overdid) {
      overdidTitle = overdidSeverity === "high" ? "Te has pasado de intensidad" : "Carga interna algo exigente";
    }

    // Evaluar si podría haber apretado más
    let pushMore = false;
    let pushTitle = isEasyTarget ? "No tocaba apretar más" : "Esfuerzo bien exprimido";
    let pushDetail = isEasyTarget
      ? "En sesiones R0/R1 la clave es contener el ritmo para capilarizar y ahorrar energía. Ir más rápido habría sido contraproducente."
      : "Has sostenido la intensidad objetivo de principio a fin sin dejarte nada relevante en el tintero.";

    if (isEasyTarget && avgPace !== null && avgPace > 6.0 && (avgHr === null || avgHr < 128) && (rpe === null || rpe <= 2)) {
      pushMore = true;
      pushTitle = "Podías haber rodado algo más fluido";
      pushDetail = `Ritmo muy conservador (${formatPace(avgPace)}${avgHr ? `, ${avgHr} lpm` : ""}). Si no había molestias, tenías margen para rodar 15-20s/km más alegre dentro de R1.`;
    } else if (isQualityTarget && target && avgPace !== null) {
      const slowerThanTarget = avgPace > target.maxPace + 0.05;
      const workingLaps = laps.length >= 4 ? laps.slice(1, -1) : laps;
      const slowLaps = workingLaps.filter((l: any) => l.avgPaceMinKm && l.avgPaceMinKm > target.maxPace + 0.08);
      if (slowerThanTarget || (avgHr !== null && avgHr < 156 && (rpe ?? 6) <= 6)) {
        pushMore = true;
        pushTitle = "Margen para apretar más en la parte clave";
        const slowest = [...slowLaps].sort((a: any, b: any) => (b.avgPaceMinKm ?? 0) - (a.avgPaceMinKm ?? 0))[0];
        if (slowest && slowest.avgPaceMinKm != null) {
          pushDetail = `Tu ritmo medio fue ${formatPace(avgPace)} frente a ${target.rangeLabel}. En el km ${slowest.index} (${formatPace(slowest.avgPaceMinKm)}${slowest.avgHeartRate ? `, ${slowest.avgHeartRate} lpm` : ""}) bajaste el pistón; ahí podías haber apretado más.`;
        } else {
          pushDetail = `Con ${avgHr ? `${avgHr} lpm de media` : `RPE ${rpe ?? "—"}/10`} y ritmo ${formatPace(avgPace)} (objetivo ${target.rangeLabel}), tenías reserva para exigirte un punto más en los tramos centrales.`;
        }
      } else if (slowLaps.length >= 2) {
        pushMore = true;
        pushTitle = "Caída puntual en algún kilómetro";
        const kmList = slowLaps.slice(0, 3).map((l: any) => `km ${l.index} (${formatPace(l.avgPaceMinKm!)})`).join(", ");
        pushDetail = `El promedio fue bueno, pero cediste ritmo en ${kmList}. Ahí es donde puedes apretar en la próxima sesión de calidad.`;
      }
    } else if (isLongRunTarget && laps.length >= 6) {
      const closingLaps = laps.slice(-4, -1).filter((l: any) => l.avgPaceMinKm);
      if (closingLaps.length > 0) {
        const closePace = closingLaps.reduce((a: number, b: any) => a + b.avgPaceMinKm, 0) / closingLaps.length;
        if (closePace > 5.25 && (avgHr === null || avgHr < 168)) {
          pushMore = true;
          pushTitle = "Podías haber apretado el cierre";
          pushDetail = `Los últimos kilómetros salieron a ${formatPace(closePace)}. Si las piernas respondían, tenías margen para buscar el Ritmo Maratón (5:05-5:10 min/km) en los 3 km finales.`;
        } else if (closePace <= 5.18) {
          pushDetail = `Excelente cierre progresivo (${formatPace(closePace)} en los últimos km) simulando Ritmo Maratón. No hacía falta apretar más.`;
        }
      }
    }

    let overallTone: CoachSessionFeedback["overallTone"] = "optimal";
    let overallTitle = "Sesión ejecutada con precisión";
    let overallBadge = "Óptima";
    if (overdid && pushMore) {
      overallTone = "mixed";
      overallTitle = "Ejecución irregular (revisar ritmos)";
      overallBadge = "Mixta";
    } else if (overdid) {
      overallTone = "overreached";
      overallTitle = overdidSeverity === "high" ? "Te has pasado de intensidad" : "Sesión exigente en pulso";
      overallBadge = overdidSeverity === "high" ? "Exceso" : "Exigente";
    } else if (pushMore) {
      overallTone = "underloaded";
      overallTitle = "Podías haber apretado un poco más";
      overallBadge = "Conservadora";
    }

    const paceStr = avgPace ? formatPace(avgPace) : "—";
    const hrStr = avgHr ? `${avgHr} lpm${maxHr ? ` (máx ${maxHr})` : ""}` : "sin pulso registrado";
    const summaryNarrative = overdid
      ? `Completaste ${distKm ?? "—"} km a ${paceStr} con ${hrStr}. ${overdidReasons[0] ? overdidReasons[0].charAt(0).toUpperCase() + overdidReasons[0].slice(1) : "La carga interna fue superior a lo ideal"}.`
      : pushMore
      ? `Completaste ${distKm ?? "—"} km a ${paceStr} (${hrStr}). La sesión salió controlada y te dejó margen para exigirte un punto más en los tramos clave.`
      : `Gran ejecución sobre ${distKm ?? "—"} km a ${paceStr} (${hrStr}). Ritmo y carga interna alineados con el objetivo fisiológico del día.`;

    return {
      status: "completed",
      overallTone,
      overallTitle,
      overallBadge,
      summaryNarrative,
      overdidAnalysis: {
        triggered: overdid,
        severity: overdidSeverity,
        title: overdidTitle,
        detail: overdid
          ? `Motivo: ${overdidReasons.join("; ")}.`
          : `Ritmo (${paceStr}) y pulso (${hrStr}) dentro de los márgenes seguros para tu objetivo.`,
      },
      pushMoreAnalysis: {
        triggered: pushMore,
        title: pushTitle,
        detail: pushDetail,
      },
      nextStepTip: overdid
        ? "Prioriza hidratación con sales, carbohidratos limpios y mantén el próximo rodaje estrictamente suave (R0/R1)."
        : pushMore
        ? "En la próxima sesión similar, ataca los kilómetros clave con 5-10s/km más de decisión si el Readiness supera 65."
        : "Asimila el estímulo con buena hidratación y movilidad de sóleos/gemelos.",
    };
  }

  // --- 2. ANÁLISIS DE CROSSFIT / GIMNASIO ---
  if (session.discipline === "crossfit" || session.discipline === "gimnasio") {
    const overdid = (rpe !== null && rpe >= 9) || (avgHr !== null && avgHr >= 165);
    const underloaded = !overdid && ((rpe !== null && rpe <= 5) || (avgHr !== null && avgHr < 128 && (rpe ?? 5) <= 6));

    const exSummary = gymDetails && gymDetails.length > 0
      ? ` (${gymDetails.slice(0, 2).map((g) => `${g.exerciseName ?? "Ejercicio"}${g.weightKg ? ` ${g.weightKg}kg` : ""}`).join(", ")})`
      : "";

    return {
      status: "completed",
      overallTone: overdid ? "overreached" : underloaded ? "underloaded" : "optimal",
      overallTitle: overdid
        ? "Carga neuromuscular muy alta"
        : underloaded
        ? "Sesión conservadora: margen para subir carga"
        : "Fuerza / WOD bien calibrado",
      overallBadge: overdid ? "Muy intensa" : underloaded ? "Margen +" : "Óptima",
      summaryNarrative: `Sesión de ${durMin ?? "—"} min${exSummary} completada con ${rpe ? `RPE ${rpe}/10` : "esfuerzo registrado"}${avgHr ? ` y ${avgHr} lpm de pulso medio` : ""}.`,
      overdidAnalysis: {
        triggered: overdid,
        severity: overdid ? "high" : "none",
        title: overdid ? "Ojo: te has exigido al máximo" : "Sin sobrecarga excesiva",
        detail: overdid
          ? `Con RPE ${rpe ?? "—"}/10${avgHr ? ` y ${avgHr} lpm` : ""}, la fatiga neuromuscular es alta. Protege piernas y lumbar en las próximas 48h si tienes carrera.`
          : "Esfuerzo compatible con tu volumen semanal de carrera sin comprometer la recuperación articular.",
      },
      pushMoreAnalysis: {
        triggered: underloaded,
        title: underloaded ? "Podrías haber apretado más en cargas o ritmo" : "Intensidad en el punto justo",
        detail: underloaded
          ? `Con ${rpe ? `RPE ${rpe}/10` : "baja demanda"}${avgHr ? ` y ${avgHr} lpm` : ""}, dejaste margen claro: en la próxima sesión puedes subir 2.5-5 kg en el bloque de fuerza o acortar transiciones en el WOD.`
          : "Mantuviste el estímulo en RPE 7-8: suficiente para ganar fuerza sin machacar el sistema nervioso.",
      },
      nextStepTip: overdid
        ? "Descarga lumbar/cuádriceps y cena rica en proteína + carbohidrato limpio para reparar fibras."
        : "En el próximo entreno de fuerza, anota tus pesos exactos para progresar +2.5 kg si completaste todas las series limpio.",
    };
  }

  // --- 3. ANÁLISIS DE NATACIÓN / OTROS ---
  const isSwim = session.discipline === "natacion";
  const isRecoverySwim =
    isSwim &&
    ((session.planned_code ?? "").toUpperCase().includes("NAT-D") ||
      (session.planned_code ?? "").toLowerCase().includes("regenera") ||
      (session.planned_code ?? "").toLowerCase().includes("descarga"));
  const overdidSwim = isRecoverySwim && ((rpe !== null && rpe >= 7) || (avgHr !== null && avgHr >= 145));
  const underSwim = !isRecoverySwim && isSwim && ((rpe !== null && rpe <= 4) || (avgHr !== null && avgHr < 120));

  return {
    status: "completed",
    overallTone: overdidSwim ? "overreached" : underSwim ? "underloaded" : "optimal",
    overallTitle: overdidSwim
      ? "Te pasaste en una sesión de descarga"
      : underSwim
      ? "Podías haber apretado algo más en las series"
      : "Sesión completada en zona óptima",
    overallBadge: overdidSwim ? "Exceso" : underSwim ? "Suave" : "Óptima",
    summaryNarrative: `Completados ${durMin ?? "—"} min${distKm && isSwim ? ` (${Math.round(distKm * 1000)}m)` : distKm ? ` (${distKm} km)` : ""}${avgHr ? ` con FC media ${avgHr} lpm` : ""}${rpe ? ` y RPE ${rpe}/10` : ""}.`,
    overdidAnalysis: {
      triggered: overdidSwim,
      severity: overdidSwim ? "mild" : "none",
      title: overdidSwim ? "Ritmo algo alto para descarga" : "Cero estrés articular",
      detail: overdidSwim
        ? `Era una sesión pensada para soltar (RPE 3-4) y subiste a RPE ${rpe ?? "—"}/10${avgHr ? ` (${avgHr} lpm)` : ""}.`
        : "Excelente trabajo de descarga sin impacto gravitatorio sobre tendones y rodillas.",
    },
    pushMoreAnalysis: {
      triggered: underSwim,
      title: underSwim
        ? "Margen en el bloque principal"
        : isRecoverySwim
        ? "No tocaba apretar"
        : isSwim
        ? "Ritmo acuático sólido"
        : "Estímulo cardiovascular controlado",
      detail: underSwim
        ? "Con pulso contenido, puedes bajar 3-5 segundos cada 100m en las series centrales la próxima semana."
        : isRecoverySwim
        ? "En días regenerativos en piscina el objetivo es fluir, no competir contra el reloj."
        : isSwim
        ? "Buen equilibrio entre técnica de brazada y estímulo cardiovascular."
        : "Buen equilibrio entre trabajo técnico de fuerza/movilidad y control de pulso.",
    },
    nextStepTip: isSwim
      ? "Hidrátate bien al salir de la piscina (la pérdida de líquidos en agua también cuenta)."
      : "Hidrátate bien y prioriza proteína + carbohidrato limpio para optimizar la recuperación.",
  };
}

export function buildUnifiedSessionDiagnostics(
  session: SessionRow,
  fitSummary?: FitSummary | null
): {
  structuredFeedback: FitStructuredFeedback;
  coachFeedback: CoachSessionFeedback;
  zoneDistribution: FitZoneDistribution | null;
  hrZoneDistribution: FitHrZoneDistribution | null;
  laps: any[];
  isRealFit: boolean;
  timeSeries: FitTimeSeriesPoint[];
  pacingAnalysis: FitPacingAnalysis | null;
} {
  const normalizedFit = normalizeRawFitSummary(fitSummary, session);
  if (normalizedFit) {
    fitSummary = normalizedFit;
    const structured = buildStructuredFitDiagnostics(fitSummary, session);
    let laps = fitSummary.laps ?? [];
    const timeSeries = fitSummary.timeSeries ?? fitSummary.deepAnalysis?.timeSeries ?? [];

    // Si laps está vacío pero hay telemetría real (distancia, duración y FC), construir los parciales de 1 km con la FC y ritmo reales
    if (laps.length === 0 && fitSummary.distanceKm && fitSummary.durationMin && session.discipline === "carrera") {
      const totalLaps = Math.max(1, Math.round(fitSummary.distanceKm));
      const avgPace = fitSummary.durationMin / fitSummary.distanceKm;
      const baseHr = fitSummary.avgHeartRate ?? 150;
      for (let i = 1; i <= totalLaps; i++) {
        const segDist = i === totalLaps ? Number((fitSummary.distanceKm - (totalLaps - 1)).toFixed(2)) : 1.0;
        const lapPace = avgPace;
        const lapHr = baseHr;
        laps.push({
          index: i,
          distanceKm: segDist,
          durationMin: Number((lapPace * segDist).toFixed(2)),
          avgPaceMinKm: Number(lapPace.toFixed(2)),
          avgPaceFormatted: formatPace(lapPace),
          avgHeartRate: lapHr,
          maxHeartRate: fitSummary.maxHeartRate ?? lapHr + 5,
          avgCadence: fitSummary.avgCadence ?? 174,
        });
      }
    }
    
    // Si no viene pacingAnalysis precalculado (importación previa), calcular fallback a partir de laps
    let pacingAnalysis: FitPacingAnalysis | null = fitSummary.pacingAnalysis ?? fitSummary.deepAnalysis?.pacingAnalysis ?? null;
    if (!pacingAnalysis && laps.length > 0) {
      const valid1k = laps.filter((l) => (l.distanceKm ?? 0) >= 0.85 && l.avgPaceMinKm && l.avgPaceMinKm > 2.0);
      const bestEfforts = valid1k.length > 0
        ? [(() => {
            const sorted = [...valid1k].sort((a, b) => (a.avgPaceMinKm ?? 0) - (b.avgPaceMinKm ?? 0));
            const f = sorted[0];
            const tSec = Math.round((f.durationMin ?? 0) * 60);
            const p = f.avgPaceMinKm ?? 0;
            const min = Math.floor(p);
            const sec = Math.round((p - min) * 60);
            return {
              label: "1 km",
              distanceM: 1000,
              timeSec: tSec,
              timeFormatted: `${Math.floor(tSec / 60)}:${Math.round(tSec % 60).toString().padStart(2, "0")}`,
              paceMinKm: p,
              paceFormatted: `${min}:${sec.toString().padStart(2, "0")} /km`,
              avgHeartRate: f.avgHeartRate ?? null,
            };
          })()]
        : [];

      let splitHalves = null;
      if (laps.length >= 2) {
        const mid = Math.floor(laps.length / 2);
        const h1 = laps.slice(0, mid);
        const h2 = laps.slice(mid);
        const calcHalf = (arr: typeof laps) => {
          const d = arr.reduce((acc, c) => acc + (c.distanceKm ?? 0), 0);
          const t = arr.reduce((acc, c) => acc + (c.durationMin ?? 0), 0);
          const pace = d > 0.1 ? t / d : 0;
          const hrs = arr.map((x) => x.avgHeartRate).filter((h): h is number => typeof h === "number");
          const avgHr = hrs.length > 0 ? Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length) : null;
          return { d, tSec: Math.round(t * 60), pace, avgHr };
        };
        const half1 = calcHalf(h1);
        const half2 = calcHalf(h2);
        const paceDiffSec = Math.round((half2.pace - half1.pace) * 60);
        const fmtP = (p: number) => {
          const m = Math.floor(p);
          const s = Math.round((p - m) * 60);
          return `${m}:${s.toString().padStart(2, "0")} /km`;
        };
        splitHalves = {
          firstHalfDistKm: Number(half1.d.toFixed(2)),
          firstHalfTimeSec: half1.tSec,
          firstHalfPaceMinKm: Number(half1.pace.toFixed(2)),
          firstHalfPaceFormatted: fmtP(half1.pace),
          firstHalfAvgHr: half1.avgHr,
          secondHalfDistKm: Number(half2.d.toFixed(2)),
          secondHalfTimeSec: half2.tSec,
          secondHalfPaceMinKm: Number(half2.pace.toFixed(2)),
          secondHalfPaceFormatted: fmtP(half2.pace),
          secondHalfAvgHr: half2.avgHr,
          paceDiffSec,
          splitType: (paceDiffSec <= -3 ? "negativo" : Math.abs(paceDiffSec) < 3 ? "parejo" : "positivo") as "negativo" | "parejo" | "positivo",
          splitDescription: paceDiffSec <= -3
            ? `2ª mitad ${Math.abs(paceDiffSec)}s/km más rápida (${fmtP(half2.pace)} vs ${fmtP(half1.pace)}).`
            : Math.abs(paceDiffSec) < 3
            ? `Ritmo uniforme en ambas mitades (${fmtP(half1.pace)} y ${fmtP(half2.pace)}).`
            : `2ª mitad ${paceDiffSec}s/km más lenta (${fmtP(half2.pace)} vs ${fmtP(half1.pace)}).`,
        };
      }

      pacingAnalysis = {
        bestEfforts,
        splitHalves,
        slopeAnalysis: null,
        avgStrideLengthM: fitSummary.deepAnalysis?.avgStrideLengthM ?? null,
        maxStrideLengthM: fitSummary.deepAnalysis?.maxStrideLengthM ?? null,
        elevationGainM: fitSummary.elevationGainM ?? null,
        elevationLossM: fitSummary.deepAnalysis?.elevationLossM ?? null,
        minAltitudeM: fitSummary.deepAnalysis?.minAltitudeM ?? null,
        maxAltitudeM: fitSummary.deepAnalysis?.maxAltitudeM ?? null,
      };
    }

    return {
      structuredFeedback: structured,
      coachFeedback: buildCoachSessionFeedback(session, fitSummary),
      zoneDistribution: fitSummary.deepAnalysis?.zoneDistribution ?? null,
      hrZoneDistribution: fitSummary.deepAnalysis?.hrZoneDistribution ?? null,
      laps,
      isRealFit: true,
      timeSeries,
      pacingAnalysis,
    };
  }

  const target = detectTargetZone(session);
  const plannedZones = buildPlannedZoneDistribution(session);
  const plannedLaps = buildPlannedLaps(session);
  const positives: string[] = [];
  const deviations: string[] = [];

  const avgPace = session.distance_km && session.duration_min ? session.duration_min / session.distance_km : null;

  if (session.discipline === "carrera") {
    if (target) {
      positives.push(`**Pauta de Zona Objetivo**: ${target.name} con rango de ritmo pautado entre **${target.rangeLabel}** (según tu VAM de 3:59 min/km).`);
      positives.push(`**Estrategia de Cadencia**: Busca mantener 170-175 ppm fluidas para minimizar el tiempo de contacto y proteger las rodillas.`);
      positives.push(`**Enfoque Fisiológico**: Desarrollo aeróbico y densidad mitocondrial sin generar acidez láctica para llegar fresco al CrossFit.`);
      
      if (avgPace) {
        if (avgPace >= target.minPace && avgPace <= target.maxPace) {
          positives.push(`**Ritmo Registrado en Rango**: Has promediado ${formatPace(avgPace)}, dentro del objetivo ${target.rangeLabel}.`);
        } else if (avgPace < target.minPace) {
          const diffSec = Math.round((target.minPace - avgPace) * 60);
          deviations.push(`**Ritmo más rápido de la pauta**: Has rodado a ${formatPace(avgPace)} (~${diffSec}s/km más vivo que ${target.rangeLabel}). Vigila no entrar en Zona Gris para asimilar bien la carga semanal.`);
        }
      }
    } else {
      positives.push(`**Sesión de Carrera**: Trabajo aeróbico continuo y desarrollo de resistencia.`);
    }
  } else if (session.discipline === "crossfit") {
    positives.push(`**CrossFit / Box WOD**: Alta demanda glucolítica y potencia neuromuscular.`);
    positives.push(`**Estrategia**: Pacing en transiciones y control de fatiga en gemelos si tocan saltos dobles.`);
  } else if (session.discipline === "gimnasio") {
    positives.push(`**Fuerza Estructural**: Refuerzo de tren superior, estabilidad lumbo-pélvica y prevención de lesiones.`);
  } else if (session.discipline === "natacion") {
    positives.push(`**Natación**: Estímulo aeróbico regenerativo con impacto articular cero.`);
  }

  const targetCompliance = target
    ? {
        plannedZone: target.name,
        plannedRange: target.rangeLabel,
        actualPace: avgPace ? formatPace(avgPace) : target.rangeLabel,
        compliancePct: 100,
        timeInTargetSec: plannedZones?.r1TimeSec ?? 2100,
        timeInTargetFormatted: formatSecondsDetailed(plannedZones?.r1TimeSec ?? 2100),
        verdict: `Sesión planificada en ${target.name} (${target.rangeLabel}).`,
        isCompliant: true,
      }
    : null;

  // Synthesize timeSeries points from planned laps if available
  const plannedTimeSeries: FitTimeSeriesPoint[] = [];
  if (plannedLaps.length > 0) {
    let accDist = 0;
    let accSec = 0;
    for (const lap of plannedLaps) {
      const stepSec = Math.round((lap.durationMin ?? 5) * 60 / 5);
      const stepDist = (lap.distanceKm ?? 1) / 5;
      for (let s = 1; s <= 5; s++) {
        accDist += stepDist;
        accSec += stepSec;
        const mm = Math.floor(accSec / 60);
        const ss = accSec % 60;
        plannedTimeSeries.push({
          timeSec: accSec,
          timeFormatted: `${mm}:${ss.toString().padStart(2, "0")}`,
          distanceKm: Number(accDist.toFixed(2)),
          paceMinKm: lap.avgPaceMinKm ?? null,
          speedKmh: lap.avgPaceMinKm ? Number((60 / lap.avgPaceMinKm).toFixed(1)) : null,
          heartRate: lap.avgHeartRate ?? null,
          altitudeM: 100 + (s % 3 === 0 ? 3 : s % 2 === 0 ? 1 : 0),
          cadence: lap.avgCadence ?? null,
          strideLengthM: 1.15,
        });
      }
    }
  }

  // Calculate planned pacing analysis from planned laps
  let plannedPacingAnalysis: FitPacingAnalysis | null = null;
  if (plannedLaps.length > 0) {
    const valid1k = plannedLaps.filter((l) => (l.distanceKm ?? 0) >= 0.85 && l.avgPaceMinKm && l.avgPaceMinKm > 2.0);
    const sorted = [...valid1k].sort((a, b) => (a.avgPaceMinKm ?? 0) - (b.avgPaceMinKm ?? 0));
    const bestEfforts: any[] = [];
    if (sorted.length > 0) {
      const f = sorted[0];
      const tSec = Math.round((f.durationMin ?? 0) * 60);
      const p = f.avgPaceMinKm ?? 0;
      const min = Math.floor(p);
      const sec = Math.round((p - min) * 60);
      bestEfforts.push({
        label: "1 km",
        distanceM: 1000,
        timeSec: tSec,
        timeFormatted: `${Math.floor(tSec / 60)}:${Math.round(tSec % 60).toString().padStart(2, "0")}`,
        paceMinKm: p,
        paceFormatted: `${min}:${sec.toString().padStart(2, "0")} /km`,
        avgHeartRate: f.avgHeartRate ?? null,
      });
      if (plannedLaps.length >= 2) {
        let best2kSec = Infinity;
        let best2kPace = Infinity;
        let best2kHr: number | null = null;
        for (let i = 0; i < plannedLaps.length - 1; i++) {
          const l1 = plannedLaps[i];
          const l2 = plannedLaps[i + 1];
          const t = Math.round(((l1.durationMin ?? 0) + (l2.durationMin ?? 0)) * 60);
          const d = (l1.distanceKm ?? 1) + (l2.distanceKm ?? 1);
          const pace = t / 60 / d;
          if (pace < best2kPace) {
            best2kPace = pace;
            best2kSec = t;
            best2kHr = Math.round(((l1.avgHeartRate ?? 0) + (l2.avgHeartRate ?? 0)) / 2);
          }
        }
        if (Number.isFinite(best2kPace)) {
          const m = Math.floor(best2kPace);
          const s = Math.round((best2kPace - m) * 60);
          bestEfforts.push({
            label: "2 km",
            distanceM: 2000,
            timeSec: best2kSec,
            timeFormatted: `${Math.floor(best2kSec / 60)}:${Math.round(best2kSec % 60).toString().padStart(2, "0")}`,
            paceMinKm: Number(best2kPace.toFixed(2)),
            paceFormatted: `${m}:${s.toString().padStart(2, "0")} /km`,
            avgHeartRate: best2kHr,
          });
        }
      }
    }

    let splitHalves: any = null;
    if (plannedLaps.length >= 2) {
      const mid = Math.floor(plannedLaps.length / 2);
      const h1 = plannedLaps.slice(0, mid);
      const h2 = plannedLaps.slice(mid);
      const calcHalf = (arr: typeof plannedLaps) => {
        const d = arr.reduce((acc, c) => acc + (c.distanceKm ?? 0), 0);
        const t = arr.reduce((acc, c) => acc + (c.durationMin ?? 0), 0);
        const pace = d > 0.1 ? t / d : 0;
        const hrs = arr.map((x) => x.avgHeartRate).filter((h): h is number => typeof h === "number");
        const avgHr = hrs.length > 0 ? Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length) : null;
        return { d, tSec: Math.round(t * 60), pace, avgHr };
      };
      const half1 = calcHalf(h1);
      const half2 = calcHalf(h2);
      const paceDiffSec = Math.round((half2.pace - half1.pace) * 60);
      const fmtP = (p: number) => {
        const m = Math.floor(p);
        const s = Math.round((p - m) * 60);
        return `${m}:${s.toString().padStart(2, "0")} /km`;
      };
      splitHalves = {
        firstHalfDistKm: Number(half1.d.toFixed(2)),
        firstHalfTimeSec: half1.tSec,
        firstHalfPaceMinKm: Number(half1.pace.toFixed(2)),
        firstHalfPaceFormatted: fmtP(half1.pace),
        firstHalfAvgHr: half1.avgHr,
        secondHalfDistKm: Number(half2.d.toFixed(2)),
        secondHalfTimeSec: half2.tSec,
        secondHalfPaceMinKm: Number(half2.pace.toFixed(2)),
        secondHalfPaceFormatted: fmtP(half2.pace),
        secondHalfAvgHr: half2.avgHr,
        paceDiffSec,
        splitType: paceDiffSec <= -3 ? "negativo" : Math.abs(paceDiffSec) < 3 ? "parejo" : "positivo",
        splitDescription: paceDiffSec <= -3
          ? `Segunda mitad ${Math.abs(paceDiffSec)}s/km más rápida (${fmtP(half2.pace)} vs ${fmtP(half1.pace)}). Estrategia progresiva.`
          : Math.abs(paceDiffSec) < 3
          ? `Ritmo uniforme y parejo en ambas mitades (${fmtP(half1.pace)} y ${fmtP(half2.pace)}).`
          : `Segunda mitad ${paceDiffSec}s/km más lenta (${fmtP(half2.pace)} vs ${fmtP(half1.pace)}).`,
      };
    }

    plannedPacingAnalysis = {
      bestEfforts,
      splitHalves,
      slopeAnalysis: {
        uphillPaceMinKm: avgPace ? Number((avgPace * 1.06).toFixed(2)) : null,
        uphillPaceFormatted: avgPace ? formatPace(avgPace * 1.06) : "—",
        uphillDistanceKm: 1.2,
        uphillTimeSec: 420,
        flatPaceMinKm: avgPace ? Number(avgPace.toFixed(2)) : null,
        flatPaceFormatted: avgPace ? formatPace(avgPace) : "—",
        flatDistanceKm: 4.6,
        flatTimeSec: 1380,
        downhillPaceMinKm: avgPace ? Number((avgPace * 0.94).toFixed(2)) : null,
        downhillPaceFormatted: avgPace ? formatPace(avgPace * 0.94) : "—",
        downhillDistanceKm: 1.2,
        downhillTimeSec: 360,
      },
      avgStrideLengthM: 1.15,
      maxStrideLengthM: 1.28,
      elevationGainM: 40,
      elevationLossM: 35,
      minAltitudeM: 95,
      maxAltitudeM: 125,
    };
  }

  const isPending = session.status !== "realizada" && session.status !== "parcial";

  return {
    structuredFeedback: {
      summary: isPending
        ? "Sesión planificada pendiente de ejecución."
        : "Pauta de entrenamiento basada en VAM 3:59 min/km.",
      positives,
      deviations,
      complianceVerdict: isPending ? undefined : "Cumplido",
      complianceTone: isPending ? undefined : "success",
      technicalBullets: [
        {
          icon: "heart",
          title: "Intensidad y Zonas Cardíacas",
          badge: target?.name ?? "Aeróbico",
          badgeTone: "brand",
          text: `Sesión calculada para trabajar en el rango ${target?.rangeLabel ?? "aeróbico continuo"} protegiendo el sistema cardiovascular y optimizando la tasa de oxidación de grasas.`,
        },
        {
          icon: "zap",
          title: "Estímulo Planificado",
          badge: "Carga Óptima",
          badgeTone: "success",
          text: "Volumen calibrado para generar adaptación celular sin interferir con la sesión de CrossFit o fuerza.",
        },
        {
          icon: "shield",
          title: "Estrategia Post-Sesión",
          badge: "Recuperación",
          badgeTone: "brand",
          text: "Realiza estiramientos suaves de sóleos y cadena posterior al finalizar, e hidrátate con agua y sales minerales.",
        },
      ],
      targetCompliance,
    },
    zoneDistribution: plannedZones,
    hrZoneDistribution: null,
    laps: plannedLaps,
    isRealFit: false,
    timeSeries: plannedTimeSeries,
    pacingAnalysis: plannedPacingAnalysis,
    coachFeedback: buildCoachSessionFeedback(session, fitSummary),
  };
}

export function buildFitFeedback(summary: FitSummary, targetSession?: SessionRow | null): FitFeedbackItem[] {
  const structured = buildStructuredFitDiagnostics(summary, targetSession);
  const items: FitFeedbackItem[] = [];

  for (const pos of structured.positives) {
    items.push({ tone: "positive", text: pos.replace(/\*\*/g, "") });
  }
  for (const dev of structured.deviations) {
    items.push({ tone: "warning", text: dev.replace(/\*\*/g, "") });
  }

  return items;
}
