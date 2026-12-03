"use client";

import React, { useState, useMemo } from "react";
import {
  Flame,
  Zap,
  Wind,
  Apple,
  Brain,
  ChevronDown,
  ChevronUp,
  Activity,
  Timer,
  Navigation,
  Gauge,
  Dumbbell,
  Clock,
  UtensilsCrossed,
  CheckCircle2,
  Award,
  Waves,
  HeartPulse,
  Target,
  ShieldCheck,
  AlertTriangle,
  Copy,
  Check,
} from "lucide-react";

interface WorkoutStructuredNotesProps {
  notes: string;
  discipline: string;
  themeColor?: string;
  distanceKm?: number | null;
  durationMin?: number | null;
  className?: string;
  compactHoy?: boolean;
  hideSummaryHeader?: boolean;
  hideExtras?: boolean;
}

interface NutritionTimelineItem {
  time?: string;
  label: string;
  text: string;
  isPreWorkout?: boolean;
  isIntra?: boolean;
  isPost?: boolean;
}

export interface CrossfitFocusData {
  muscles: string[];
  stimulus: string;
  pacingAdvice: string;
}

export interface WodStep {
  kind: "exercise" | "note";
  reps?: string;
  name: string;
  details?: string;
  physioNote?: string;
  pacingNote?: string;
}

/**
 * Resalta visualmente pesos en kg, metros, series, descansos y porcentajes en negrita con fondo sutil
 */
function renderFormattedText(text: string) {
  if (!text) return null;
  const parts = text.split(/(\b\d+(?:\.\d+)?\s*kg\b|\b\d+\s*[×x]\s*\d+(?:m)?\b|\b\d+(?:\.\d+)?m\b|\bdesc\.\s*\d+["']?(?:-\d+["']?)?|\b\d+%\b|\b\d+\s*rondas\b|\bRPE\s*\d+(?:-\d+)?\b)/gi);
  return (
    <span>
      {parts.map((part, i) => {
        if (/(\b\d+(?:\.\d+)?\s*kg\b|\b\d+\s*[×x]\s*\d+(?:m)?\b|\b\d+(?:\.\d+)?m\b|\bdesc\.\s*\d+["']?(?:-\d+["']?)?|\b\d+%\b|\b\d+\s*rondas\b|\bRPE\s*\d+(?:-\d+)?\b)/i.test(part)) {
          return (
            <strong key={i} className="font-bold text-zinc-950 bg-zinc-200/80 px-1 py-0.5 rounded text-[12px] sm:text-[13px]">
              {part}
            </strong>
          );
        }
        return part;
      })}
    </span>
  );
}

export interface CrossfitBlock {
  type: "schedule" | "warmup" | "strength" | "wod" | "cooldown" | "nutrition" | "general";
  title: string;
  badge?: string;
  items?: string[];
  steps?: WodStep[];
  scoreNote?: string;
}

function parseNumber(str: string | null | undefined): number | null {
  if (!str) return null;
  const clean = str.replace(",", ".");
  const n = parseFloat(clean);
  return isNaN(n) ? null : n;
}

function extractMetricsFromText(text: string | undefined): {
  dist: number | null;
  meters: number | null;
  time: number | null;
  pace: string | null;
} {
  let dist: number | null = null;
  let meters: number | null = null;
  let time: number | null = null;
  let pace: string | null = null;

  if (!text) return { dist, meters, time, pace };

  const paceExplicitMatch = text.match(/Ritmo:\s*([^\n]+)/i);
  if (paceExplicitMatch) {
    let rawPace = paceExplicitMatch[1].trim();
    // Si quedó algún paréntesis sin abrir al final o prefijo suelto, limpiarlo
    const opens = (rawPace.match(/\(/g) || []).length;
    const closes = (rawPace.match(/\)/g) || []).length;
    if (closes > opens) {
      rawPace = rawPace.replace(/\)+$/, "").trim();
    }
    pace = rawPace;
  } else {
    const pacePatternMatch = text.match(/(\d:\d{2}\s*[-–]\s*\d:\d{2}\s*(?:min\/km|\/km)?(?:\s*\([^)]*\))?)/i);
    if (pacePatternMatch) {
      pace = pacePatternMatch[1].trim();
    }
  }

  const distMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:km|kms)\b/i);
  if (distMatch) {
    dist = parseNumber(distMatch[1]);
  }

  const mMatch = text.match(/(\d+(?:\.\d{3})?)\s*(?:m|metros)\b/i);
  if (mMatch) {
    const cleanM = parseFloat(mMatch[1].replace(/\./g, ""));
    if (!isNaN(cleanM)) {
      meters = cleanM;
      if (dist === null) dist = Number((cleanM / 1000).toFixed(2));
    }
  }

  const timeRangeMatch = text.match(/(\d+)\s*[-–]\s*(\d+)\s*(?:min|minutos)/i);
  if (timeRangeMatch) {
    const min1 = parseNumber(timeRangeMatch[1]);
    const min2 = parseNumber(timeRangeMatch[2]);
    if (min1 && min2) time = Math.round((min1 + min2) / 2);
  } else {
    const timeMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:min|minutos)\b/i);
    if (timeMatch) {
      time = Math.round(parseNumber(timeMatch[1]) || 0);
    }
  }

  return { dist, meters, time, pace };
}

function splitBullets(rawText: string): string[] {
  return rawText
    .split("\n")
    .map((l) => l.trim().replace(/^[•*\-\s]+/, "").trim())
    .filter(Boolean);
}

function stripLeadingEmojiAndBullets(s: string): string {
  return s
    .replace(/^[•*\-\s\d.)]+/, "")
    .trim();
}

