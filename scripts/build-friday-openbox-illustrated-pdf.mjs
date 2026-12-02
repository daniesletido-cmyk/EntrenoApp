import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import {
  getAnatomyFacePullsSvg,
  getAnatomyInclineRowSvg,
  getAnatomyHipThrustSvg,
  getAnatomyAirBikeSvg,
  getAnatomyKBSwingSvg,
  getAnatomyAbMatSvg,
  getAnatomyChestFlyesSvg,
} from './muscle-anatomy-svgs.js';

const outputPdfPath = path.resolve('C:/Users/danie/Desktop/CROSSFIT_OPENBOX_ZERO_IMPACT_DANI.pdf');
const publicPdfPath = path.resolve('public', 'CROSSFIT_OPENBOX_ZERO_IMPACT_DANI.pdf');
const appPdfPath = path.resolve('CROSSFIT_OPENBOX_ZERO_IMPACT_DANI.pdf');
const tempHtmlPath = path.resolve('temp_friday_illustrated.html');

const brainDir = 'C:/Users/danie/.gemini/antigravity/brain/14a73e55-9808-4ae9-8af3-5331ec3e5471';

function toBase64(filename) {
  const filePath = path.join(brainDir, filename);
  if (!fs.existsSync(filePath)) {
    console.error('File not found:', filePath);
    return '';
  }
  const buf = fs.readFileSync(filePath);
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

// 13 Fotos reales
const imgChestFlyes = toBase64('dumbbell_chest_flyes_bench_1795771536696.jpg');
const imgFacePulls = toBase64('face_pulls_exercise_1795715253791.jpg');
const imgInclineRow = toBase64('incline_dumbbell_row_1795715262887.jpg');
const imgHipThrust = toBase64('hip_thrust_exercise_1795715270291.jpg');
const imgAirBike = toBase64('air_bike_sprint_1795715279557.jpg');
const imgKBSwing = toBase64('russian_kettlebell_swing_1795768039043.jpg');
const imgAbMat = toBase64('abmat_situps_exercise_1795768064302.jpg');
const imgCouchStretch = toBase64('couch_stretch_mobility_1795715342732.jpg');
const imgPVC = toBase64('pvc_pass_throughs_mobility_1795771487067.jpg');
const imgHollow = toBase64('hollow_hold_core_exercise_1795771497213.jpg');
const imgTricepsStretch = toBase64('overhead_triceps_stretch_1795771476587.jpg');
const imgCrossBodyStretch = toBase64('cross_body_shoulder_stretch_1795771535994.jpg');
const imgPigeonStretch = toBase64('pigeon_stretch_hip_mobility_1795771494269.jpg');

// Mapas anatómicos
const anatomyChestFlyes = getAnatomyChestFlyesSvg();
const anatomyFacePulls = getAnatomyFacePullsSvg();
const anatomyInclineRow = getAnatomyInclineRowSvg();
const anatomyHipThrust = getAnatomyHipThrustSvg();
const anatomyAirBike = getAnatomyAirBikeSvg();
const anatomyKBSwing = getAnatomyKBSwingSvg();
const anatomyAbMat = getAnatomyAbMatSvg();

const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>CrossFit Open Box · Gym Quick View · Dani Espinosa</title>
<style>
  @page {
    size: A4 portrait;
    margin: 4.5mm 6.5mm 5mm 6.5mm;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #0f172a;
    background: #ffffff;
    line-height: 1.22;
    font-size: 7.4pt;
    margin: 0;
    padding: 0;
  }
  .page {
    page-break-after: always;
    position: relative;
    padding-bottom: 5px;
    height: 100%;
  }
  .page:last-child {
    page-break-after: avoid;
  }

  /* Header Gym Mode */
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #0f172a;
    color: #ffffff;
    padding: 5px 8px;
    border-radius: 6px;
    margin-bottom: 4px;
  }
  .brand-title {
    font-size: 11pt;
    font-weight: 900;
    letter-spacing: -0.02em;
    color: #ffffff;
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .mode-pill {
    background: #e11d48;
    color: #ffffff;
    font-size: 6pt;
    font-weight: 900;
    padding: 1.5px 5px;
    border-radius: 3px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .gold-pill {
    background: #f59e0b;
    color: #0f172a;
    font-size: 6pt;
    font-weight: 900;
    padding: 1.5px 5px;
    border-radius: 3px;
    text-transform: uppercase;
  }
  .header-meta {
    text-align: right;
    font-size: 6.2pt;
    color: #cbd5e1;
    line-height: 1.2;
  }
  .header-meta strong {
    color: #38bdf8;
  }

  /* Quick Pizarra Strip */
  .pizarra-strip {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    border-radius: 5px;
    padding: 3px 7px;
    margin-bottom: 4px;
    font-size: 6.5pt;
    font-weight: 700;
    color: #334155;
  }
  .pizarra-strip span strong {
    color: #0284c7;
  }

  /* Section Titles */
  h2 {
    font-size: 8.2pt;
    font-weight: 900;
    color: #0f172a;
    margin: 3.5px 0 2.5px 0;
    display: flex;
    align-items: center;
    gap: 4.5px;
    border-left: 4px solid #0284c7;
    padding-left: 5px;
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }

  /* Exercise Card Gym Mode */
  .ex-card {
    display: flex;
    border: 1.5px solid #cbd5e1;
    border-radius: 6px;
    background: #ffffff;
    margin-bottom: 3.5px;
    overflow: hidden;
    page-break-inside: avoid;
    box-shadow: 0 1px 3px rgba(0,0,0,0.04);
    min-height: 75px;
  }
  .ex-card.card-chest { border-left: 5px solid #e11d48; }
  .ex-card.card-posture { border-left: 5px solid #0284c7; }
  .ex-card.card-glute { border-left: 5px solid #10b981; }
  .ex-card.card-metcon { border-left: 5px solid #f59e0b; }

  /* Left: Real Photo (Expanded) */
  .ex-visual-photo {
    width: 90px;
    min-width: 90px;
    background: #0f172a;
    border-right: 1px solid #e2e8f0;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    position: relative;
  }
  .ex-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .photo-tag {
    position: absolute;
    bottom: 2px;
    left: 2px;
    background: rgba(15, 23, 42, 0.88);
    color: #38bdf8;
    font-size: 4.5pt;
    font-weight: 900;
    padding: 0.5px 3px;
    border-radius: 2px;
    text-transform: uppercase;
  }

  /* Center: Content Info (High Readability) */
  .ex-info {
    padding: 3.5px 6.5px;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .ex-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2px;
  }
  .ex-title-wrap {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
  }
  .ex-num {
    background: #0f172a;
    color: #ffffff;
    font-size: 6.8pt;
    font-weight: 900;
    padding: 1px 4.5px;
    border-radius: 3px;
  }
  .ex-title {
    font-size: 7.9pt;
    font-weight: 900;
    color: #0f172a;
    letter-spacing: -0.01em;
  }

  /* Video Button 1-Tap */
  .video-btn {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    background: #0284c7;
    color: #ffffff !important;
    text-decoration: none;
    font-size: 5.6pt;
    font-weight: 900;
    padding: 1.5px 5px;
    border-radius: 3px;
    letter-spacing: 0.02em;
    vertical-align: middle;
    box-shadow: 0 1px 2px rgba(2,132,199,0.25);
  }
  .video-btn-rose { background: #e11d48; box-shadow: 0 1px 2px rgba(225,29,72,0.25); }
  .video-btn-amber { background: #d97706; box-shadow: 0 1px 2px rgba(217,119,6,0.25); }

  /* Giant Metrics Badge Row */
  .metrics-badge-row {
    display: flex;
    align-items: center;
    gap: 3.5px;
    margin: 1.5px 0;
    flex-wrap: wrap;
  }
  .badge-metric-main {
    background: #0284c7;
    color: #ffffff;
    font-size: 7.3pt;
    font-weight: 900;
    padding: 1px 5.5px;
    border-radius: 3px;
  }
  .badge-metric-weight {
    background: #f8fafc;
    border: 1px solid #0284c7;
    color: #0369a1;
    font-size: 7.1pt;
    font-weight: 900;
    padding: 0.5px 5px;
    border-radius: 3px;
  }
  .badge-metric-rpe {
    background: #ecfdf5;
    border: 1px solid #10b981;
    color: #047857;
    font-size: 6.6pt;
    font-weight: 800;
    padding: 0.5px 4.5px;
    border-radius: 3px;
  }

  /* Muscle Pill Row */
  .muscle-row {
    display: flex;
    align-items: center;
    gap: 3px;
    font-size: 5.9pt;
    margin: 1px 0;
    flex-wrap: wrap;
  }
  .pill-target {
    background: #fee2e2;
    color: #991b1b;
    font-weight: 800;
    padding: 0.5px 3.5px;
    border-radius: 2px;
  }
  .pill-shield {
    background: #dcfce7;
    color: #166534;
    font-weight: 800;
    padding: 0.5px 3.5px;
    border-radius: 2px;
  }

  /* Cue Directo del Fisio */
  .cue-box {
    font-size: 6.4pt;
    color: #1e293b;
    line-height: 1.23;
    background: #f8fafc;
    border-left: 2.5px solid #0284c7;
    padding: 1.5px 4.5px;
    border-radius: 0 3px 3px 0;
    margin-top: 1px;
  }
  .cue-box strong {
    color: #0f172a;
    font-weight: 800;
  }

  /* Right: Muscle Anatomy Map */
  .ex-visual-anatomy {
    width: 72px;
    min-width: 72px;
    background: #0b1120;
    border-left: 1px solid #cbd5e1;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    position: relative;
    padding: 1px;
  }
  .anatomy-tag {
    position: absolute;
    top: 2px;
    right: 2px;
    background: rgba(15, 23, 42, 0.9);
    color: #38bdf8;
    font-size: 4.1pt;
    font-weight: 900;
    padding: 0.5px 2px;
    border-radius: 2px;
    text-transform: uppercase;
  }

  /* Grids for Warmup & Cooldown */
  .grid-4 {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 3.5px;
    margin-bottom: 3px;
  }
  .grid-3 {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 3.5px;
    margin-bottom: 3px;
  }
  .mini-card-photo {
    border: 1px solid #cbd5e1;
    border-radius: 5px;
    background: #ffffff;
    padding: 2.5px;
    text-align: center;
    page-break-inside: avoid;
    overflow: hidden;
    box-shadow: 0 1px 2px rgba(0,0,0,0.03);
  }
  .mini-img-wrap {
    width: 100%;
    height: 44px;
    border-radius: 3px;
    overflow: hidden;
    background: #0b1120;
    margin-bottom: 1.5px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .mini-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .mini-title {
    font-size: 6.4pt;
    font-weight: 900;
    color: #0f172a;
    line-height: 1.15;
  }
  .mini-metric {
    font-size: 5.7pt;
    font-weight: 800;
    color: #0284c7;
    margin-top: 0.5px;
  }
  .mini-video-link {
    display: inline-block;
    color: #0284c7;
    font-size: 5.1pt;
    font-weight: 900;
    text-decoration: underline;
    margin-top: 1px;
  }

  /* EMOM Station Card Gym Mode */
  .emom-card {
    display: flex;
    border: 1.5px solid #f59e0b;
    border-radius: 6px;
    background: #ffffff;
    margin-bottom: 3.5px;
    overflow: hidden;
    page-break-inside: avoid;
    min-height: 72px;
  }
  .emom-min-badge {
    width: 48px;
    min-width: 48px;
    background: #f59e0b;
    color: #0f172a;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-weight: 900;
    padding: 4px;
    text-align: center;
  }
  .emom-min-num {
    font-size: 13pt;
    line-height: 1;
    font-weight: 900;
  }
  .emom-min-txt {
    font-size: 5.5pt;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  /* Callouts Express */
  .callout-strip {
    background: #f0fdf4;
    border: 1px solid #86efac;
    color: #166534;
    padding: 3px 6px;
    border-radius: 4px;
    margin: 2.5px 0;
    font-size: 6.5pt;
    line-height: 1.2;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  /* Footer */
  .footer {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    display: flex;
    justify-content: space-between;
    font-size: 5.8pt;
    color: #94a3b8;
    border-top: 1px solid #e2e8f0;
    padding-top: 1.5px;
  }
</style>
</head>
<body>

<!-- ==================== PÁGINA 1: CALENTAMIENTO & FUERZA/HIPERTROFIA ==================== -->
<div class="page">
  <div class="header">
    <div>
      <div class="brand-title">
        ENTRENOAPP <span class="mode-pill">MODO BOX · GYM QUICK VIEW</span> <span class="gold-pill">PECHO & CORE</span>
      </div>
      <div style="font-size: 6.4pt; color: #94a3b8; margin-top: 1px;">Lectura rápida sin perder tiempo entre series · Dani Espinosa</div>
    </div>
    <div class="header-meta">
      <strong>Viernes 27/11</strong> | Duración: <strong>50 min</strong> | RPE: <strong>6.5</strong><br>
      Suunto: <strong>Enviado al Reloj (ID 160993657)</strong> | <strong>0% Tríceps · Zuera Ready</strong>
    </div>
  </div>

  <div class="pizarra-strip">
    <span>📋 <strong>FORMATO BLOQUE 1:</strong> 4 Series en Superset (A1+A2+A3+A4) · Descanso: <strong>60-75s</strong> entre vueltas</span>
    <span>🎯 <strong>OBJETIVO:</strong> Bombeo de Pecho y Core sin tocar tríceps</span>
  </div>

  <h2>1. Calentamiento Rápido & Movilidad (10 min · Fotos Reales)</h2>
  <div class="grid-4">
    <!-- Ergo -->
    <div class="mini-card-photo">
      <div class="mini-img-wrap">
        <img src="${imgAirBike}" class="mini-img" alt="Bike suave">
      </div>
      <div class="mini-title">1. Air Bike Piernas</div>
      <div class="mini-metric">⏱️ 3 min suave (&lt;60% FC)</div>
    </div>
    <!-- PVC -->
    <div class="mini-card-photo">
      <div class="mini-img-wrap">
        <img src="${imgPVC}" class="mini-img" alt="Dislocaciones PVC">
      </div>
      <div class="mini-title">2. Dislocaciones PVC</div>
      <div class="mini-metric">🔄 10 reps agarre amplio</div>
      <a href="https://www.youtube.com/results?search_query=CrossFit+PVC+Pass+Throughs+movement+demo" target="_blank" class="mini-video-link">▶ Vídeo</a>
    </div>
    <!-- Couch Stretch -->
    <div class="mini-card-photo">
      <div class="mini-img-wrap">
        <img src="${imgCouchStretch}" class="mini-img" alt="Couch Stretch">
      </div>
      <div class="mini-title">3. Couch Stretch</div>
      <div class="mini-metric">🧘 1 min por pierna</div>
      <a href="https://www.youtube.com/results?search_query=How+To+Do+The+Couch+Stretch+Squat+University" target="_blank" class="mini-video-link">▶ Vídeo</a>
    </div>
    <!-- Hollow Hold -->
    <div class="mini-card-photo">
      <div class="mini-img-wrap">
        <img src="${imgHollow}" class="mini-img" alt="Hollow Hold">
      </div>
      <div class="mini-title">4. Hollow + Glute Bridge</div>
      <div class="mini-metric">⚡ 2 rondas: 20s + 10 reps</div>
    </div>
  </div>

  <h2>2. Bloque 1: Fuerza & Hipertrofia (15 min · 4 Series · Fotos Reales)</h2>

  <!-- EJERCICIO 1: APERTURAS PECHO -->
  <div class="ex-card card-chest">
    <div class="ex-visual-photo">
      <img src="${imgChestFlyes}" class="ex-img" alt="Aperturas de Pecho">
      <span class="photo-tag">FOTO REAL</span>
    </div>
    <div class="ex-info">
      <div class="ex-header">
        <div class="ex-title-wrap">
          <span class="ex-num">A1</span>
          <span class="ex-title">Aperturas con Mancuernas en Banco (Chest Flyes)</span>
        </div>
        <a href="https://www.youtube.com/results?search_query=How+To+Do+Dumbbell+Flyes+Correctly+Jeff+Nippard" target="_blank" class="video-btn video-btn-rose">▶ VÍDEO (1-TAP)</a>
      </div>
      <div class="metrics-badge-row">
        <span class="badge-metric-main">4 SERIES × 10 a 12 REPS</span>
        <span class="badge-metric-weight">⚖️ Carga: 10 – 12 kg / mancuerna</span>
        <span class="badge-metric-rpe">RPE 6.5–7</span>
        <span class="badge-metric-weight">Pausa: 1s arriba</span>
      </div>
      <div class="muscle-row">
        <span class="pill-target">🔴 FOCO: Pectoral Mayor (aducción horizontal pura)</span>
        <span class="pill-shield">🛡️ CERO TRÍCEPS: Codos fijos a 15º (sin flexo-extensión)</span>
      </div>
      <div class="cue-box">
        <strong>👉 CUE DEL FISIO:</strong> Abre en arco amplio sintiendo estirar el pectoral y junta arriba apretando las mancuernas. Codos siempre bloqueados; no empujes como en press.
      </div>
    </div>
    <div class="ex-visual-anatomy">
      ${anatomyChestFlyes}
      <span class="anatomy-tag">PECTORAL</span>
    </div>
  </div>

  <!-- EJERCICIO 2: REMO INCLINADO -->
  <div class="ex-card card-posture">
    <div class="ex-visual-photo">
      <img src="${imgInclineRow}" class="ex-img" alt="Remo con Mancuernas Inclinado">
      <span class="photo-tag">FOTO REAL</span>
    </div>
    <div class="ex-info">
      <div class="ex-header">
        <div class="ex-title-wrap">
          <span class="ex-num">A2</span>
          <span class="ex-title">Remo con Mancuernas Banco Inclinado 45º (Apoyo Esternal)</span>
        </div>
        <a href="https://www.youtube.com/results?search_query=Chest+Supported+Incline+Dumbbell+Row+Form" target="_blank" class="video-btn">▶ VÍDEO (1-TAP)</a>
      </div>
      <div class="metrics-badge-row">
        <span class="badge-metric-main">4 SERIES × 8 a 10 REPS</span>
        <span class="badge-metric-weight">⚖️ Carga: 15 kg / mancuerna</span>
        <span class="badge-metric-rpe">RPE 7</span>
        <span class="badge-metric-weight">Banco a 45º</span>
      </div>
      <div class="muscle-row">
        <span class="pill-target">🔴 FOCO: Dorsal Ancho, Romboides, Trapecio Medio</span>
        <span class="pill-shield">🛡️ PROTECCIÓN: Pecho en banco = 0% Lumbar, 0% Tríceps</span>
      </div>
      <div class="cue-box">
        <strong>👉 CUE DEL FISIO:</strong> Lleva los codos hacia los bolsillos/cadera, no hacia los lados. Pausa de 1s apretando escápulas atrás para resetear los burpees de ayer.
      </div>
    </div>
    <div class="ex-visual-anatomy">
      ${anatomyInclineRow}
      <span class="anatomy-tag">ESPALDA</span>
    </div>
  </div>

  <!-- EJERCICIO 3: HIP THRUST -->
  <div class="ex-card card-glute">
    <div class="ex-visual-photo">
      <img src="${imgHipThrust}" class="ex-img" alt="Hip Thrust en Banco">
      <span class="photo-tag">FOTO REAL</span>
    </div>
    <div class="ex-info">
      <div class="ex-header">
        <div class="ex-title-wrap">
          <span class="ex-num">A3</span>
          <span class="ex-title">Hip Thrust con Barra o Mancuerna Pesada</span>
        </div>
        <a href="https://www.youtube.com/results?search_query=Bret+Contreras+How+to+Hip+Thrust+Perfect+Form" target="_blank" class="video-btn">▶ VÍDEO (1-TAP)</a>
      </div>
      <div class="metrics-badge-row">
        <span class="badge-metric-main">4 SERIES × 10 REPS</span>
        <span class="badge-metric-weight">⚖️ Carga: 25 – 30 kg</span>
        <span class="badge-metric-rpe">RPE 7</span>
        <span class="badge-metric-weight">Pausa: 1s bloqueo arriba</span>
      </div>
      <div class="muscle-row">
        <span class="pill-target">🔴 FOCO: Glúteo Mayor (motor propulsor para Zuera 14.5k)</span>
        <span class="pill-shield">🛡️ CERO BRAZOS: Tren superior relajado, cuello neutro</span>
      </div>
      <div class="cue-box">
        <strong>👉 CUE DEL FISIO:</strong> Empuja desde los talones, mete barbilla al pecho y bloquea la pelvis arriba 1 segundo apretando glúteos. Cero arco lumbar.
      </div>
    </div>
    <div class="ex-visual-anatomy">
      ${anatomyHipThrust}
      <span class="anatomy-tag">GLÚTEO</span>
    </div>
  </div>

  <!-- EJERCICIO 4: FACE PULLS -->
  <div class="ex-card card-posture">
    <div class="ex-visual-photo">
      <img src="${imgFacePulls}" class="ex-img" alt="Face Pulls en Polea">
      <span class="photo-tag">FOTO REAL</span>
    </div>
    <div class="ex-info">
      <div class="ex-header">
        <div class="ex-title-wrap">
          <span class="ex-num">A4</span>
          <span class="ex-title">Face Pulls Suaves con Banda Elástica o Polea Ligera</span>
        </div>
        <a href="https://www.youtube.com/results?search_query=Face+Pulls+Technique+Jeff+Nippard" target="_blank" class="video-btn">▶ VÍDEO (1-TAP)</a>
      </div>
      <div class="metrics-badge-row">
        <span class="badge-metric-main">4 SERIES × 12 a 15 REPS</span>
        <span class="badge-metric-weight">⚖️ Carga: Muy ligera (bombeo)</span>
        <span class="badge-metric-rpe">RPE 6</span>
        <span class="badge-metric-weight">Terapia articular</span>
      </div>
      <div class="muscle-row">
        <span class="pill-target">🔴 FOCO: Manguito Rotador, Deltoides Posterior, Romboides</span>
        <span class="pill-shield">🛡️ RECUPERACIÓN: Drena y alivia la cápsula del hombro</span>
      </div>
      <div class="cue-box">
        <strong>👉 CUE DEL FISIO:</strong> Tira hacia la frente separando las manos y abriendo codos hacia atrás con suave rotación externa. Cero tensión en cuello o tríceps.
      </div>
    </div>
    <div class="ex-visual-anatomy">
      ${anatomyFacePulls}
      <span class="anatomy-tag">HOMBRO POST.</span>
    </div>
  </div>

  <div class="footer">
    <span>EntrenoApp · Modo Box (Gym Quick View) · Dani Espinosa</span>
    <span>Página 1 de 2 · Calentamiento Express & Bloque 1 Fuerza / Hipertrofia</span>
  </div>
</div>

<!-- ==================== PÁGINA 2: METCON EMOM 16' & DESCARGA ==================== -->
<div class="page">
  <div class="header">
    <div>
      <div class="brand-title">
        ENTRENOAPP <span class="mode-pill" style="background:#f59e0b; color:#0f172a;">METCON EMOM 16'</span> <span class="gold-pill">LAVADO & CORE</span>
      </div>
      <div style="font-size: 6.4pt; color: #cbd5e1; margin-top: 1px;">Cronómetro por minutos · Cero Overhead · Descarga Miofascial</div>
    </div>
    <div class="header-meta">
      Estructura: <strong>4 Rondas × 4 Minutos</strong> | Ritmo: <strong>Z2 Regenerativo (RPE 6)</strong><br>
      Sustituciones: <strong>Russian KB (0 Snatch) + AbMat (0 Rig)</strong>
    </div>
  </div>

  <h2>3. Bloque 2: Metcon EMOM 16 min (4 Rondas · Reloj Minuto a Minuto)</h2>

  <!-- MINUTO 1: BIKE -->
  <div class="emom-card">
    <div class="emom-min-badge">
      <span class="emom-min-num">1</span>
      <span class="emom-min-txt">MINUTO</span>
    </div>
    <div class="ex-visual-photo">
      <img src="${imgAirBike}" class="ex-img" alt="Air Bike">
      <span class="photo-tag">FOTO REAL</span>
    </div>
    <div class="ex-info">
      <div class="ex-header">
        <span class="ex-title">10 a 12 Calorías Air Bike o Remo Concept2</span>
        <span class="badge-metric-main">Z2 DIÉSEL</span>
      </div>
      <div class="metrics-badge-row">
        <span class="badge-metric-weight">🎯 Meta: 10–12 Cal en ~40-45s</span>
        <span class="badge-metric-weight">Descanso restante: ~15-20s</span>
      </div>
      <div class="cue-box">
        <strong>👉 AJUSTE CLAVE:</strong> Pedalea con las piernas; usa los brazos solo como guía suelta para no acumular trabajo en tríceps. Ritmo conversacional constante.
      </div>
    </div>
    <div class="ex-visual-anatomy">
      ${anatomyAirBike}
      <span class="anatomy-tag">PIERNAS/Z2</span>
    </div>
  </div>

  <!-- MINUTO 2: RUSSIAN KB SWING -->
  <div class="emom-card">
    <div class="emom-min-badge">
      <span class="emom-min-num">2</span>
      <span class="emom-min-txt">MINUTO</span>
    </div>
    <div class="ex-visual-photo">
      <img src="${imgKBSwing}" class="ex-img" alt="Russian KB Swing">
      <span class="photo-tag">FOTO REAL</span>
    </div>
    <div class="ex-info">
      <div class="ex-header">
        <span class="ex-title">12 Russian Kettlebell Swings (16 kg al Pecho)</span>
        <a href="https://www.youtube.com/results?search_query=Squat+University+Kettlebell+Swing+Technique" target="_blank" class="video-btn video-btn-amber">▶ VÍDEO (1-TAP)</a>
      </div>
      <div class="metrics-badge-row">
        <span class="badge-metric-main">12 REPS</span>
        <span class="badge-metric-weight">⚖️ Carga: 16 kg (o 12 kg)</span>
        <span class="badge-metric-weight">Altura: Esternón (NUNCA overhead)</span>
      </div>
      <div class="cue-box">
        <strong>👉 CUE DEL FISIO:</strong> 100% bisagra de cadera y latigazo de glúteos. Los brazos son simples cuerdas que cuelgan; cero empuje de hombros ni bloqueo de tríceps.
      </div>
    </div>
    <div class="ex-visual-anatomy">
      ${anatomyKBSwing}
      <span class="anatomy-tag">CADERA/GLÚTEO</span>
    </div>
  </div>

  <!-- MINUTO 3: ABMAT SIT-UPS -->
  <div class="emom-card">
    <div class="emom-min-badge">
      <span class="emom-min-num">3</span>
      <span class="emom-min-txt">MINUTO</span>
    </div>
    <div class="ex-visual-photo">
      <img src="${imgAbMat}" class="ex-img" alt="AbMat Sit-ups">
      <span class="photo-tag">FOTO REAL</span>
    </div>
    <div class="ex-info">
      <div class="ex-header">
        <span class="ex-title">15 Sit-ups en Suelo con AbMat (Objetivo Core)</span>
        <a href="https://www.youtube.com/results?search_query=The+AbMat+Sit-Up+CrossFit+movement+demo" target="_blank" class="video-btn video-btn-amber">▶ VÍDEO (1-TAP)</a>
      </div>
      <div class="metrics-badge-row">
        <span class="badge-metric-main">15 REPS CONTROLADAS</span>
        <span class="badge-metric-weight">Pies en mariposa</span>
        <span class="badge-metric-weight">AbMat lumbar</span>
      </div>
      <div class="cue-box">
        <strong>👉 CUE DEL FISIO:</strong> Cero tracción de hombros y cero barra. Toca suave suelo atrás y zapatillas delante para máxima congestión y aislamiento de la pared abdominal.
      </div>
    </div>
    <div class="ex-visual-anatomy">
      ${anatomyAbMat}
      <span class="anatomy-tag">RECTO ABDOMINAL</span>
    </div>
  </div>

  <!-- MINUTO 4: DESCANSO ACTIVO -->
  <div class="callout-strip" style="background: #ecfdf5; border-color: #10b981;">
    <div style="font-size: 11pt; font-weight: 900; color: #047857; min-width: 55px; text-align: center;">MIN 4</div>
    <div>
      <strong style="color: #065f46; font-size: 7.2pt;">⏱️ DESCANSO ACTIVO OBLIGATORIO (60 SEGUNDOS)</strong><br>
      • Camina por el box soltando brazos, bebe agua con electrolitos y haz 4 respiraciones diafragmáticas lentas antes de la siguiente ronda.
    </div>
  </div>

  <!-- FINISHER CORE EXPRESS -->
  <div class="callout-strip" style="background: #fffbeb; border-color: #f59e0b; margin-top: 2px;">
    <div style="font-size: 10pt; font-weight: 900; color: #b45309; min-width: 55px; text-align: center;">EXTRA</div>
    <div>
      <strong style="color: #92400e; font-size: 7pt;">🔥 FINISHER ESTÉTICO CORE (OPCIONAL · 3 MIN):</strong>
      <strong>3 rondas de 25-30s Hollow Hold en suelo</strong> (lumbares selladas a la colchoneta). Descanso 30s. Máxima tensión en transverso y six-pack.
    </div>
  </div>

  <h2>4. Vuelta a la Calma Express (6 min · Descarga de Brazos)</h2>
  <div class="grid-3">
    <!-- Triceps stretch -->
    <div class="mini-card-photo">
      <div class="mini-img-wrap">
        <img src="${imgTricepsStretch}" class="mini-img" alt="Estiramiento Tríceps">
      </div>
      <div class="mini-title">1. Tríceps tras Nuca</div>
      <div class="mini-metric">⏱️ 1 min por brazo (suave)</div>
      <a href="https://www.youtube.com/results?search_query=How+to+stretch+triceps+and+shoulders+after+workout" target="_blank" class="mini-video-link">▶ Vídeo</a>
    </div>
    <!-- Deltoides posterior -->
    <div class="mini-card-photo">
      <div class="mini-img-wrap">
        <img src="${imgCrossBodyStretch}" class="mini-img" alt="Deltoides Cruzado">
      </div>
      <div class="mini-title">2. Deltoides al Pecho</div>
      <div class="mini-metric">⏱️ 1 min por brazo (relaja)</div>
    </div>
    <!-- Paloma -->
    <div class="mini-card-photo">
      <div class="mini-img-wrap">
        <img src="${imgPigeonStretch}" class="mini-img" alt="Postura de la Paloma">
      </div>
      <div class="mini-title">3. Postura Paloma</div>
      <div class="mini-metric">🧘 2 min por lado (piramidal)</div>
      <a href="https://www.youtube.com/results?search_query=Squat+University+Pigeon+Stretch+for+hips" target="_blank" class="mini-video-link">▶ Vídeo</a>
    </div>
  </div>

  <h2>5. Pautas Nutricionales Clave (Sin Frutos Secos)</h2>
  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px;">
    <div style="background: #f0f9ff; border-left: 3px solid #0284c7; padding: 3px 6px; border-radius: 0 4px 4px 0; font-size: 6.2pt;">
      <strong style="color: #0369a1;">🍌 PRE-ENTRENO (17:30h):</strong> 2 tortitas de arroz/maíz con miel o membrillo + agua con pizca de sal. <em>(Cero frutos secos).</em>
    </div>
    <div style="background: #f0fdf4; border-left: 3px solid #10b981; padding: 3px 6px; border-radius: 0 4px 4px 0; font-size: 6.2pt;">
      <strong style="color: #15803d;">🍗 POST-ENTRENO (CENA):</strong> Arroz o patata cocida + pechuga de pollo/merluza + AOVE (síntesis muscular). <em>(Cero frutos secos).</em>
    </div>
  </div>

  <div class="footer">
    <span>EntrenoApp · Modo Box (Gym Quick View) · Dani Espinosa</span>
    <span>Página 2 de 2 · Metcon EMOM 16' (Minuto a Minuto), Finisher Core & Descarga</span>
  </div>
</div>

</body>
</html>`;

fs.writeFileSync(tempHtmlPath, html, 'utf8');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const cmd = `"${chromePath}" --headless --disable-gpu --run-all-compositor-stages-before-draw --print-to-pdf="${outputPdfPath}" --no-pdf-header-footer "${tempHtmlPath}"`;

console.log('Compilando PDF Gym Quick View...');
execSync(cmd, { stdio: 'inherit' });
console.log('PDF generado exitosamente en:', outputPdfPath);

if (fs.existsSync('public')) {
  fs.copyFileSync(outputPdfPath, publicPdfPath);
  console.log('Copia guardada en public:', publicPdfPath);
}

fs.copyFileSync(outputPdfPath, appPdfPath);
console.log('Copia guardada en root:', appPdfPath);

fs.unlinkSync(tempHtmlPath);
console.log('Proceso completado.');
