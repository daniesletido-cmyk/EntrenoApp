import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const outputPdfPath = path.resolve('C:/Users/danie/Desktop/CROSSFIT_OPENBOX_ZERO_IMPACT_DANI.pdf');
const publicPdfPath = path.resolve('public', 'CROSSFIT_OPENBOX_ZERO_IMPACT_DANI.pdf');
const appPdfPath = path.resolve('CROSSFIT_OPENBOX_ZERO_IMPACT_DANI.pdf');
const tempHtmlPath = path.resolve('temp_mobile_gym.html');

const optDir = 'C:/Users/danie/.gemini/antigravity/brain/14a73e55-9808-4ae9-8af3-5331ec3e5471/optimized_mobile';

function toBase64(filename) {
  const filePath = path.join(optDir, filename);
  if (!fs.existsSync(filePath)) {
    console.error('File not found:', filePath);
    return '';
  }
  const buf = fs.readFileSync(filePath);
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

// 13 Fotos Ultra-Optimizadas (total ~430 KB en vez de 10 MB)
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

const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>CrossFit Open Box · Mobile View · Dani Espinosa</title>
<style>
  @page {
    /* Formato Móvil 9:16 Vertical Exacto para Pantallas de Smartphone */
    size: 110mm 195mm;
    margin: 4mm 5mm 4mm 5mm;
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
    line-height: 1.25;
    font-size: 8.5pt;
    margin: 0;
    padding: 0;
  }
  .screen-page {
    page-break-after: always;
    position: relative;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .screen-page:last-child {
    page-break-after: avoid;
  }

  /* Header Móvil */
  .mobile-header {
    background: #0f172a;
    color: #ffffff;
    border-radius: 6px;
    padding: 6px 8px;
    margin-bottom: 5px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .mobile-title {
    font-size: 11.5pt;
    font-weight: 900;
    letter-spacing: -0.02em;
    color: #ffffff;
  }
  .mobile-tag {
    background: #e11d48;
    color: #ffffff;
    font-size: 6.2pt;
    font-weight: 900;
    padding: 1.5px 5px;
    border-radius: 3px;
    text-transform: uppercase;
  }
  .mobile-meta {
    font-size: 6.8pt;
    color: #94a3b8;
    text-align: right;
  }
  .mobile-meta strong {
    color: #38bdf8;
  }

  /* Banner de Pizarra */
  .pizarra-banner {
    background: #f8fafc;
    border: 1.5px solid #0284c7;
    border-radius: 6px;
    padding: 5px 8px;
    margin-bottom: 5px;
    font-size: 7.5pt;
    color: #1e293b;
    line-height: 1.25;
  }
  .pizarra-banner strong {
    color: #0369a1;
  }

  /* Título de Sección */
  h2 {
    font-size: 9.8pt;
    font-weight: 900;
    color: #0f172a;
    margin: 4px 0;
    display: flex;
    align-items: center;
    gap: 4px;
    border-left: 4px solid #0284c7;
    padding-left: 5px;
    text-transform: uppercase;
  }

  /* Tarjeta Móvil Grande (Zero Zoom) */
  .mobile-card {
    border: 1.5px solid #cbd5e1;
    border-radius: 8px;
    background: #ffffff;
    margin-bottom: 6px;
    overflow: hidden;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
  }
  .mobile-card.card-chest { border-left: 6px solid #e11d48; }
  .mobile-card.card-posture { border-left: 6px solid #0284c7; }
  .mobile-card.card-glute { border-left: 6px solid #10b981; }
  .mobile-card.card-metcon { border-left: 6px solid #f59e0b; }

  .card-top {
    display: flex;
    padding: 6px 7px;
    gap: 8px;
    align-items: center;
  }
  .card-img-wrap {
    width: 82px;
    height: 72px;
    min-width: 82px;
    border-radius: 5px;
    overflow: hidden;
    background: #0f172a;
    position: relative;
  }
  .card-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .card-id-tag {
    position: absolute;
    top: 2px;
    left: 2px;
    background: rgba(15, 23, 42, 0.9);
    color: #38bdf8;
    font-size: 5.5pt;
    font-weight: 900;
    padding: 1px 3.5px;
    border-radius: 2px;
  }

  .card-header-info {
    flex: 1;
  }
  .card-title-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 3px;
  }
  .card-title {
    font-size: 9.2pt;
    font-weight: 900;
    color: #0f172a;
    line-height: 1.15;
  }

  /* Botón Táctil de Vídeo */
  .video-btn {
    display: inline-flex;
    align-items: center;
    gap: 2.5px;
    background: #0284c7;
    color: #ffffff !important;
    text-decoration: none;
    font-size: 6.8pt;
    font-weight: 900;
    padding: 2.5px 6.5px;
    border-radius: 4px;
    letter-spacing: 0.02em;
    box-shadow: 0 1px 2px rgba(2,132,199,0.3);
  }
  .video-btn-rose { background: #e11d48; box-shadow: 0 1px 2px rgba(225,29,72,0.3); }
  .video-btn-amber { background: #d97706; box-shadow: 0 1px 2px rgba(217,119,6,0.3); }

  /* Métricas Gigantes */
  .metric-pill-row {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
    margin: 2px 0;
  }
  .pill-series {
    background: #0284c7;
    color: #ffffff;
    font-size: 8.5pt;
    font-weight: 900;
    padding: 1.5px 6px;
    border-radius: 4px;
  }
  .pill-weight {
    background: #f1f5f9;
    border: 1px solid #0284c7;
    color: #0369a1;
    font-size: 8.2pt;
    font-weight: 900;
    padding: 1px 5px;
    border-radius: 4px;
  }
  .pill-rpe {
    background: #ecfdf5;
    border: 1px solid #10b981;
    color: #047857;
    font-size: 7.5pt;
    font-weight: 800;
    padding: 1px 4.5px;
    border-radius: 4px;
  }

  /* Cue del Fisio */
  .card-cue {
    background: #f8fafc;
    border-top: 1px solid #e2e8f0;
    padding: 4px 7px;
    font-size: 7.2pt;
    color: #334155;
    line-height: 1.25;
  }
  .card-cue strong {
    color: #0f172a;
    font-weight: 800;
  }
  .card-cue .target-tag {
    color: #b91c1c;
    font-weight: 800;
  }
  .card-cue .shield-tag {
    color: #15803d;
    font-weight: 800;
  }

  /* Grid Calentamiento Móvil (2x2) */
  .grid-warmup {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 5px;
    margin-bottom: 5px;
  }
  .warmup-item {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #f8fafc;
    padding: 4px;
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .warmup-thumb {
    width: 48px;
    height: 48px;
    min-width: 48px;
    border-radius: 4px;
    overflow: hidden;
    background: #0f172a;
  }
  .warmup-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .warmup-txt {
    flex: 1;
  }
  .warmup-name {
    font-size: 7.5pt;
    font-weight: 900;
    color: #0f172a;
    line-height: 1.15;
  }
  .warmup-reps {
    font-size: 6.8pt;
    color: #0284c7;
    font-weight: 800;
    margin-top: 1px;
  }
  .warmup-link {
    display: inline-block;
    font-size: 6.2pt;
    color: #0284c7;
    font-weight: 900;
    text-decoration: underline;
    margin-top: 1px;
  }

  /* Minutos EMOM */
  .emom-card-mobile {
    display: flex;
    border: 1.5px solid #f59e0b;
    border-radius: 7px;
    background: #ffffff;
    margin-bottom: 5px;
    overflow: hidden;
  }
  .emom-time-col {
    width: 44px;
    min-width: 44px;
    background: #f59e0b;
    color: #0f172a;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-weight: 900;
    padding: 3px;
  }
  .emom-num {
    font-size: 14pt;
    line-height: 1;
    font-weight: 900;
  }
  .emom-lbl {
    font-size: 5.5pt;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }
  .emom-body {
    flex: 1;
    padding: 4px 6px;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .emom-title-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2px;
  }
  .emom-title {
    font-size: 8.5pt;
    font-weight: 900;
    color: #0f172a;
  }
  .emom-metric {
    font-size: 7.8pt;
    font-weight: 900;
    color: #b45309;
    margin-bottom: 2px;
  }
  .emom-cue {
    font-size: 6.8pt;
    color: #334155;
    line-height: 1.2;
  }

  /* Footer Pantalla */
  .screen-footer {
    border-top: 1px solid #e2e8f0;
    padding-top: 3px;
    display: flex;
    justify-content: space-between;
    font-size: 6.5pt;
    color: #94a3b8;
    font-weight: 700;
  }
</style>
</head>
<body>

<!-- ==================== PANTALLA 1: RESUMEN & CALENTAMIENTO ==================== -->
<div class="screen-page">
  <div>
    <div class="mobile-header">
      <div>
        <div class="mobile-title">ENTRENOAPP · MODO GIMNASIO</div>
        <div style="font-size: 6.5pt; color: #cbd5e1;">Lectura clara sin ampliar · Dani Espinosa</div>
      </div>
      <div class="mobile-meta">
        <strong>Viernes 27/11</strong> · 50 min<br>
        Suunto: <strong>Enviado al Reloj</strong>
      </div>
    </div>

    <div class="pizarra-banner">
      ⚡ <strong>PIZARRA RÁPIDA DE LA SESIÓN:</strong><br>
      • <strong>Bloque 1 (15'):</strong> 4 Series en superset (A1+A2+A3+A4). Descanso 60-75s.<br>
      • <strong>Bloque 2 (18'):</strong> Metcon EMOM 16 min (4 vueltas a 4 estaciones).<br>
      • <strong>Descarga (6'):</strong> 3 estiramientos sin forzar tríceps.<br>
      🎯 <em>Foco: Hipertrofia de Pecho y Core · Cero estrés en brazos · Listos para Zuera.</em>
    </div>

    <h2>🟢 1. Calentamiento Dinámico (10 min)</h2>
    <div class="grid-warmup">
      <!-- 1. Bike -->
      <div class="warmup-item">
        <div class="warmup-thumb">
          <img src="${imgAirBike}" alt="Air Bike">
        </div>
        <div class="warmup-txt">
          <div class="warmup-name">1. Air Bike Piernas</div>
          <div class="warmup-reps">⏱️ 3 min Z1 suave</div>
        </div>
      </div>
      <!-- 2. PVC -->
      <div class="warmup-item">
        <div class="warmup-thumb">
          <img src="${imgPVC}" alt="PVC">
        </div>
        <div class="warmup-txt">
          <div class="warmup-name">2. Pica de PVC</div>
          <div class="warmup-reps">🔄 10 pases amplios</div>
          <a href="https://www.youtube.com/results?search_query=CrossFit+PVC+Pass+Throughs+movement+demo" target="_blank" class="warmup-link">▶ Ver Vídeo</a>
        </div>
      </div>
      <!-- 3. Couch -->
      <div class="warmup-item">
        <div class="warmup-thumb">
          <img src="${imgCouchStretch}" alt="Couch Stretch">
        </div>
        <div class="warmup-txt">
          <div class="warmup-name">3. Couch Stretch</div>
          <div class="warmup-reps">🧘 1' por pierna</div>
          <a href="https://www.youtube.com/results?search_query=How+To+Do+The+Couch+Stretch+Squat+University" target="_blank" class="warmup-link">▶ Ver Vídeo</a>
        </div>
      </div>
      <!-- 4. Hollow -->
      <div class="warmup-item">
        <div class="warmup-thumb">
          <img src="${imgHollow}" alt="Hollow Hold">
        </div>
        <div class="warmup-txt">
          <div class="warmup-name">4. Hollow + Glute</div>
          <div class="warmup-reps">⚡ 2x: 20s + 10 reps</div>
        </div>
      </div>
    </div>
  </div>

  <div class="screen-footer">
    <span>EntrenoApp · Modo Box Móvil</span>
    <span>Pantalla 1 de 5 · Calentamiento (Desliza para Bloque 1)</span>
  </div>
</div>

<!-- ==================== PANTALLA 2: BLOQUE 1 (A1 + A2) ==================== -->
<div class="screen-page">
  <div>
    <div class="mobile-header">
      <div class="mobile-title">BLOQUE 1: PECHO & ESPALDA</div>
      <span class="mobile-tag">Fuerza / Hipertrofia</span>
    </div>

    <!-- EJERCICIO A1: APERTURAS -->
    <div class="mobile-card card-chest">
      <div class="card-top">
        <div class="card-img-wrap">
          <img src="${imgChestFlyes}" class="card-img" alt="Aperturas Pecho">
          <span class="card-id-tag">PECHO</span>
        </div>
        <div class="card-header-info">
          <div class="card-title-row">
            <span class="card-title">A1. Aperturas Mancuernas</span>
            <a href="https://www.youtube.com/results?search_query=How+To+Do+Dumbbell+Flyes+Correctly+Jeff+Nippard" target="_blank" class="video-btn video-btn-rose">▶ VÍDEO (1-TAP)</a>
          </div>
          <div class="metric-pill-row">
            <span class="pill-series">4 SERIES × 10 a 12 REPS</span>
            <span class="pill-weight">10 – 12 kg / mancuerna</span>
            <span class="pill-rpe">RPE 6.5–7</span>
          </div>
        </div>
      </div>
      <div class="card-cue">
        <span class="target-tag">🔴 PECTORAL MAYOR PURO:</span> Abre en arco amplio sintiendo estirar el pecho y junta arriba 1s.<br>
        <span class="shield-tag">🛡️ CERO TRÍCEPS:</span> Mantén los codos bloqueados a 15º (no empujes como en press).
      </div>
    </div>

    <!-- EJERCICIO A2: REMO INCLINADO -->
    <div class="mobile-card card-posture">
      <div class="card-top">
        <div class="card-img-wrap">
          <img src="${imgInclineRow}" class="card-img" alt="Remo con Mancuernas">
          <span class="card-id-tag">ESPALDA</span>
        </div>
        <div class="card-header-info">
          <div class="card-title-row">
            <span class="card-title">A2. Remo Banco Inclinado 45º</span>
            <a href="https://www.youtube.com/results?search_query=Chest+Supported+Incline+Dumbbell+Row+Form" target="_blank" class="video-btn">▶ VÍDEO (1-TAP)</a>
          </div>
          <div class="metric-pill-row">
            <span class="pill-series">4 SERIES × 8 a 10 REPS</span>
            <span class="pill-weight">15 kg / mancuerna</span>
            <span class="pill-rpe">RPE 7</span>
          </div>
        </div>
      </div>
      <div class="card-cue">
        <span class="target-tag">🔴 DORSAL ANCHO & ROMBOIDES:</span> Codos hacia las caderas, pausa 1s apretando escápulas.<br>
        <span class="shield-tag">🛡️ CERO LUMBAR:</span> Pecho completamente apoyado en banco; tríceps inactivo.
      </div>
    </div>
  </div>

  <div class="screen-footer">
    <span>EntrenoApp · Modo Box Móvil</span>
    <span>Pantalla 2 de 5 · A1 Aperturas + A2 Remo Inclinado</span>
  </div>
</div>

<!-- ==================== PANTALLA 3: BLOQUE 1 (A3 + A4) ==================== -->
<div class="screen-page">
  <div>
    <div class="mobile-header">
      <div class="mobile-title">BLOQUE 1: GLÚTEO & HOMBRO</div>
      <span class="mobile-tag" style="background:#10b981;">Cadena Posterior</span>
    </div>

    <!-- EJERCICIO A3: HIP THRUST -->
    <div class="mobile-card card-glute">
      <div class="card-top">
        <div class="card-img-wrap">
          <img src="${imgHipThrust}" class="card-img" alt="Hip Thrust">
          <span class="card-id-tag">GLÚTEO</span>
        </div>
        <div class="card-header-info">
          <div class="card-title-row">
            <span class="card-title">A3. Hip Thrust con Barra</span>
            <a href="https://www.youtube.com/results?search_query=Bret+Contreras+How+to+Hip+Thrust+Perfect+Form" target="_blank" class="video-btn">▶ VÍDEO (1-TAP)</a>
          </div>
          <div class="metric-pill-row">
            <span class="pill-series">4 SERIES × 10 REPS</span>
            <span class="pill-weight">25 – 30 kg</span>
            <span class="pill-rpe">RPE 7</span>
          </div>
        </div>
      </div>
      <div class="card-cue">
        <span class="target-tag">🔴 PROPULSIÓN ZUERA:</span> Empuja con talones, aprieta glúteos 1s arriba. Barbilla al pecho.<br>
        <span class="shield-tag">🛡️ CERO BRAZOS:</span> Tren superior completamente relajado sin impacto.
      </div>
    </div>

    <!-- EJERCICIO A4: FACE PULLS -->
    <div class="mobile-card card-posture">
      <div class="card-top">
        <div class="card-img-wrap">
          <img src="${imgFacePulls}" class="card-img" alt="Face Pulls">
          <span class="card-id-tag">MANGUITO</span>
        </div>
        <div class="card-header-info">
          <div class="card-title-row">
            <span class="card-title">A4. Face Pulls Suaves</span>
            <a href="https://www.youtube.com/results?search_query=Face+Pulls+Technique+Jeff+Nippard" target="_blank" class="video-btn">▶ VÍDEO (1-TAP)</a>
          </div>
          <div class="metric-pill-row">
            <span class="pill-series">4 SERIES × 12 a 15 REPS</span>
            <span class="pill-weight">Banda / Polea muy ligera</span>
            <span class="pill-rpe">RPE 6</span>
          </div>
        </div>
      </div>
      <div class="card-cue">
        <span class="target-tag">🔴 MANGUITO & DELTOIDES POST.:</span> Tira hacia la frente abriendo codos hacia atrás.<br>
        <span class="shield-tag">🛡️ TERAPIA:</span> Bombeo suave de recuperación para drenar los burpees de ayer.
      </div>
    </div>
  </div>

  <div class="screen-footer">
    <span>EntrenoApp · Modo Box Móvil</span>
    <span>Pantalla 3 de 5 · A3 Hip Thrust + A4 Face Pulls (Descanso 60-75s)</span>
  </div>
</div>

<!-- ==================== PANTALLA 4: BLOQUE 2 (METCON EMOM 16') ==================== -->
<div class="screen-page">
  <div>
    <div class="mobile-header">
      <div class="mobile-title">METCON EMOM 16 MINUTOS</div>
      <span class="mobile-tag" style="background:#f59e0b; color:#0f172a;">4 Vueltas</span>
    </div>

    <div style="font-size: 7.2pt; font-weight: 800; color: #475569; margin-bottom: 4px;">
      ⏱️ <strong>RELOJ MINUTO A MINUTO (Z2 Fluido · Cero Overhead):</strong>
    </div>

    <!-- MINUTO 1 -->
    <div class="emom-card-mobile">
      <div class="emom-time-col">
        <span class="emom-num">1</span>
        <span class="emom-lbl">MIN</span>
      </div>
      <div class="emom-body">
        <div class="emom-title-row">
          <span class="emom-title">Air Bike o Remo Concept2</span>
          <span style="font-size: 7pt; font-weight: 900; color: #0284c7;">Z2 DIÉSEL</span>
        </div>
        <div class="emom-metric">🎯 10 a 12 Calorías (en ~40-45s)</div>
        <div class="emom-cue">👉 <strong>CUE:</strong> Pedalea con las piernas; brazos solo como guía suelta. Cero empuje.</div>
      </div>
    </div>

    <!-- MINUTO 2 -->
    <div class="emom-card-mobile">
      <div class="emom-time-col">
        <span class="emom-num">2</span>
        <span class="emom-lbl">MIN</span>
      </div>
      <div class="emom-body">
        <div class="emom-title-row">
          <span class="emom-title">Russian Kettlebell Swings</span>
          <a href="https://www.youtube.com/results?search_query=Squat+University+Kettlebell+Swing+Technique" target="_blank" class="video-btn video-btn-amber">▶ VÍDEO</a>
        </div>
        <div class="emom-metric">🎯 12 Reps con 16 kg (al esternón)</div>
        <div class="emom-cue">👉 <strong>CUE:</strong> Latigazo explosivo de cadera y glúteo. Brazos como cuerdas (0 hombro).</div>
      </div>
    </div>

    <!-- MINUTO 3 -->
    <div class="emom-card-mobile">
      <div class="emom-time-col">
        <span class="emom-num">3</span>
        <span class="emom-lbl">MIN</span>
      </div>
      <div class="emom-body">
        <div class="emom-title-row">
          <span class="emom-title">AbMat Sit-ups en Suelo</span>
          <a href="https://www.youtube.com/results?search_query=The+AbMat+Sit-Up+CrossFit+movement+demo" target="_blank" class="video-btn video-btn-amber">▶ VÍDEO</a>
        </div>
        <div class="emom-metric">🎯 15 Reps controladas (Pies mariposa)</div>
        <div class="emom-cue">👉 <strong>CUE:</strong> Aislamiento de six-pack y core en colchoneta. Cero tensión en hombros.</div>
      </div>
    </div>

    <!-- MINUTO 4 -->
    <div class="emom-card-mobile" style="border-color: #10b981;">
      <div class="emom-time-col" style="background: #10b981; color: #ffffff;">
        <span class="emom-num">4</span>
        <span class="emom-lbl">MIN</span>
      </div>
      <div class="emom-body">
        <div class="emom-title" style="color: #047857;">DESCANSO ACTIVO OBLIGATORIO</div>
        <div class="emom-metric" style="color: #059669;">⏱️ 60 Segundos completos</div>
        <div class="emom-cue">👉 Camina lentamente por el box, suelta los brazos, bebe agua con electrolitos.</div>
      </div>
    </div>
  </div>

  <div class="screen-footer">
    <span>EntrenoApp · Modo Box Móvil</span>
    <span>Pantalla 4 de 5 · Metcon EMOM 16 min (4 vueltas)</span>
  </div>
</div>

<!-- ==================== PANTALLA 5: FINISHER & DESCARGA ==================== -->
<div class="screen-page">
  <div>
    <div class="mobile-header">
      <div class="mobile-title">FINISHER CORE & DESCARGA</div>
      <span class="mobile-tag" style="background:#8b5cf6;">Terapia 6 min</span>
    </div>

    <!-- Finisher Core -->
    <div style="background: #fffbeb; border: 1.5px solid #f59e0b; border-radius: 6px; padding: 5px 8px; margin-bottom: 6px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px;">
        <strong style="color: #92400e; font-size: 8.5pt;">🔥 FINISHER ESTÉTICO CORE (OPCIONAL · 3 MIN):</strong>
        <span style="background: #fef3c7; color: #b45309; font-size: 6.5pt; font-weight: 900; padding: 1px 4px; border-radius: 2px;">CORE PURO</span>
      </div>
      <div style="font-size: 7.8pt; color: #78350f; font-weight: 800;">
        • 3 Rondas: <strong>25 a 30s Hollow Hold en suelo</strong> (Descanso 30s).<br>
        <span style="font-size: 7pt; font-weight: 600; color: #92400e;">Pega lumbares a la colchoneta. Tensión máxima en six-pack y transverso.</span>
      </div>
    </div>

    <h2>🔵 Vuelta a la Calma & Estiramientos (6 min)</h2>
    <div class="grid-warmup" style="grid-template-columns: 1fr 1fr 1fr; gap: 4px;">
      <!-- Tríceps -->
      <div class="warmup-item" style="flex-direction: column; text-align: center; padding: 3px;">
        <div style="width: 100%; height: 50px; border-radius: 4px; overflow: hidden; background: #0f172a;">
          <img src="${imgTricepsStretch}" style="width: 100%; height: 100%; object-fit: cover;" alt="Tríceps">
        </div>
        <div style="font-size: 7.2pt; font-weight: 900; color: #0f172a; margin-top: 2px;">1. Tríceps Nuca</div>
        <div style="font-size: 6.4pt; color: #0284c7; font-weight: 800;">1' por brazo</div>
        <a href="https://www.youtube.com/results?search_query=How+to+stretch+triceps+and+shoulders+after+workout" target="_blank" style="font-size: 6pt; color: #0284c7; text-decoration: underline; font-weight: 800;">▶ Vídeo</a>
      </div>
      <!-- Deltoides -->
      <div class="warmup-item" style="flex-direction: column; text-align: center; padding: 3px;">
        <div style="width: 100%; height: 50px; border-radius: 4px; overflow: hidden; background: #0f172a;">
          <img src="${imgCrossBodyStretch}" style="width: 100%; height: 100%; object-fit: cover;" alt="Deltoides">
        </div>
        <div style="font-size: 7.2pt; font-weight: 900; color: #0f172a; margin-top: 2px;">2. Deltoides Cruz</div>
        <div style="font-size: 6.4pt; color: #0284c7; font-weight: 800;">1' al pecho</div>
      </div>
      <!-- Paloma -->
      <div class="warmup-item" style="flex-direction: column; text-align: center; padding: 3px;">
        <div style="width: 100%; height: 50px; border-radius: 4px; overflow: hidden; background: #0f172a;">
          <img src="${imgPigeonStretch}" style="width: 100%; height: 100%; object-fit: cover;" alt="Paloma">
        </div>
        <div style="font-size: 7.2pt; font-weight: 900; color: #0f172a; margin-top: 2px;">3. Postura Paloma</div>
        <div style="font-size: 6.4pt; color: #0284c7; font-weight: 800;">2' piramidal</div>
        <a href="https://www.youtube.com/results?search_query=Squat+University+Pigeon+Stretch+for+hips" target="_blank" style="font-size: 6pt; color: #0284c7; text-decoration: underline; font-weight: 800;">▶ Vídeo</a>
      </div>
    </div>

    <!-- Nutrición -->
    <div style="margin-top: 6px; background: #f0fdf4; border-left: 3.5px solid #10b981; padding: 4px 7px; border-radius: 0 5px 5px 0; font-size: 7pt; color: #166534;">
      <strong>🍗 CENA POST-ENTRENO (REPARACIÓN MUSCULAR):</strong><br>
      • Plato de arroz blanco o patata con pechuga de pollo o merluza al horno + AOVE.<br>
      • <em>Sin nueces, avellanas ni almendras (cero frutos secos). Semillas de calabaza seguras.</em>
    </div>
  </div>

  <div class="screen-footer">
    <span>EntrenoApp · Modo Box Móvil</span>
    <span>Pantalla 5 de 5 · Finisher, Descarga & Nutrición · ¡Listo para Zuera!</span>
  </div>
</div>

</body>
</html>`;

fs.writeFileSync(tempHtmlPath, html, 'utf8');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const cmd = `"${chromePath}" --headless --disable-gpu --run-all-compositor-stages-before-draw --print-to-pdf="${outputPdfPath}" --no-pdf-header-footer "${tempHtmlPath}"`;

console.log('Compilando PDF Mobile Gym View ultra-optimizado...');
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