// ==========================================
// PARSER ESPECÍFICO PARA CROSSFIT Y FUERZA
// ==========================================
function parseCrossfitNotes(notes: string): {
  header: string;
  schedule: string | null;
  blocks: CrossfitBlock[];
  focusToday: CrossfitFocusData | null;
  nutritionTimeline: NutritionTimelineItem[];
  mentalPacing: string | null;
  extraTrailing: string[];
} {
  const blocks: CrossfitBlock[] = [];
  const nutritionTimeline: NutritionTimelineItem[] = [];
  const extraTrailing: string[] = [];
  let schedule: string | null = null;
  let mentalPacing: string | null = null;
  let focusToday: CrossfitFocusData | null = null;
  let header = "";

  let text = stripEmojis(notes);
  const lines = text.split("\n");
  if (lines.length > 0 && (lines[0].startsWith("CROSSFIT") || lines[0].startsWith("GIMNASIO") || lines[0].endsWith(":"))) {
    let rawHeader = lines[0].replace(/:$/, "").trim();
    const hourMatch = rawHeader.match(/\b(\d{1,2}:\d{2}h?)\b/i);
    if (hourMatch && !schedule) schedule = hourMatch[1];
    header = rawHeader
      .replace(/\s*·\s*\d{1,2}:\d{2}h?\b/i, "")
      .replace(/\s*\([^)]*(?:min|rpe)[^)]*\)\s*$/i, "")
      .trim();
    text = lines.slice(1).join("\n").trim();
  }

  // Dividir únicamente por párrafos / encabezados reales de bloque (nunca por cada sub-viñeta "- ")
  const rawSections = text
    .replace(/^\s*Desglose de la Sesi[oó]n\s*:?\s*$/gim, "")
    .split(
      /\n\s*\n|(?=\n(?:[-•*]\s*)?(?:Qu[eé]\s*se\s*trabaja\s*hoy|Horario\s*de\s*Sesi[oó]n|Calentamiento|Bloque\s*[12]|Fuerza|Strength|WOD|Metcon|Flujo\s*Regenerativo|Vuelta\s*a\s*la\s*Calma|Estrategia\s*Nutrici[oó]n(?:al)?|Nutrici[oó]n|Hidrataci[oó]n|Enfoque\s*Psicol[oó]gico)\b)/gi
    )
    .map((s) => s.trim())
    .filter(Boolean);

  for (const sec of rawSections) {
    const cleanSec = sec.replace(/^-\s*/, "").trim();
    const normalizedSec = stripLeadingEmojiAndBullets(cleanSec);

    // 1. Horario de sesión
    if (/^Horario de Sesión:/i.test(normalizedSec) || /^Horario de Sesión:/i.test(cleanSec)) {
      schedule = cleanSec.replace(/^.*Horario de Sesión:\s*/i, "").trim();
      continue;
    }

    // 2. QUÉ SE TRABAJA HOY / Músculos / Estímulo / Pacing & Fisioterapia (nunca crear nodo A/B/C)
    if (
      /^(?:qu[eé]\s*se\s*trabaja\s*hoy|grupos?\s*musculares?|m[uú]sculos|est[ií]mulo(?:\s*fisiol[oó]gico)?|pacing\s*(?:&|y)\s*fisioterapia)/i.test(
        normalizedSec
      )
    ) {
      const secLines = cleanSec.split("\n");
      let muscles: string[] = focusToday?.muscles ?? [];
      let stimulus: string = focusToday?.stimulus ?? "";
      let pacingAdvice: string = focusToday?.pacingAdvice ?? "";

      for (const l of secLines) {
        const cleanL = l.replace(/^[•*\-\s]+/, "").trim();
        if (/^(?:grupos?\s*musculares?|m[uú]sculos?):/i.test(cleanL)) {
          const rawMuscles = cleanL.replace(/^(?:grupos?\s*musculares?|m[uú]sculos?):\s*/i, "").trim();
          muscles = rawMuscles.split(/[,·+]/).map((m) => m.trim()).filter(Boolean);
        } else if (/^est[ií]mulo(?:\s*fisiol[oó]gico)?(?:\s*y\s*sistema)?:/i.test(cleanL)) {
          stimulus = cleanL.replace(/^est[ií]mulo(?:\s*fisiol[oó]gico)?(?:\s*y\s*sistema)?:\s*/i, "").trim();
        } else if (
          /^(?:pacing\s*(?:&|y)\s*fisioterapia|estrategia(?:\s*de)?\s*(?:pacing|dosificaci[oó]n|ritmo)|consejo(?:\s*pr[aá]ctico)?(?:\s*de\s*ritmo)?):/i.test(
            cleanL
          )
        ) {
          pacingAdvice = cleanL
            .replace(
              /^(?:pacing\s*(?:&|y)\s*fisioterapia|estrategia(?:\s*de)?\s*(?:pacing|dosificaci[oó]n|ritmo)|consejo(?:\s*pr[aá]ctico)?(?:\s*de\s*ritmo)?):\s*/i,
              ""
            )
            .trim();
        }
      }

      if (muscles.length > 0 || stimulus || pacingAdvice) {
        const fullLower = notes.toLowerCase();
        const fallbackMuscles: string[] = [];
        if (/deadlift|peso\s*muerto|clean|cargada|snatch|arrancada/i.test(fullLower)) {
          fallbackMuscles.push("Cadena Posterior", "Glúteos e Isquios");
        }
        if (/pecho|pectoral|banca|bench|flexi[oó]n|push-?up|fondo|dip/i.test(fullLower)) fallbackMuscles.push("Pectoral y Tríceps");
        if (/espalda|remo|row|dominada|pull-?up|dorsal/i.test(fullLower)) fallbackMuscles.push("Espalda y Bíceps");
        if (/hombro|press|overhead|elevaci/i.test(fullLower)) fallbackMuscles.push("Hombros");
        if (/core|abdom|plancha|hollow|t2b|toes\s*to\s*bar|ghd/i.test(fullLower)) fallbackMuscles.push("Core / Abdomen");
        if (/sentadilla|squat|zancada|lunge|cu[aá]driceps/i.test(fullLower)) fallbackMuscles.push("Cuádriceps");
        if (fallbackMuscles.length === 0) {
          fallbackMuscles.push(/recuperaci[oó]n|movilidad|descarga/i.test(fullLower) ? "Movilidad y Descarga" : "Tren Superior y Core");
        }
        focusToday = {
          muscles: muscles.length > 0 ? muscles : fallbackMuscles,
          stimulus: stimulus || "Fuerza y acondicionamiento controlado",
          pacingAdvice: pacingAdvice || "Mantén técnica limpia y dosifica antes del fallo muscular.",
        };
      }
      continue;
    }

    // 3. Calentamiento y movilidad
    if (/^calentamiento|^activaci[oó]n|^movilidad/i.test(normalizedSec)) {
      const secLines = cleanSec.split("\n");
      const firstLine = secLines[0];
      const timeMatch = firstLine.match(/\(([^)]+)\)/);
      const subItems = secLines
        .slice(1)
        .map((l) => l.trim().replace(/^[•*\-\s]+/, ""))
        .filter(Boolean);

      const inlineDesc = firstLine.replace(/^(?:[•*\-\s]*)(?:calentamiento(?:\s*(?:y|&)\s*movilidad(?:\s+articular)?(?:\s+dinámica)?)?)(?:\s*\([^)]*\))?:?\s*/i, "").trim();
      const items = subItems.length > 0 ? subItems : [inlineDesc || firstLine];

      blocks.push({
        type: "warmup",
        title: "Calentamiento & Movilidad",
        badge: timeMatch ? timeMatch[1] : "10 min",
        items,
      });
      continue;
    }

    // 4. Bloque 1 — Fuerza / STRENGTH / SKILL / Halterofilia / Powerlifting
    if (/^(?:bloque\s*1|strength|fuerza|skill|halterofilia|powerlifting)/i.test(normalizedSec)) {
      const secLines = cleanSec.split("\n");
      const firstLine = secLines[0];
      const parenMatch = firstLine.match(/\(([^)]+)\)/);
      const subItems = secLines
        .slice(1)
        .map((l) => l.trim().replace(/^[•*\-\s]+/, ""))
        .filter(Boolean);

      const inlineAfterColon = firstLine.includes(":")
        ? firstLine.slice(firstLine.indexOf(":") + 1).trim()
        : "";

      let items: string[] = [];
      if (subItems.length > 0) {
        items = subItems;
      } else if (inlineAfterColon) {
        const splitInline = inlineAfterColon
          .split(/(?<=[.;])\s+(?=[A-Z0-9•*\d])/)
          .map((s) => s.trim().replace(/^[•*\-\s]+/, ""))
          .filter(Boolean);
        items = splitInline.length > 0 ? splitInline : [inlineAfterColon];
      } else {
        items = [firstLine];
      }

      // Título limpio sin redundancias ni repetición del ejercicio
      const titleBeforeColon = firstLine.includes(":")
        ? firstLine.slice(0, firstLine.indexOf(":")).trim()
        : firstLine;
      let cleanTitle = titleBeforeColon
        .replace(/^[•*\-\s]+/, "")
        .replace(/\([^)]*\)/g, "")
        .replace(/:$/, "")
        .trim();

      if (!cleanTitle || /^fuerza$/i.test(cleanTitle) || /^bloque\s*1$/i.test(cleanTitle)) {
        cleanTitle = "Bloque 1 — Fuerza / Halterofilia";
      } else if (!cleanTitle.toLowerCase().startsWith("bloque")) {
        cleanTitle = `Bloque 1 — ${cleanTitle}`;
      }

      let strengthCoachNote = "";
      const filteredItems: string[] = [];
      for (const it of items) {
        if (/^formato:\s*/i.test(it) && parenMatch) {
          continue;
        }
        if (/^carga:\s*/i.test(it)) {
          strengthCoachNote = it.replace(/^carga:\s*/i, "").trim();
          continue;
        }
        filteredItems.push(it);
      }

      blocks.push({
        type: "strength",
        title: cleanTitle,
        badge: parenMatch ? parenMatch[1] : "Fuerza Principal",
        items: filteredItems.length > 0 ? filteredItems : items,
        scoreNote: strengthCoachNote || undefined,
      });
      continue;
    }

    // 5. Bloque 2 — WOD / FREEDOM / METCON / AMRAP / FOR TIME / EMOM / CHIPPER / RONDAS
    if (/^(?:bloque\s*2|freedom|wod|amrap|for\s*time|emom|metcon|chipper|rondas)/i.test(normalizedSec)) {
      const linesInWod = cleanSec.split("\n");
      const titleLine = linesInWod[0];
      let scoreNote = "";

      const parenInfo = titleLine.match(/\(([^)]+)\)/g)?.map((p) => p.replace(/[()]/g, "")) ?? [];
      const formatMatch = titleLine.match(/(\d+\s*Rounds?\s*For\s*Time|\d+\s*Rondas[^(:·]*|3-3-3-4:00\s*AMRAP|\d+:\d{2}\s*AMRAP|\d+\s*min\s*AMRAP|AMRAP\s*\d+(?::\d{2})?|EMOM\s*\d+|For\s*Time|Por\s*Tiempo|Chipper[^(:]*)/i);
      const formatBadge = formatMatch
        ? formatMatch[1].trim()
        : parenInfo.find((p) => !/^RX$/i.test(p)) || "WOD Clave";

      const titleBeforeColon = titleLine.includes(":")
        ? titleLine.slice(0, titleLine.indexOf(":")).trim()
        : titleLine;
      let cleanWodTitle = titleBeforeColon
        .replace(/^[•*\-\s]+/, "")
        .replace(/-\s*(?:Por Tiempo|\d+\s*Rondas|\d+:\d{2}).*$/i, "")
        .replace(/\([^)]*\)/g, "")
        .replace(/:$/, "")
        .trim();

      if (!cleanWodTitle || /^wod$/i.test(cleanWodTitle) || /^bloque\s*2$/i.test(cleanWodTitle)) {
        cleanWodTitle = "Bloque 2 — WOD / Metcon";
      } else if (!cleanWodTitle.toLowerCase().startsWith("bloque")) {
        cleanWodTitle = `Bloque 2 — ${cleanWodTitle}`;
      }

      const steps: WodStep[] = [];
      let rawWodContentLines = linesInWod.slice(1);
      if (rawWodContentLines.length === 0 && titleLine.includes(":")) {
        const inlineWod = titleLine.slice(titleLine.indexOf(":") + 1).trim();
        rawWodContentLines = inlineWod
          .split(/(?<=[.;])\s+(?=[A-Z0-9•*\d])/)
          .map((s) => s.trim().replace(/^[•*\-\s]+/, ""))
          .filter(Boolean);
      }

      for (const line of rawWodContentLines) {
        const tr = line.trim();
        if (!tr) continue;

        const cleanLine = tr.replace(/^[•*\-\s]+/, "").trim();
        if (!cleanLine) continue;

        if (/^(?:formato:|puntuación:|score\s+is)/i.test(cleanLine)) {
          if (/^(?:puntuación:|score\s+is)/i.test(cleanLine)) scoreNote = cleanLine;
          continue;
        }

        if (/^(?:adaptaci[oó]n|fisioterapeuta|aviso|atenci[oó]n|nota\s+fisio)/i.test(cleanLine)) {
          steps.push({
            kind: "note",
            name: cleanLine,
            physioNote: cleanLine.replace(/^\s*/, ""),
          });
          continue;
        }

        // Detectar si hay flecha con advertencia o nota técnica (→ o ->)
        let lineExercisePart = cleanLine;
        let physioNote: string | undefined = undefined;
        let pacingNote: string | undefined = undefined;

        if (cleanLine.includes("→") || cleanLine.includes("->")) {
          const arrowSplit = cleanLine.split(/→|->/);
          lineExercisePart = arrowSplit[0].trim();
          const arrowContent = arrowSplit.slice(1).join("→").trim();
          if (/fisioterapia|adaptaci[oó]n|lesi[oó]n|tend[oó]n|sobrecarga|articular|aquiles|s[oó]leo|lumbar/i.test(arrowContent)) {
            physioNote = arrowContent;
          } else {
            pacingNote = arrowContent;
          }
        }

        const distOrRepMatch = lineExercisePart.match(
          /^(\d+(?:\/\d+)?(?:\.\d{3})?\s*(?:m|km|Calorías|Calorias|Cal|Kcal|Reps|Step-ups|Saltos|Burpees)?)\s+(.*)/i
        );
        const isInstructionLine = /^(?:Descanso|En el tiempo|Nota|Escala|Ritmo|Time Cap)/i.test(lineExercisePart);

        if (distOrRepMatch && !isInstructionLine) {
          let reps = distOrRepMatch[1].trim();
          let rest = distOrRepMatch[2].trim();

          // Normalizar si reps incluía nombre de ejercicio
          if (/^(\d+)\s+(Step-ups|Saltos|Burpees)$/i.test(reps)) {
            const m = reps.match(/^(\d+)\s+(.*)$/);
            if (m) {
              reps = `${m[1]} Reps`;
              rest = `${m[2]} ${rest}`;
            }
          }

          if (/^\d+(?:\/\d+)?$/.test(reps)) {
            reps = `${reps} Reps`;
          } else if (/^(\d+(?:\.\d{3})?)(m|km)$/i.test(reps)) {
            reps = reps.replace(/(m|km)$/i, " $1");
          }

          const parenMatch = rest.match(/\(([^)]+)\)/);
          const bracketMatch = rest.match(/\[([^\]]+)\]/);
          const name = rest
            .replace(/\([^)]+\)/g, "")
            .replace(/\[[^\]]+\]/g, "")
            .replace(/[\s.,]+$/, "")
            .trim();
          const detailsParts = [
            parenMatch ? parenMatch[1].trim() : "",
            bracketMatch ? bracketMatch[1].trim() : "",
          ].filter(Boolean);

          steps.push({
            kind: "exercise",
            reps,
            name: name || rest,
            details: detailsParts.length > 0 ? detailsParts.join(" · ") : undefined,
            physioNote,
            pacingNote,
          });
        } else {
          steps.push({
            kind: "note",
            name: lineExercisePart,
            physioNote,
            pacingNote,
          });
        }
      }

      blocks.push({
        type: "wod",
        title: cleanWodTitle,
        badge: formatBadge,
        steps,
        scoreNote: scoreNote || undefined,
      });
      continue;
    }

    // 6. Vuelta a la Calma / Enfriamiento / Cooldown / Estiramientos
    if (/^(?:vuelta\s*a\s*la\s*calma|cooldown|enfriamiento|estiramientos?|descarga)/i.test(normalizedSec)) {
      const secLines = cleanSec.split("\n");
      const firstLine = secLines[0];
      const timeMatch = firstLine.match(/\(([^)]+)\)/);
      const subItems = secLines
        .slice(1)
        .map((l) => l.trim().replace(/^[•*\-\s]+/, ""))
        .filter(Boolean);

      const inlineDesc = firstLine.replace(/^(?:[•*\-\s]*)(?:vuelta\s*a\s*la\s*calma|cooldown|enfriamiento|estiramientos?|descarga)(?:\s*\([^)]*\))?:?\s*/i, "").trim();
      const items = subItems.length > 0 ? subItems : [inlineDesc || firstLine];

      blocks.push({
        type: "cooldown",
        title: "Vuelta a la Calma & Descarga",
        badge: timeMatch ? timeMatch[1] : "8 min",
        items,
      });
      continue;
    }

    // 7. Enfoque Psicológico & Pacing
    if (/^enfoque\s*psicol[oó]gico|^pacing|^tip\s*mental/i.test(normalizedSec)) {
      mentalPacing = cleanSec.replace(/^(?:[•*\-\s]*)(?:enfoque\s*psicol[oó]gico(?:\s*&\s*(?:pacing|tip\s*mental))?|pacing|tip\s*mental):\s*/i, "").trim();
      continue;
    }

    // 8. Estrategia Nutricional / Hidratación / Comida (nunca crear nodo A/B/C)
    if (/^(?:estrategia\s+)?nutrici[oó]n(?:al)?|^hidrataci[oó]n|^comida\s+completa/i.test(normalizedSec)) {
      const nutLines = cleanSec.split("\n");
      const firstLine = nutLines[0];
      const subLines = nutLines.slice(1).map((l) => l.trim().replace(/^[•*\-\s]+/, "")).filter(Boolean);

      if (subLines.length === 0) {
        const inlineText = firstLine.replace(/^(?:[•*\-\s]*)(?:estrategia\s+)?nutrici[oó]n(?:\s*\([^)]*\))?:\s*/i, "").trim();
        if (inlineText) {
          nutritionTimeline.push({ label: "Pauta Nutricional", text: inlineText, isPost: true });
        }
      } else {
        for (const tr of subLines) {
          const timeMatch = tr.match(/^(\d{1,2}:\d{2}h?\s*[-–]\s*\d{1,2}:\d{2}h?)\s*\(([^)]+)\):\s*(.*)/i);
          if (timeMatch) {
            const label = timeMatch[2].trim();
            nutritionTimeline.push({
              time: timeMatch[1].trim(),
              label,
              text: timeMatch[3].trim(),
              isPreWorkout: /merienda|pre-workout|pre\s*entreno/i.test(label),
              isIntra: /intra/i.test(label),
              isPost: /cena|post/i.test(label),
            });
          } else {
            const colonIdx = tr.indexOf(":");
            if (colonIdx > -1) {
              nutritionTimeline.push({
                label: tr.slice(0, colonIdx).trim(),
                text: tr.slice(colonIdx + 1).trim(),
              });
            } else {
              nutritionTimeline.push({ label: "Pauta", text: tr });
            }
          }
        }
      }
      continue;
    }

    // 9. Metadatos residuales
    if (cleanSec.includes("Importado desde") || cleanSec.includes("DATOS REALES") || cleanSec.includes("[Suunto Cloud]")) {
      extraTrailing.push(cleanSec);
      continue;
    }

    // 10. Bloque general (solo si es fase real de entreno y nunca si ya tenemos 4 fases o es metadata)
    if (/^(?:desglose\s*de\s*la\s*sesi[oó]n|estrategia|comida|merienda|botell[ií]n|cero\s*frutos)/i.test(normalizedSec)) {
      continue;
    }
    const subLines = splitBullets(cleanSec);
    if (subLines.length === 0) continue;
    if (subLines.length === 1 && header && subLines[0].toLowerCase() === header.toLowerCase()) continue;

    let dynamicTitle = subLines[0].replace(/^[•*\-\s]+/, "").trim();
    const secLower = cleanSec.toLowerCase();
    if (/^fuerza/i.test(dynamicTitle)) dynamicTitle = "Bloque 1 — Fuerza";
    else if (/^wod|metcon|chipper/i.test(dynamicTitle)) dynamicTitle = "Bloque 2 — WOD / Metcon";
    else if (/^calentamiento|movilidad/i.test(dynamicTitle)) dynamicTitle = "Calentamiento";
    else if (/^vuelta\s*a\s*la\s*calma|descarga/i.test(dynamicTitle)) dynamicTitle = "Vuelta a la Calma";
    else if (dynamicTitle.length > 40) {
      if (/calentamiento|movilidad|activaci/i.test(secLower)) dynamicTitle = "Calentamiento";
      else if (/vuelta\s*a\s*la\s*calma|estiramiento|descarga/i.test(secLower)) dynamicTitle = "Vuelta a la Calma";
      else if (/pecho|banca|flexi|remo|dominada|serie|rep|kg|bloque\s*principal/i.test(secLower)) dynamicTitle = "Bloque Principal";
      else dynamicTitle = `${dynamicTitle.slice(0, 36).trim()}…`;
    }

    const itemsToAdd = subLines.length > 1 ? subLines.slice(1) : subLines;
    const existingBlock = blocks.find((b) => b.type === "general" && b.title === dynamicTitle);
    if (existingBlock && existingBlock.items) {
      existingBlock.items.push(...itemsToAdd);
    } else {
      blocks.push({
        type: "general",
        title: dynamicTitle || "Bloque Principal",
        items: itemsToAdd,
      });
    }
  }

  // Si no se encontró focusToday explícito, sintetizarlo inteligentemente a partir de los bloques
  if (!focusToday && blocks.length > 0) {
    const fullContent = notes.toLowerCase();
    const inferredMuscles: string[] = [];

    if (/pecho|pectoral|banca|bench|flexi[oó]n|push-?up|fondo|dip/i.test(fullContent)) {
      inferredMuscles.push("Pectoral y Tríceps");
    }
    if (/espalda|remo|row|dominada|pull-?up|dorsal/i.test(fullContent)) {
      inferredMuscles.push("Espalda y Bíceps");
    }
    if (/deadlift|peso\s*muerto|clean|cargada|snatch|arrancada/i.test(fullContent)) {
      inferredMuscles.push("Cadena Posterior / Lumbar");
    }
    if (/clean|jerk|press|overhead|push\s*press|hombro/i.test(fullContent)) {
      inferredMuscles.push("Hombros");
    }
    if (/step-up|caj[oó]n|squat|sentadilla|lunge|zancada/i.test(fullContent)) {
      inferredMuscles.push("Glúteos y Cuádriceps");
    }
    if (/toes\s*to\s*bar|t2b|ghd|core|abdomina|plancha|hollow/i.test(fullContent)) {
      inferredMuscles.push("Core / Abdomen");
    }
    if (inferredMuscles.length === 0) {
      inferredMuscles.push(/recuperaci[oó]n|movilidad|descarga/i.test(fullContent) ? "Movilidad y Descarga" : "Tren Superior y Core");
    }

    const isChipperOrLong = /chipper|for\s*time|amrap\s*2\d/i.test(fullContent);

    focusToday = {
      muscles: inferredMuscles,
      stimulus: isChipperOrLong
        ? "Fuerza-Potencia + Resistencia Muscular Local bajo fatiga (Vía Glucolítica)"
        : "Fuerza y Acondicionamiento Físico Funcional de Alta Intensidad",
      pacingAdvice: isChipperOrLong
        ? "Dosifica el ritmo desde el minuto 1. Fracciona las series largas antes del fallo técnico para proteger la zona lumbar y el tendón de Aquiles."
        : "Mantén una cadencia de respiración constante y transiciones cortas entre ejercicios, priorizando siempre la técnica.",
    };
  }

  return { header, schedule, blocks, focusToday, nutritionTimeline, mentalPacing, extraTrailing };
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================
export function WorkoutStructuredNotes({
  notes,
  discipline,
  themeColor = "var(--color-brand)",
  distanceKm,
  durationMin,
  className = "",
  compactHoy = false,
  hideSummaryHeader = false,
  hideExtras = false,
}: WorkoutStructuredNotesProps) {
  const [showNutrition, setShowNutrition] = useState(!compactHoy);
  const [showMental, setShowMental] = useState(!compactHoy);
  const [showExtraAccordion, setShowExtraAccordion] = useState(false);
  const [copied, setCopied] = useState(false);

  const isCrossfit = discipline === "crossfit" || /crossfit|wod|tabata|amrap|ghd|toes to bar|rope climb/i.test(notes);

  // 1. RENDERIZADO ESPECIAL PARA CROSSFIT / BOX WODS
  const cfData = useMemo(() => {
    if (!isCrossfit) return null;
    return parseCrossfitNotes(notes);
  }, [notes, isCrossfit]);

  // 2. PARSER UNIVERSAL PARA RUNNING, NATACIÓN, DESCANSO
  const parsed = useMemo(() => parseWorkoutNotes(notes, discipline), [notes, discipline]);
  const metrics = useMemo(
    () => calculateSessionMetrics(parsed, notes, discipline, distanceKm, durationMin),
    [parsed, notes, discipline, distanceKm, durationMin]
  );
  const isSwim = discipline === "natacion";
  const isRest = discipline === "descanso";

  const handleCopy = async () => {
    let plainText = "";
    if (isCrossfit && cfData) {
      plainText = `${cfData.header || "CrossFit Box & WOD Freedom"}\n`;
      if (cfData.schedule) plainText += `Horario: ${cfData.schedule}\n`;
      plainText += "\n";

      if (cfData.focusToday) {
        plainText += `Músculos: ${cfData.focusToday.muscles.join(", ")}\n`;
        plainText += `Estímulo: ${cfData.focusToday.stimulus}\n\n`;
      }
      for (const b of cfData.blocks) {
        plainText += `[${b.title}${b.badge ? ` (${b.badge})` : ""}]\n`;
        if (b.items && b.items.length > 0) {
          plainText += b.items.map((it) => `• ${it}`).join("\n") + "\n\n";
        } else if (b.steps && b.steps.length > 0) {
          plainText += b.steps.map((st) => st.kind === "exercise" ? `• ${st.reps || ""} ${st.name}${st.details ? ` (${st.details})` : ""}${st.physioNote ? ` → ${st.physioNote}` : ""}` : `→ ${st.name}`).join("\n") + "\n\n";
        }
      }
    } else {
      plainText = `${parsed.header || (isSwim ? "NATACIÓN COMPENSATORIA" : "Entrenamiento")}${metrics.totalBadge ? ` · Total: ${metrics.totalBadge}` : ""}\n\n`;
      if (parsed.warmupLines.length > 0) {
        plainText += `1. CALENTAMIENTO${metrics.warmup.badgeLabel ? ` (${metrics.warmup.badgeLabel})` : ""}:\n`;
        plainText += parsed.warmupLines.map((l) => `• ${l}`).join("\n") + "\n\n";
      }
      if (parsed.mainLines.length > 0) {
        plainText += `2. BLOQUE PRINCIPAL${metrics.main.badgeLabel ? ` (${metrics.main.badgeLabel})` : ""}:\n`;
        plainText += parsed.mainLines.map((l) => `• ${l}`).join("\n") + "\n\n";
      }
      if (parsed.cooldownLines.length > 0) {
        plainText += `3. VUELTA A LA CALMA${metrics.cooldown.badgeLabel ? ` (${metrics.cooldown.badgeLabel})` : ""}:\n`;
        plainText += parsed.cooldownLines.map((l) => `• ${l}`).join("\n") + "\n\n";
      }
    }

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(plainText.trim());
      } else {
        const el = document.createElement("textarea");
        el.value = plainText.trim();
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.warn("Copy error:", e);
    }
  };

  const copyButton = (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 bg-zinc-100/80 dark:bg-zinc-800/80 hover:bg-zinc-200/70 px-2.5 py-1 rounded-lg transition shrink-0 cursor-pointer"
      title="Copiar entrenamiento completo"
    >
      {copied ? (
        <>
          <Check size={13} className="text-emerald-600" />
          <span className="text-emerald-700 dark:text-emerald-300 font-medium">Copiado ✓</span>
        </>
      ) : (
        <>
          <Copy size={13} />
          <span>Copiar</span>
        </>
      )}
    </button>
  );

  if (isCrossfit && cfData && (cfData.blocks.length > 0 || cfData.schedule)) {
    const phaseLabel = (b: (typeof cfData.blocks)[number]) => {
      if (b.type === "warmup") return "Calentamiento";
      if (b.type === "strength") return "Fuerza";
      if (b.type === "wod") return "Metcon";
      if (b.type === "cooldown") return "Vuelta a la Calma";
      return b.title || "Bloque";
    };

    const scoreTypePill = (b: (typeof cfData.blocks)[number]) => {
      const txt = `${b.badge || ""} ${b.scoreNote || ""} ${b.title || ""}`.toLowerCase();
      if (b.type === "warmup") return b.badge || "6-8 min";
      if (b.type === "cooldown") return b.badge || "8 min";
      if (/amrap|rondas|rounds/i.test(txt)) return "Rondas";
      if (/for\s*time|tiempo/i.test(txt)) return "Tiempo";
      if (b.type === "strength" || /kg|peso|weight|rm\b|rpe/i.test(txt)) return "Peso";
      return b.badge || "Completar";
    };

    const sequenceSummary = cfData.blocks.map(phaseLabel).join(" → ");
    const coachNoteText =
      cfData.focusToday?.pacingAdvice ||
      cfData.focusToday?.stimulus ||
      cfData.blocks.find((b) => b.scoreNote)?.scoreNote ||
      null;

    return (
      <div className={`w-full flex flex-col gap-4 text-sm ${className}`}>
        {/* Cabecera limpia estilo WodLab / Aim7 */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400">
              ENTRENAMIENTO
            </div>
            <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 uppercase mt-0.5 leading-snug">
              {cfData.header || "CrossFit Box WOD"}
            </h3>
            {sequenceSummary && (
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mt-0.5">
                {sequenceSummary}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {cfData.schedule && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-mono text-xs font-medium">
                <Clock size={12} className="text-zinc-500 dark:text-zinc-400" />
                <span>{cfData.schedule}</span>
              </div>
            )}
            {!hideSummaryHeader && copyButton}
          </div>
        </div>

        {/* Qué Se Trabaja Hoy: píldoras limpias de grupos musculares */}
        {!compactHoy && cfData.focusToday && cfData.focusToday.muscles.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {cfData.focusToday.muscles.map((muscle, mIdx) => (
              <span
                key={mIdx}
                className="px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium"
              >
                {muscle}
              </span>
            ))}
          </div>
        )}

        {/* Línea de tiempo vertical encadenada (A, B, C...) */}
        <div className="pt-2">
          {cfData.blocks.map((b, idx) => {
            const letter = String.fromCharCode(65 + idx);
            const isLast = idx === cfData.blocks.length - 1;
            const exerciseSteps = b.steps?.filter((s) => s.kind === "exercise") ?? [];
            const noteSteps = b.steps?.filter((s) => s.kind === "note") ?? [];
            const formatHeadline =
              b.type === "strength" || b.type === "wod"
                ? b.badge || (b.items?.[0] && b.items[0].length < 44 ? b.items[0] : null)
                : null;

            return (
              <div key={idx} className="flex gap-3.5">
                {/* Nodo circular + línea conectora */}
                <div className="flex flex-col items-center shrink-0">
                  <div className="w-7 h-7 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-100 font-bold text-xs flex items-center justify-center z-10">
                    {letter}
                  </div>
                  {!isLast && (
                    <div className="w-[1.5px] flex-1 bg-zinc-200 dark:bg-zinc-700 my-1" />
                  )}
                </div>

                {/* Contenido del bloque */}
                <div className={`flex-1 min-w-0 ${isLast ? "pb-1" : "pb-5"}`}>
                  <div className="flex items-center justify-between gap-2 flex-wrap min-h-[28px]">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      {phaseLabel(b)}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px] font-semibold">
                      {scoreTypePill(b)}
                    </span>
                  </div>

                  {formatHeadline && (
                    <div className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-50 mt-1">
                      {formatHeadline}
                    </div>
                  )}

                  {b.type === "wod" && exerciseSteps.length > 0 ? (
                    <div className="mt-2 space-y-1.5">
                      {exerciseSteps.map((ex, exIdx) => (
                        <div key={exIdx} className="text-sm text-zinc-800 dark:text-zinc-200 leading-snug">
                          {ex.reps && (
                            <span className="font-bold text-zinc-900 dark:text-zinc-50 mr-1.5 tabular-nums">
                              {ex.reps}
                            </span>
                          )}
                          <span>{renderFormattedText(ex.name)}</span>
                          {ex.details && (
                            <span className="text-xs text-zinc-500 dark:text-zinc-400 ml-1.5">
                              · {renderFormattedText(ex.details)}
                            </span>
                          )}
                          {ex.physioNote && (
                            <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 pl-2 border-l-2 border-zinc-300">
                              {ex.physioNote}
                            </div>
                          )}
                        </div>
                      ))}
                      {noteSteps.map((ns, nIdx) => (
                        <div key={nIdx} className="text-xs text-zinc-600 dark:text-zinc-400 pt-1">
                          {renderFormattedText(ns.name)}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-2 space-y-1.5">
                      {b.items
                        ?.filter((it, itIdx) => !(formatHeadline === it && itIdx === 0))
                        .map((it, itIdx) => (
                          <div key={itIdx} className="text-sm text-zinc-800 dark:text-zinc-200 leading-snug">
                            {renderFormattedText(it)}
                          </div>
                        ))}
                    </div>
                  )}

                  {/* NOTA DEL COACH integrada dentro del bloque correspondiente */}
                  {((b.type === "strength" && b.scoreNote) ||
                    (b.type === "wod" && (b.scoreNote || coachNoteText))) && (
                    <div className="mt-3 bg-zinc-100/80 dark:bg-zinc-800/80 rounded-xl p-3.5 space-y-1">
                      <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                        NOTA DEL COACH
                      </div>
                      <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                        {b.type === "wod"
                          ? [b.scoreNote, coachNoteText].filter(Boolean).join(" · ")
                          : b.scoreNote}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Caja inferior NOTA DEL COACH solo si no hubo bloque WOD donde integrarla */}
        {coachNoteText && !cfData.blocks.some((b) => b.type === "wod") && (
          <div className="bg-zinc-100/80 dark:bg-zinc-800/80 rounded-xl p-3.5 space-y-1">
            <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              NOTA DEL COACH
            </div>
            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              {coachNoteText}
            </p>
          </div>
        )}

        {/* Acordeón único cerrado por defecto en /hoy para Notas de Fisio y Nutrición */}
        {compactHoy && (cfData.focusToday || cfData.mentalPacing || cfData.nutritionTimeline.length > 0) ? (
          <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3">
            <button
              type="button"
              onClick={() => setShowExtraAccordion(!showExtraAccordion)}
              className="w-full flex items-center justify-between min-h-[44px] px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-zinc-900 dark:text-zinc-50 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck size={14} className="text-red-600 shrink-0" />
                <span>Pauta Fisio &amp; Nutrición</span>
              </span>
              {showExtraAccordion ? <ChevronUp size={15} className="text-zinc-500 dark:text-zinc-400" /> : <ChevronDown size={15} className="text-zinc-500 dark:text-zinc-400" />}
            </button>
            {showExtraAccordion && (
              <div className="pt-3 space-y-3 text-xs text-zinc-700 dark:text-zinc-300">
                {cfData.focusToday && (
                  <div className="space-y-1.5">
                    {cfData.focusToday.muscles.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {cfData.focusToday.muscles.map((muscle, mIdx) => (
                          <span key={mIdx} className="px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-medium">
                            {muscle}
                          </span>
                        ))}
                      </div>
                    )}
                    {cfData.focusToday.pacingAdvice && (
                      <p className="leading-relaxed text-zinc-700">
                        <strong className="text-zinc-900 dark:text-zinc-50">Fisio & Pacing:</strong> {cfData.focusToday.pacingAdvice}
                      </p>
                    )}
                  </div>
                )}
                {cfData.nutritionTimeline.length > 0 && (
                  <div className="space-y-1.5 border-t border-zinc-100 dark:border-zinc-800 pt-2.5">
                    <div className="font-bold text-zinc-900 dark:text-zinc-50">Nutrición & Hidratación</div>
                    {cfData.nutritionTimeline.map((item, idx) => (
                      <div key={idx} className="leading-relaxed">
                        {item.time && <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-50 mr-1.5">{item.time}</span>}
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200">{item.label}: </span>
                        <span>{item.text}</span>
                      </div>
                    ))}
                  </div>
                )}
                {cfData.mentalPacing && (
                  <p className="leading-relaxed border-t border-zinc-100 dark:border-zinc-800 pt-2.5">
                    <strong className="text-zinc-900 dark:text-zinc-50">Pacing & Mental:</strong> {cfData.mentalPacing}
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Enfoque Psicológico & Pacing */}
            {cfData.mentalPacing && (
              <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3.5 flex items-start gap-2.5">
                <Brain size={15} className="text-zinc-500 dark:text-zinc-400 shrink-0 mt-0.5" />
                <p className="text-xs leading-relaxed text-zinc-600">
                  <strong className="text-zinc-900 dark:text-zinc-50">Pacing & Mental:</strong> {cfData.mentalPacing}
                </p>
              </div>
            )}

            {/* Nutrición / Hidratación */}
            {cfData.nutritionTimeline.length > 0 && (
              <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3.5">
                <button
                  type="button"
                  onClick={() => setShowNutrition(!showNutrition)}
                  className="w-full flex items-center justify-between text-xs text-zinc-900 dark:text-zinc-50 font-bold hover:text-zinc-700 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <UtensilsCrossed size={14} className="text-zinc-600 dark:text-zinc-400" />
                    <span>Nutrición & Hidratación</span>
                  </div>
                  {showNutrition ? <ChevronUp size={14} className="text-zinc-500 dark:text-zinc-400" /> : <ChevronDown size={14} className="text-zinc-500 dark:text-zinc-400" />}
                </button>

                {showNutrition && (
                  <div className="pt-2.5 space-y-1.5">
                    {cfData.nutritionTimeline.map((item, idx) => (
                      <div key={idx} className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {item.time && (
                          <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-50 mr-1.5">{item.time}</span>
                        )}
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200">{item.label}: </span>
                        <span>{item.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // 2. RENDERIZADO VISUAL ESTILO GARMIN / TRAININGPEAKS PARA RUNNING, NATACIÓN Y DESCANSO
  const stripRedundantPhasePrefix = (line: string) =>
    line
      .replace(/^(?:||)?\s*(?:calentamiento|parte\s*principal(?:\s*\([^)]*\))?|bloque\s*principal|vuelta\s*a\s*la\s*calma)(?:\s*\([^)]*\))?\s*[:\-–]\s*/i, "")
      .trim();

  const extractWeight = (badge?: string | null, fallback = 0) => {
    if (!badge) return fallback;
    const kmMatch = badge.match(/([\d.]+)\s*km/i);
    if (kmMatch) return parseFloat(kmMatch[1]) || fallback;
    const mMatch = badge.match(/([\d.]+)\s*m\b/i);
    if (mMatch) return parseFloat(mMatch[1]) || fallback;
    const minMatch = badge.match(/([\d.]+)\s*min/i);
    if (minMatch) return parseFloat(minMatch[1]) || fallback;
    return fallback;
  };

  const hasWarmup = parsed.warmupLines.length > 0;
  const hasMain = parsed.mainLines.length > 0;
  const hasCooldown = parsed.cooldownLines.length > 0;
  const wVal = hasWarmup ? extractWeight(metrics.warmup.badgeLabel, 15) : 0;
  const mVal = hasMain ? extractWeight(metrics.main.badgeLabel, 75) : 0;
  const cVal = hasCooldown ? extractWeight(metrics.cooldown.badgeLabel, 10) : 0;
  const totalWeight = wVal + mVal + cVal;
  const wPct = totalWeight > 0 ? Math.round((wVal / totalWeight) * 100) : 0;
  const cPct = totalWeight > 0 ? Math.round((cVal / totalWeight) * 100) : 0;
  const mPct = totalWeight > 0 ? Math.max(0, 100 - wPct - cPct) : 0;

  return (
    <div className={`w-full flex flex-col gap-3.5 overflow-hidden text-sm ${className}`}>
      {/* Cabecera (oculta en modal para no duplicar KPIs) */}
      {!hideSummaryHeader && (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 font-mono font-bold text-[11px] uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            {isSwim ? (
              <Waves size={14} style={{ color: themeColor }} />
            ) : isRest ? (
              <HeartPulse size={14} style={{ color: themeColor }} />
            ) : (
              <Activity size={14} style={{ color: themeColor }} />
            )}
            <span>{parsed.header || "Estructura del Entrenamiento"}</span>
          </div>
          <div className="flex items-center gap-2">
            {metrics.totalBadge && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-50">
                <span className="text-zinc-500 font-sans font-medium text-[11px]">Total:</span>
                <span>{metrics.totalBadge}</span>
              </div>
            )}
            {copyButton}
          </div>
        </div>
      )}

      {/* Barra gráfica de distribución proporcional (Garmin / TrainingPeaks) */}
      {!isRest && totalWeight > 0 && (hasWarmup || hasCooldown) && (
        <div className="space-y-1.5">
          <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-zinc-100 dark:bg-zinc-800">
            {wPct > 0 && (
              <div
                className="h-full bg-sky-500 transition-all"
                style={{ width: `${wPct}%` }}
                title={`Calentamiento ${wPct}%`}
              />
            )}
            {mPct > 0 && (
              <div
                className="h-full bg-red-600 transition-all"
                style={{ width: `${mPct}%` }}
                title={`Parte Principal ${mPct}%`}
              />
            )}
            {cPct > 0 && (
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${cPct}%` }}
                title={`Vuelta a la Calma ${cPct}%`}
              />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
            {wPct > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-500" />
                <span>{wPct}% Calentamiento</span>
              </span>
            )}
            {mPct > 0 && (
              <span className="inline-flex items-center gap-1.5 text-zinc-900 dark:text-zinc-50 font-semibold">
                <span className="w-2 h-2 rounded-full bg-red-600" />
                <span>{mPct}% Parte Principal</span>
              </span>
            )}
            {cPct > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>{cPct}% Vuelta a la Calma</span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Tarjetas limpias por bloque con borde izquierdo de color */}
      <div className="space-y-3">
        {/* 1. CALENTAMIENTO */}
        {parsed.warmupLines.length > 0 && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 border-l-4 border-l-sky-500 bg-white dark:bg-zinc-900 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                Calentamiento
              </span>
              {metrics.warmup.badgeLabel && (
                <span className="font-mono text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                  {metrics.warmup.badgeLabel}
                </span>
              )}
            </div>

            {metrics.warmup.pace && (
              <div className="inline-flex items-center gap-1.5 bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 border border-sky-200/70 dark:border-sky-800/70 font-mono text-xs font-semibold px-2.5 py-1 rounded-lg max-w-full">
                <Gauge size={13} className="shrink-0 text-sky-600" />
                <span className="leading-snug">{metrics.warmup.pace}</span>
              </div>
            )}

            <div className="space-y-1 text-zinc-700 dark:text-zinc-300 text-xs sm:text-sm leading-relaxed">
              {parsed.warmupLines
                .map(stripRedundantPhasePrefix)
                .filter(Boolean)
                .slice(0, 2)
                .map((l, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-2 shrink-0" />
                    <span>{renderFormattedText(l)}</span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 2. PARTE PRINCIPAL / MOVILIDAD / BLOQUE CLAVE */}
        {parsed.mainLines.length > 0 && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 border-l-4 border-l-red-600 bg-white dark:bg-zinc-900 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-red-600">
                {isRest
                  ? "Movilidad & Recuperación Activa"
                  : isSwim
                  ? "Bloque Principal"
                  : "Parte Principal"}
              </span>
              {metrics.main.badgeLabel && (
                <span className="font-mono text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                  {metrics.main.badgeLabel}
                </span>
              )}
            </div>

            {metrics.main.pace && (
              <div className="inline-flex items-center gap-1.5 bg-red-50 dark:bg-red-950/70 text-red-900 dark:text-red-200 border border-red-200/70 font-mono text-xs font-semibold px-2.5 py-1 rounded-lg max-w-full">
                <Gauge size={13} className="shrink-0 text-red-600" />
                <span className="leading-snug">{metrics.main.pace}</span>
              </div>
            )}

            <div className="space-y-1 text-zinc-800 dark:text-zinc-200 text-xs sm:text-sm leading-relaxed">
              {parsed.mainLines
                .map(stripRedundantPhasePrefix)
                .filter(Boolean)
                .slice(0, 3)
                .map((l, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-600 mt-2 shrink-0" />
                    <span>{renderFormattedText(l)}</span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 3. VUELTA A LA CALMA */}
        {parsed.cooldownLines.length > 0 && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 border-l-4 border-l-emerald-500 bg-white dark:bg-zinc-900 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Vuelta a la Calma
              </span>
              {metrics.cooldown.badgeLabel && (
                <span className="font-mono text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                  {metrics.cooldown.badgeLabel}
                </span>
              )}
            </div>

            {metrics.cooldown.pace && (
              <div className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-900 border border-emerald-200/70 font-mono text-xs font-semibold px-2.5 py-1 rounded-lg max-w-full">
                <Gauge size={13} className="shrink-0 text-emerald-600" />
                <span className="leading-snug">{metrics.cooldown.pace}</span>
              </div>
            )}

            <div className="space-y-1 text-zinc-700 dark:text-zinc-300 text-xs sm:text-sm leading-relaxed">
              {parsed.cooldownLines
                .map(stripRedundantPhasePrefix)
                .filter(Boolean)
                .slice(0, 2)
                .map((l, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
                    <span>{renderFormattedText(l)}</span>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Acordeón único cerrado por defecto en /hoy para Notas de Fisio y Nutrición */}
      {!hideExtras && compactHoy && (parsed.strategy || parsed.hydration || parsed.nutrition || parsed.mentalTip) ? (
        <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3">
          <button
            type="button"
            onClick={() => setShowExtraAccordion(!showExtraAccordion)}
            className="w-full flex items-center justify-between min-h-[44px] px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-zinc-900 dark:text-zinc-50 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck size={14} className="text-red-600 shrink-0" />
              <span>Pauta Fisio &amp; Nutrición</span>
            </span>
            {showExtraAccordion ? <ChevronUp size={15} className="text-zinc-500 dark:text-zinc-400" /> : <ChevronDown size={15} className="text-zinc-500 dark:text-zinc-400" />}
          </button>
          {showExtraAccordion && (
            <div className="pt-3 space-y-2.5 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              {parsed.strategy && (
                <div>
                  <strong className="text-zinc-900 dark:text-zinc-50">Clave de Fisio / Técnica:</strong> {parsed.strategy}
                </div>
              )}
              {parsed.hydration && (
                <div>
                  <strong className="text-zinc-900 dark:text-zinc-50">Hidratación:</strong> {parsed.hydration}
                </div>
              )}
              {parsed.nutrition && (
                <div className="whitespace-pre-line border-t border-zinc-100 dark:border-zinc-800 pt-2">
                  <strong className="text-zinc-900 dark:text-zinc-50 block mb-1">Nutrición:</strong>
                  {parsed.nutrition}
                </div>
              )}
              {parsed.mentalTip && (
                <div className="whitespace-pre-line border-t border-zinc-100 dark:border-zinc-800 pt-2">
                  <strong className="text-zinc-900 dark:text-zinc-50 block mb-1">Enfoque Mental:</strong>
                  {parsed.mentalTip}
                </div>
              )}
            </div>
          )}
        </div>
      ) : !hideExtras ? (
        <>
          {/* Clave estratégica */}
          {parsed.strategy && (
            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3 text-zinc-700 text-xs leading-relaxed">
              <strong className="text-zinc-900 dark:text-zinc-50 font-semibold">Clave estratégica:</strong> {parsed.strategy}
            </div>
          )}

          {/* Hidratación */}
          {parsed.hydration && (
            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3 text-zinc-700 text-xs leading-relaxed">
              <strong className="text-zinc-900 dark:text-zinc-50 font-semibold">Hidratación:</strong> {parsed.hydration}
            </div>
          )}

          {/* Nutrición */}
          {parsed.nutrition && (
            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3">
              <button
                type="button"
                onClick={() => setShowNutrition(!showNutrition)}
                className="w-full flex items-center justify-between text-xs text-zinc-900 dark:text-zinc-50 hover:text-zinc-700 font-bold transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <Apple size={14} className="text-zinc-700 dark:text-zinc-300 shrink-0" />
                  <span>Nutrición & Estrategia Energética</span>
                </div>
                {showNutrition ? (
                  <ChevronUp size={14} className="text-zinc-500 dark:text-zinc-400" />
                ) : (
                  <ChevronDown size={14} className="text-zinc-500 dark:text-zinc-400" />
                )}
              </button>
              {showNutrition && (
                <div className="pt-2.5 text-zinc-600 dark:text-zinc-400 text-xs leading-relaxed whitespace-pre-line">
                  {parsed.nutrition}
                </div>
              )}
            </div>
          )}

          {/* Enfoque Mental */}
          {parsed.mentalTip && (
            <div className="bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5">
              <button
                type="button"
                onClick={() => setShowMental(!showMental)}
                className="w-full flex items-center justify-between text-xs text-zinc-900 dark:text-zinc-50 hover:text-zinc-700 font-bold transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <Brain size={14} className="text-zinc-700 dark:text-zinc-300 shrink-0" />
                  <span>Enfoque Psicológico & Tip Mental</span>
                </div>
                {showMental ? (
                  <ChevronUp size={14} className="text-zinc-500 dark:text-zinc-400" />
                ) : (
                  <ChevronDown size={14} className="text-zinc-500 dark:text-zinc-400" />
                )}
              </button>
              {showMental && (
                <div className="pt-2.5 mt-2.5 border-t border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 text-xs font-medium leading-relaxed whitespace-pre-line">
                  {parsed.mentalTip}
                </div>
              )}
            </div>
          )}
        </>
      ) : null}

      {/* Metadatos extra */}
      {parsed.extraTrailing.length > 0 && (
        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex flex-col gap-1 pt-2 border-t border-zinc-200 dark:border-zinc-800">
          {parsed.extraTrailing.map((t, idx) => (
            <div key={idx} className="leading-snug whitespace-pre-line">
              {t}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ==========================================
// SANITIZADOR DE EMOJIS UNICODE
// ==========================================
export function stripEmojis(text: string): string {
  return text
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]\uFE0F?\s*/gu, "")
    .replace(/[🟢🟡🟣🟠🔴⚡⚠✨🛡]\uFE0F?\s*/gu, "")
    .replace(/[^\S\r\n]{2,}/g, " ")
    .trim();
}

// ==========================================
// PARSER UNIVERSAL DE NOTAS (RUNNING / NATACIÓN / DESCANSO)
// ==========================================
function extractBlockMetaAndBody(
  line: string,
  labelRegex: RegExp
): { meta: string; body: string } {
  const noEmoji = stripEmojis(line.replace(/^[•*\-\s]+/u, "")).trim();
  const match = noEmoji.match(labelRegex);
  if (!match) {
    return { meta: "", body: noEmoji.replace(/^[:)\-–\s]+/, "").trim() };
  }

  let rest = noEmoji.slice(match[0].length).trim();
  let meta = "";

  if (rest.startsWith("(")) {
    let depth = 0;
    let endIdx = -1;
    for (let i = 0; i < rest.length; i++) {
      const ch = rest[i];
      if (ch === "(") depth++;
      else if (ch === ")") {
        depth--;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }
    if (endIdx !== -1) {
      meta = rest.slice(1, endIdx).trim();
      rest = rest.slice(endIdx + 1).trim();
    }
  }

  const body = rest.replace(/^[:)\-–\s]+/, "").trim();
  return { meta, body };
}

function parseWorkoutNotes(notes: string, discipline: string) {
  if (!notes || !notes.trim()) {
    return {
      isStructured: false,
      header: "",
      warmupMeta: "",
      mainMeta: "",
      cooldownMeta: "",
      warmupLines: [] as string[],
      mainLines: [] as string[],
      cooldownLines: [] as string[],
      strategy: "",
      hydration: "",
      nutrition: "",
      mentalTip: "",
      extraTrailing: [] as string[],
    };
  }

  let text = stripEmojis(notes);
  const extraTrailing: string[] = [];

  const suuntoMatch = text.match(/\|\s*\[Suunto Cloud\][^\n]*/);
  if (suuntoMatch) {
    extraTrailing.push(suuntoMatch[0].trim());
    text = text.replace(suuntoMatch[0], "").trim();
  }
  const adaptMatch = text.match(/---\s*\n\[Adaptación Automática[\s\S]*$/);
  if (adaptMatch) {
    extraTrailing.push(adaptMatch[0].trim());
    text = text.substring(0, adaptMatch.index).trim();
  }
  const fitImportMatch = text.match(/--\s*\nImportado desde \.fit[\s\S]*$/);
  if (fitImportMatch) {
    extraTrailing.push(fitImportMatch[0].trim());
    text = text.substring(0, fitImportMatch.index).trim();
  }
  const datosRealesMatch = text.match(/DATOS REALES REGISTRADOS[\s\S]*$/);
  if (datosRealesMatch) {
    extraTrailing.push(datosRealesMatch[0].trim());
    text = text.substring(0, datosRealesMatch.index).trim();
  }

  let mentalTip = "";
  const mentalMatch = text.match(/-\s*(?:[]\s*)?Enfoque Psicológico[^:\n]*:[^\n]*(?:\n(?:\s*[•*\-]| {2,})[^\n]*)*/i);
  if (mentalMatch) {
    mentalTip = mentalMatch[0].replace(/^-\s*(?:[]\s*)?Enfoque Psicológico[^:]*:\s*/i, "").trim();
    text = text.replace(mentalMatch[0], "").trim();
  }

  let nutrition = "";
  const nutMatch = text.match(/-\s*(?:[]\s*)?(?:Estrategia\s+)?Nutrición(?:\s*\([^)]*\))?:[^\n]*(?:\n(?:\s*[•*\-]| {2,})[^\n]*)*/i);
  if (nutMatch) {
    nutrition = nutMatch[0].replace(/^-\s*(?:[]\s*)?(?:Estrategia\s+)?Nutrición(?:\s*\([^)]*\))?:\s*/i, "").trim();
    text = text.replace(nutMatch[0], "").trim();
  }

  let hydration = "";
  const hydMatch = text.match(/-\s*(?:[]\s*)?(?:Nutrición\/)?Hidratación:[^\n]*(?:\n(?:\s*[•*\-]| {2,})[^\n]*)*/i);
  if (hydMatch) {
    hydration = hydMatch[0].replace(/^-\s*(?:[]\s*)?(?:Nutrición\/)?Hidratación:\s*/i, "").trim();
    text = text.replace(hydMatch[0], "").trim();
  }

  let strategy = "";
  const stratMatch = text.match(/-\s*Clave estratégica:[^\n]*/i);
  if (stratMatch) {
    strategy = stratMatch[0].replace(/^-\s*Clave estratégica:\s*/i, "").trim();
    text = text.replace(stratMatch[0], "").trim();
  }

  let header = "";
  const rawLines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  if (
    rawLines.length > 0 &&
    (rawLines[0].startsWith("RUNNING") ||
      rawLines[0].startsWith("NATACIÓN") ||
      rawLines[0].startsWith("DESCANSO") ||
      rawLines[0].startsWith("GIMNASIO") ||
      rawLines[0].endsWith(":"))
  ) {
    header = rawLines[0].replace(/:$/, "").trim();
    text = rawLines.slice(1).join("\n").trim();
  }

  const warmupLines: string[] = [];
  const mainLines: string[] = [];
  const cooldownLines: string[] = [];
  const warmupMetas: string[] = [];
  const mainMetas: string[] = [];
  const cooldownMetas: string[] = [];

  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  let currentSection: "warmup" | "main" | "cooldown" | null = null;

  for (const rawLine of lines) {
    const clean = stripEmojis(rawLine.replace(/^[-•*]\s*/, ""));
    const noEmoji = clean;

    if (/^calentamiento/i.test(noEmoji) && !/vuelta a la calma/i.test(noEmoji)) {
      currentSection = "warmup";
      const { meta, body } = extractBlockMetaAndBody(clean, /^calentamiento[^(:]*/i);
      if (meta) warmupMetas.push(meta);
      if (body) warmupLines.push(body);
    } else if (/^vuelta a la calma/i.test(noEmoji)) {
      currentSection = "cooldown";
      const { meta, body } = extractBlockMetaAndBody(clean, /^vuelta a la calma[^(:]*/i);
      if (meta) cooldownMetas.push(meta);
      if (body) cooldownLines.push(body);
    } else if (
      /^(?:bloque principal|parte principal|cuerpo|bloque de volumen|bloque tempo|bloque de cuestas|rodaje continuo|base aer[oó]bica)/i.test(
        noEmoji
      )
    ) {
      currentSection = "main";
      const { meta, body } = extractBlockMetaAndBody(
        clean,
        /^(?:bloque principal|parte principal|cuerpo|bloque de volumen|bloque tempo|bloque de cuestas|rodaje continuo|base aer[oó]bica)[^(:]*/i
      );
      if (meta) mainMetas.push(meta);
      if (body) mainLines.push(body);
    } else {
      const cleanContent = noEmoji.replace(/^[:)\-–\s]+/, "").trim();
      if (cleanContent) {
        if (currentSection === "warmup") {
          warmupLines.push(cleanContent);
        } else if (currentSection === "cooldown") {
          cooldownLines.push(cleanContent);
        } else {
          mainLines.push(cleanContent);
        }
      }
    }
  }

  if (discipline === "carrera") {
    if (warmupLines.length === 0) {
      warmupLines.push("Trote suave progresivo en zona R0 (5:45 - 5:30/km) + movilidad articular dinámica.");
    }
    if (mainLines.length === 0) {
      mainLines.push(text || "Rodaje a ritmo objetivo planificado con cadencia ágil y pulso controlado.");
    }
    if (cooldownLines.length === 0) {
      cooldownLines.push("Trote regenerativo muy suave o caminata + estiramientos completos de tren inferior.");
    }
  }

  return {
    header,
    warmupMeta: warmupMetas.join(" "),
    mainMeta: mainMetas.join(" "),
    cooldownMeta: cooldownMetas.join(" "),
    warmupLines,
    mainLines,
    cooldownLines,
    strategy,
    hydration,
    nutrition,
    mentalTip,
    extraTrailing,
    isStructured: warmupLines.length > 0 || mainLines.length > 0 || cooldownLines.length > 0,
  };
}

function calculateSessionMetrics(
  parsed: ReturnType<typeof parseWorkoutNotes>,
  notes: string,
  discipline: string,
  distanceKm?: number | null,
  durationMin?: number | null
) {
  const warmupText = parsed.warmupMeta || parsed.warmupLines.join(" ");
  const mainText = parsed.mainMeta || parsed.mainLines.join(" ");
  const cooldownText = parsed.cooldownMeta || parsed.cooldownLines.join(" ");

  const wRaw = extractMetricsFromText(warmupText);
  const mRaw = extractMetricsFromText(mainText);
  const cRaw = extractMetricsFromText(cooldownText);

  if (discipline === "carrera") {
    let mDist = mRaw.dist;
    if (mDist === null) {
      mDist = distanceKm && distanceKm >= 4 ? distanceKm : 8.0;
    }

    const wDist = wRaw.dist ?? (mDist >= 15 ? 2.0 : mDist >= 10 ? 1.5 : 1.0);
    const wTime = wRaw.time ?? Math.round(wDist * 5.75);
    const cDist = cRaw.dist ?? (mDist >= 15 ? 1.5 : 1.0);
    const cTime = cRaw.time ?? Math.round(cDist * 6.0);

    const wPace = wRaw.pace || "5:45 - 5:30 min/km (Zona R0 suave)";
    const cPace = cRaw.pace || "> 6:00 min/km (Trote suave / Caminata)";
    let mPace = mRaw.pace;
    if (!mPace) {
      const full = `${notes} ${parsed.header || ""}`.toLowerCase();
      if (full.includes("r3") || full.includes("series") || full.includes("umbral")) {
        mPace = "4:18 - 4:20 min/km (Zona R3/R4 Umbral · Recup: 6:00/km)";
      } else if (full.includes("cuestas")) {
        mPace = "Aceleración elástica en subida (RPE 8-9) · Bajada al paso";
      } else if (full.includes("r2") || full.includes("tempo") || full.includes("progresivo")) {
        mPace = "4:59 - 4:35 min/km (Zona R2 Tempo crucero)";
      } else if (full.includes("r5") || full.includes("tirada") || full.includes("larga")) {
        mPace = "5:25 - 5:10 min/km (Cierre últimos 3-4 km a 5:05/km Ritmo Maratón)";
      } else if (full.includes("r0") || full.includes("regenerativo")) {
        mPace = "> 5:25 - 5:45 min/km (Zona R0 regenerativa)";
      } else {
        mPace = "5:25 - 4:59 min/km (Zona R1 aeróbica)";
      }
    }

    let mTime = mRaw.time;
    if (mTime === null) {
      let paceNum = 5.15;
      if (mPace.includes("4:18") || mPace.includes("4:20")) paceNum = 4.3;
      else if (mPace.includes("4:59") || mPace.includes("4:35")) paceNum = 4.75;
      else if (mPace.includes("5:25") || mPace.includes("5:10")) paceNum = 5.2;
      else if (mPace.includes("5:45")) paceNum = 5.5;
      mTime = Math.round(mDist * paceNum);
    }

    const totDist = distanceKm ? distanceKm : Number((wDist + mDist + cDist).toFixed(1));
    const totDur = durationMin ? durationMin : wTime + mTime + cTime;

    return {
      totalBadge: `${totDist.toFixed(1)} km · ${totDur} min`,
      warmup: { badgeLabel: `${wDist.toFixed(1)} km · ${wTime} min`, pace: wPace },
      main: { badgeLabel: `${mDist.toFixed(1)} km · ${mTime} min`, pace: mPace },
      cooldown: { badgeLabel: `${cDist.toFixed(1)} km · ${cTime} min`, pace: cPace },
    };
  }

  if (discipline === "natacion") {
    const totalMeters = distanceKm ? Math.round(distanceKm * 1000) : 1800;
    const wMatch = parsed.warmupMeta.match(/(\d+(?:\.\d+)?)m/i);
    const mMatch = parsed.mainMeta.match(/(\d+(?:\.\d+)?)m/i);
    const cMatch = parsed.cooldownMeta.match(/(\d+(?:\.\d+)?)m/i);

    const wBadge = wRaw.meters ? `${wRaw.meters}m` : (wMatch ? `${wMatch[1]}m` : "350m");
    const mBadge = mRaw.meters ? `${mRaw.meters}m` : (mMatch ? `${mMatch[1]}m` : "1.200m");
    const cBadge = cRaw.meters ? `${cRaw.meters}m` : (cMatch ? `${cMatch[1]}m` : "250m");

    return {
      totalBadge: `${totalMeters.toLocaleString("es-ES")}m · ${durationMin ?? 45} min`,
      warmup: { badgeLabel: wBadge, pace: "Suave crol / espalda" },
      main: { badgeLabel: mBadge, pace: "Pull-buoy · Descarga piernas + Técnica" },
      cooldown: { badgeLabel: cBadge, pace: "Nado continuo relajado" },
    };
  }

  if (discipline === "descanso") {
    return {
      totalBadge: durationMin ? `${durationMin} min` : "20 min",
      warmup: { badgeLabel: "", pace: "" },
      main: { badgeLabel: `${durationMin ?? 20} min`, pace: "Cero impacto · Movilidad" },
      cooldown: { badgeLabel: "", pace: "" },
    };
  }

  return {
    totalBadge: `${distanceKm ? `${distanceKm} km · ` : ""}${durationMin ?? 50} min`,
    warmup: { badgeLabel: "10 min", pace: "Activación dinámica" },
    main: { badgeLabel: `${durationMin ?? 40} min`, pace: "Intensidad objetivo" },
    cooldown: { badgeLabel: "5 min", pace: "Vuelta a la calma" },
  };
}
