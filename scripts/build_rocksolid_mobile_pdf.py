import os
import subprocess
import fitz
import base64

cwd = os.path.abspath(os.path.dirname(__file__))
project_root = os.path.abspath(os.path.join(cwd, ".."))

output_pdf_desktop = r"C:\Users\danie\Desktop\CROSSFIT_OPENBOX_ZERO_IMPACT_DANI.pdf"
output_pdf_public = os.path.join(project_root, "public", "CROSSFIT_OPENBOX_ZERO_IMPACT_DANI.pdf")
output_pdf_root = os.path.join(project_root, "CROSSFIT_OPENBOX_ZERO_IMPACT_DANI.pdf")
temp_html = os.path.join(project_root, "temp_solid_mobile.html")
temp_raw_pdf = os.path.join(project_root, "temp_raw_mobile.pdf")

opt_dir = r"C:\Users\danie\.gemini\antigravity\brain\14a73e55-9808-4ae9-8af3-5331ec3e5471\optimized_mobile"

def get_base64_img(filename):
    p = os.path.join(opt_dir, filename)
    if not os.path.exists(p):
        print(f"Warning: image {p} not found")
        return ""
    with open(p, "rb") as f:
        data = f.read()
    return f"data:image/jpeg;base64,{base64.b64encode(data).decode('utf-8')}"

img_chest = get_base64_img("dumbbell_chest_flyes_bench_1795771536696.jpg")
img_face = get_base64_img("face_pulls_exercise_1795715253791.jpg")
img_row = get_base64_img("incline_dumbbell_row_1795715262887.jpg")
img_thrust = get_base64_img("hip_thrust_exercise_1795715270291.jpg")
img_bike = get_base64_img("air_bike_sprint_1795715279557.jpg")
img_swing = get_base64_img("russian_kettlebell_swing_1795768039043.jpg")
img_abmat = get_base64_img("abmat_situps_exercise_1795768064302.jpg")
img_couch = get_base64_img("couch_stretch_mobility_1795715342732.jpg")
img_pvc = get_base64_img("pvc_pass_throughs_mobility_1795771487067.jpg")
img_hollow = get_base64_img("hollow_hold_core_exercise_1795771497213.jpg")
img_triceps = get_base64_img("overhead_triceps_stretch_1795771476587.jpg")
img_cross = get_base64_img("cross_body_shoulder_stretch_1795771535994.jpg")
img_pigeon = get_base64_img("pigeon_stretch_hip_mobility_1795771494269.jpg")

# 100% libre de overflow:hidden, libre de box-shadow, libre de rgba
html_content = f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>CrossFit Open Box · Mobile Gym View · Dani Espinosa</title>
<style>
  @page {{
    size: 110mm 195mm;
    margin: 4mm 5mm 4mm 5mm;
  }}
  * {{
    box-sizing: border-box;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }}
  body {{
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
    color: #0f172a;
    background: #ffffff;
    line-height: 1.25;
    font-size: 8pt;
    margin: 0;
    padding: 0;
  }}
  .screen {{
    page-break-after: always;
    position: relative;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }}
  .screen:last-child {{
    page-break-after: avoid;
  }}

  /* Header sólido */
  .m-header {{
    background: #0f172a;
    color: #ffffff;
    border-radius: 6px;
    padding: 5px 8px;
    margin-bottom: 4px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }}
  .m-title {{
    font-size: 11pt;
    font-weight: 900;
    color: #ffffff;
    letter-spacing: -0.02em;
  }}
  .m-tag {{
    background: #e11d48;
    color: #ffffff;
    font-size: 6pt;
    font-weight: 900;
    padding: 1.5px 5px;
    border-radius: 3px;
    text-transform: uppercase;
  }}
  .m-meta {{
    font-size: 6.5pt;
    color: #94a3b8;
    text-align: right;
  }}
  .m-meta strong {{
    color: #38bdf8;
  }}

  /* Banner Pizarra */
  .pizarra-box {{
    background: #f1f5f9;
    border: 1.5px solid #0284c7;
    border-radius: 5px;
    padding: 4px 7px;
    margin-bottom: 4px;
    font-size: 7.2pt;
    color: #1e293b;
    line-height: 1.25;
  }}
  .pizarra-box strong {{
    color: #0369a1;
  }}

  /* Título sección */
  h2 {{
    font-size: 9.2pt;
    font-weight: 900;
    color: #0f172a;
    margin: 3px 0;
    display: flex;
    align-items: center;
    gap: 4px;
    border-left: 4px solid #0284c7;
    padding-left: 5px;
    text-transform: uppercase;
  }}

  /* Tarjeta Móvil Sólida (SIN OVERFLOW HIDDEN) */
  .m-card {{
    border: 1.5px solid #cbd5e1;
    border-radius: 7px;
    background: #ffffff;
    margin-bottom: 5px;
  }}
  .m-card.chest {{ border-left: 6px solid #e11d48; }}
  .m-card.posture {{ border-left: 6px solid #0284c7; }}
  .m-card.glute {{ border-left: 6px solid #10b981; }}
  .m-card.metcon {{ border-left: 6px solid #f59e0b; }}

  .card-row {{
    display: flex;
    padding: 5px 6px;
    gap: 7px;
    align-items: center;
  }}
  .card-thumb {{
    width: 82px;
    height: 70px;
    min-width: 82px;
    position: relative;
  }}
  .card-thumb img {{
    width: 82px;
    height: 70px;
    object-fit: cover;
    display: block;
    border-radius: 4px;
    border: 1px solid #cbd5e1;
  }}
  .card-label-tag {{
    position: absolute;
    top: 2px;
    left: 2px;
    background: #0f172a;
    color: #38bdf8;
    font-size: 5.2pt;
    font-weight: 900;
    padding: 1px 3.5px;
    border-radius: 2px;
  }}

  .card-content {{
    flex: 1;
  }}
  .card-head-row {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2px;
  }}
  .card-name {{
    font-size: 8.8pt;
    font-weight: 900;
    color: #0f172a;
    line-height: 1.15;
  }}

  /* Botón Vídeo Sólido */
  .btn-video {{
    display: inline-flex;
    align-items: center;
    gap: 2px;
    background: #0284c7;
    color: #ffffff !important;
    text-decoration: none;
    font-size: 6.5pt;
    font-weight: 900;
    padding: 2px 6px;
    border-radius: 3px;
    border: 1px solid #0369a1;
  }}
  .btn-video.rose {{ background: #e11d48; border-color: #be123c; }}
  .btn-video.amber {{ background: #d97706; border-color: #b45309; }}

  /* Fila de Métricas Grandes */
  .metrics-strip {{
    display: flex;
    gap: 3.5px;
    flex-wrap: wrap;
    margin: 2px 0;
  }}
  .pill-main {{
    background: #0284c7;
    color: #ffffff;
    font-size: 8.2pt;
    font-weight: 900;
    padding: 1px 5.5px;
    border-radius: 3px;
  }}
  .pill-sub {{
    background: #f1f5f9;
    border: 1px solid #0284c7;
    color: #0369a1;
    font-size: 7.8pt;
    font-weight: 900;
    padding: 0.5px 5px;
    border-radius: 3px;
  }}
  .pill-green {{
    background: #ecfdf5;
    border: 1px solid #10b981;
    color: #047857;
    font-size: 7.2pt;
    font-weight: 800;
    padding: 0.5px 4.5px;
    border-radius: 3px;
  }}

  /* Cues del Fisio */
  .card-footer-cue {{
    background: #f8fafc;
    border-top: 1px solid #e2e8f0;
    border-radius: 0 0 6px 6px;
    padding: 3.5px 6px;
    font-size: 7pt;
    color: #334155;
    line-height: 1.25;
  }}
  .card-footer-cue strong {{
    color: #0f172a;
    font-weight: 800;
  }}
  .tag-foco {{
    color: #b91c1c;
    font-weight: 800;
  }}
  .tag-shield {{
    color: #15803d;
    font-weight: 800;
  }}

  /* Grid Calentamiento */
  .warmup-grid {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4.5px;
    margin-bottom: 4px;
  }}
  .warmup-card {{
    border: 1px solid #cbd5e1;
    border-radius: 5px;
    background: #f8fafc;
    padding: 3.5px;
    display: flex;
    gap: 5px;
    align-items: center;
  }}
  .warmup-img {{
    width: 44px;
    height: 44px;
    min-width: 44px;
  }}
  .warmup-img img {{
    width: 44px;
    height: 44px;
    object-fit: cover;
    display: block;
    border-radius: 3px;
    border: 1px solid #cbd5e1;
  }}
  .warmup-info {{
    flex: 1;
  }}
  .warmup-name {{
    font-size: 7.2pt;
    font-weight: 900;
    color: #0f172a;
    line-height: 1.15;
  }}
  .warmup-meta {{
    font-size: 6.5pt;
    color: #0284c7;
    font-weight: 800;
  }}
  .warmup-vid {{
    font-size: 6pt;
    color: #0284c7;
    font-weight: 900;
    text-decoration: underline;
  }}

  /* EMOM Station (SIN OVERFLOW HIDDEN) */
  .emom-station {{
    display: flex;
    border: 1.5px solid #f59e0b;
    border-radius: 6px;
    background: #ffffff;
    margin-bottom: 4.5px;
  }}
  .emom-badge-col {{
    width: 42px;
    min-width: 42px;
    background: #f59e0b;
    color: #0f172a;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-weight: 900;
    border-radius: 4px 0 0 4px;
  }}
  .emom-station-img {{
    width: 55px;
    height: 52px;
    min-width: 55px;
  }}
  .emom-station-img img {{
    width: 55px;
    height: 52px;
    object-fit: cover;
    display: block;
    border-right: 1px solid #fde68a;
  }}
  .emom-desc-col {{
    flex: 1;
    padding: 3.5px 5.5px;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }}
  .emom-title-bar {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1px;
  }}

  /* Footer Pantalla */
  .screen-bot {{
    border-top: 1px solid #e2e8f0;
    padding-top: 2.5px;
    display: flex;
    justify-content: space-between;
    font-size: 6.2pt;
    color: #94a3b8;
    font-weight: 700;
  }}
</style>
</head>
<body>

<!-- PANTALLA 1: CALENTAMIENTO -->
<div class="screen">
  <div>
    <div class="m-header">
      <div>
        <div class="m-title">ENTRENOAPP · GIMNASIO MÓVIL</div>
        <div style="font-size: 6.2pt; color: #cbd5e1;">Cero zoom · Cero parpadeo · Dani Espinosa</div>
      </div>
      <div class="m-meta">
        <strong>Viernes 27/11</strong> · 50 min<br>
        Suunto: <strong>Enviado al Reloj</strong>
      </div>
    </div>

    <div class="pizarra-box">
      ⚡ <strong>PIZARRA RÁPIDA:</strong><br>
      • <strong>Bloque 1 (15'):</strong> 4 Series en superset (A1+A2+A3+A4). Descanso 60-75s.<br>
      • <strong>Bloque 2 (18'):</strong> Metcon EMOM 16 min (4 vueltas a 4 estaciones).<br>
      • <strong>Descarga (6'):</strong> 3 estiramientos sin forzar tríceps.<br>
      🎯 <em>Foco: Hipertrofia Pecho y Core · Cero fatiga en brazos · Piernas listas para Zuera.</em>
    </div>

    <h2>🟢 1. Calentamiento Dinámico (10 min)</h2>
    <div class="warmup-grid">
      <div class="warmup-card">
        <div class="warmup-img"><img src="{img_bike}" alt="Bike"></div>
        <div class="warmup-info">
          <div class="warmup-name">1. Air Bike Piernas</div>
          <div class="warmup-meta">⏱️ 3 min suave (&lt;60% FC)</div>
        </div>
      </div>
      <div class="warmup-card">
        <div class="warmup-img"><img src="{img_pvc}" alt="PVC"></div>
        <div class="warmup-info">
          <div class="warmup-name">2. Pica de PVC</div>
          <div class="warmup-meta">🔄 10 pases amplios</div>
          <a href="https://www.youtube.com/results?search_query=CrossFit+PVC+Pass+Throughs+movement+demo" target="_blank" class="warmup-vid">▶ Ver Vídeo</a>
        </div>
      </div>
      <div class="warmup-card">
        <div class="warmup-img"><img src="{img_couch}" alt="Couch"></div>
        <div class="warmup-info">
          <div class="warmup-name">3. Couch Stretch</div>
          <div class="warmup-meta">🧘 1' por pierna</div>
          <a href="https://www.youtube.com/results?search_query=How+To+Do+The+Couch+Stretch+Squat+University" target="_blank" class="warmup-vid">▶ Ver Vídeo</a>
        </div>
      </div>
      <div class="warmup-card">
        <div class="warmup-img"><img src="{img_hollow}" alt="Hollow"></div>
        <div class="warmup-info">
          <div class="warmup-name">4. Hollow + Glute</div>
          <div class="warmup-meta">⚡ 2x: 20s + 10 reps</div>
        </div>
      </div>
    </div>
  </div>

  <div class="screen-bot">
    <span>EntrenoApp · Modo Gym View</span>
    <span>Pantalla 1 de 5 · Calentamiento (Desliza hacia abajo)</span>
  </div>
</div>

<!-- PANTALLA 2: BLOQUE 1 (A1 + A2) -->
<div class="screen">
  <div>
    <div class="m-header">
      <div class="m-title">BLOQUE 1: PECHO & ESPALDA</div>
      <span class="m-tag">Fuerza / Hipertrofia</span>
    </div>

    <!-- A1: APERTURAS -->
    <div class="m-card chest">
      <div class="card-row">
        <div class="card-thumb">
          <img src="{img_chest}" alt="Aperturas Pecho">
          <span class="card-label-tag">PECHO</span>
        </div>
        <div class="card-content">
          <div class="card-head-row">
            <span class="card-name">A1. Aperturas Mancuernas</span>
            <a href="https://www.youtube.com/results?search_query=How+To+Do+Dumbbell+Flyes+Correctly+Jeff+Nippard" target="_blank" class="btn-video rose">▶ VÍDEO</a>
          </div>
          <div class="metrics-strip">
            <span class="pill-main">4 SERIES × 10 a 12 REPS</span>
            <span class="pill-sub">10 – 12 kg</span>
            <span class="pill-green">RPE 6.5–7</span>
          </div>
        </div>
      </div>
      <div class="card-footer-cue">
        <span class="tag-foco">🔴 PECTORAL MAYOR:</span> Abre en arco amplio sintiendo estirar el pecho y junta arriba 1s.<br>
        <span class="tag-shield">🛡️ CERO TRÍCEPS:</span> Codos fijos a 15º (no empujes como en press).
      </div>
    </div>

    <!-- A2: REMO -->
    <div class="m-card posture">
      <div class="card-row">
        <div class="card-thumb">
          <img src="{img_row}" alt="Remo Inclinado">
          <span class="card-label-tag">ESPALDA</span>
        </div>
        <div class="card-content">
          <div class="card-head-row">
            <span class="card-name">A2. Remo Banco Inclinado 45º</span>
            <a href="https://www.youtube.com/results?search_query=Chest+Supported+Incline+Dumbbell+Row+Form" target="_blank" class="btn-video">▶ VÍDEO</a>
          </div>
          <div class="metrics-strip">
            <span class="pill-main">4 SERIES × 8 a 10 REPS</span>
            <span class="pill-sub">15 kg / mancuerna</span>
            <span class="pill-green">RPE 7</span>
          </div>
        </div>
      </div>
      <div class="card-footer-cue">
        <span class="tag-foco">🔴 DORSAL ANCHO:</span> Codos hacia las caderas, pausa 1s apretando escápulas.<br>
        <span class="tag-shield">🛡️ CERO LUMBAR:</span> Pecho apoyado en banco; tríceps totalmente relajado.
      </div>
    </div>
  </div>

  <div class="screen-bot">
    <span>EntrenoApp · Modo Gym View</span>
    <span>Pantalla 2 de 5 · A1 Aperturas + A2 Remo Inclinado</span>
  </div>
</div>

<!-- PANTALLA 3: BLOQUE 1 (A3 + A4) -->
<div class="screen">
  <div>
    <div class="m-header">
      <div class="m-title">BLOQUE 1: GLÚTEO & HOMBRO</div>
      <span class="m-tag" style="background:#10b981;">Cadena Posterior</span>
    </div>

    <!-- A3: HIP THRUST -->
    <div class="m-card glute">
      <div class="card-row">
        <div class="card-thumb">
          <img src="{img_thrust}" alt="Hip Thrust">
          <span class="card-label-tag">GLÚTEO</span>
        </div>
        <div class="card-content">
          <div class="card-head-row">
            <span class="card-name">A3. Hip Thrust con Barra</span>
            <a href="https://www.youtube.com/results?search_query=Bret+Contreras+How+to+Hip+Thrust+Perfect+Form" target="_blank" class="btn-video">▶ VÍDEO</a>
          </div>
          <div class="metrics-strip">
            <span class="pill-main">4 SERIES × 10 REPS</span>
            <span class="pill-sub">25 – 30 kg</span>
            <span class="pill-green">RPE 7</span>
          </div>
        </div>
      </div>
      <div class="card-footer-cue">
        <span class="tag-foco">🔴 PROPULSIÓN ZUERA:</span> Empuja con talones, aprieta glúteos 1s arriba. Barbilla al pecho.<br>
        <span class="tag-shield">🛡️ CERO BRAZOS:</span> Tren superior 100% relajado sin fatiga ni impacto.
      </div>
    </div>

    <!-- A4: FACE PULLS -->
    <div class="m-card posture">
      <div class="card-row">
        <div class="card-thumb">
          <img src="{img_face}" alt="Face Pulls">
          <span class="card-label-tag">MANGUITO</span>
        </div>
        <div class="card-content">
          <div class="card-head-row">
            <span class="card-name">A4. Face Pulls Suaves</span>
            <a href="https://www.youtube.com/results?search_query=Face+Pulls+Technique+Jeff+Nippard" target="_blank" class="btn-video">▶ VÍDEO</a>
          </div>
          <div class="metrics-strip">
            <span class="pill-main">4 SERIES × 12 a 15 REPS</span>
            <span class="pill-sub">Polea/Goma Ligera</span>
            <span class="pill-green">RPE 6</span>
          </div>
        </div>
      </div>
      <div class="card-footer-cue">
        <span class="tag-foco">🔴 MANGUITO & DELTOIDES POST.:</span> Tira hacia la frente abriendo codos hacia atrás.<br>
        <span class="tag-shield">🛡️ TERAPIA:</span> Bombeo suave de recuperación para drenar los burpees de ayer.
      </div>
    </div>
  </div>

  <div class="screen-bot">
    <span>EntrenoApp · Modo Gym View</span>
    <span>Pantalla 3 de 5 · A3 Hip Thrust + A4 Face Pulls (Descanso 60-75s)</span>
  </div>
</div>

<!-- PANTALLA 4: METCON EMOM 16' -->
<div class="screen">
  <div>
    <div class="m-header">
      <div class="m-title">METCON EMOM 16 MINUTOS</div>
      <span class="m-tag" style="background:#f59e0b; color:#0f172a;">4 Vueltas</span>
    </div>

    <div style="font-size: 7.2pt; font-weight: 800; color: #475569; margin-bottom: 4px;">
      ⏱️ <strong>RELOJ MINUTO A MINUTO (Z2 Fluido · Cero Overhead):</strong>
    </div>

    <!-- MINUTO 1 -->
    <div class="emom-station">
      <div class="emom-badge-col">
        <span style="font-size: 13pt; line-height: 1;">1</span>
        <span style="font-size: 5pt; text-transform: uppercase;">MIN</span>
      </div>
      <div class="emom-station-img"><img src="{img_bike}" alt="Bike"></div>
      <div class="emom-desc-col">
        <div class="emom-title-bar">
          <span style="font-size: 8.2pt; font-weight: 900; color: #0f172a;">Air Bike o Remo Concept2</span>
          <span style="font-size: 6.8pt; font-weight: 900; color: #0284c7;">Z2 DIÉSEL</span>
        </div>
        <div style="font-size: 7.5pt; font-weight: 900; color: #b45309;">🎯 10 a 12 Calorías (en ~40-45s)</div>
        <div style="font-size: 6.6pt; color: #334155;">👉 <strong>CUE:</strong> Pedalea con las piernas; brazos sueltos como guía.</div>
      </div>
    </div>

    <!-- MINUTO 2 -->
    <div class="emom-station">
      <div class="emom-badge-col">
        <span style="font-size: 13pt; line-height: 1;">2</span>
        <span style="font-size: 5pt; text-transform: uppercase;">MIN</span>
      </div>
      <div class="emom-station-img"><img src="{img_swing}" alt="Swing"></div>
      <div class="emom-desc-col">
        <div class="emom-title-bar">
          <span style="font-size: 8.2pt; font-weight: 900; color: #0f172a;">Russian KB Swings</span>
          <a href="https://www.youtube.com/results?search_query=Squat+University+Kettlebell+Swing+Technique" target="_blank" class="btn-video amber" style="padding:1px 4px; font-size:5.8pt;">▶ VÍDEO</a>
        </div>
        <div style="font-size: 7.5pt; font-weight: 900; color: #b45309;">🎯 12 Reps con 16 kg (al esternón)</div>
        <div style="font-size: 6.6pt; color: #334155;">👉 <strong>CUE:</strong> Latigazo de cadera. Brazos como cuerdas (0 hombro).</div>
      </div>
    </div>

    <!-- MINUTO 3 -->
    <div class="emom-station">
      <div class="emom-badge-col">
        <span style="font-size: 13pt; line-height: 1;">3</span>
        <span style="font-size: 5pt; text-transform: uppercase;">MIN</span>
      </div>
      <div class="emom-station-img"><img src="{img_abmat}" alt="Situps"></div>
      <div class="emom-desc-col">
        <div class="emom-title-bar">
          <span style="font-size: 8.2pt; font-weight: 900; color: #0f172a;">AbMat Sit-ups en Suelo</span>
          <a href="https://www.youtube.com/results?search_query=The+AbMat+Sit-Up+CrossFit+movement+demo" target="_blank" class="btn-video amber" style="padding:1px 4px; font-size:5.8pt;">▶ VÍDEO</a>
        </div>
        <div style="font-size: 7.5pt; font-weight: 900; color: #b45309;">🎯 15 Reps controladas (Pies mariposa)</div>
        <div style="font-size: 6.6pt; color: #334155;">👉 <strong>CUE:</strong> Aislamiento de six-pack y core. Cero tracción en barra.</div>
      </div>
    </div>

    <!-- MINUTO 4 -->
    <div class="emom-station" style="border-color: #10b981;">
      <div class="emom-badge-col" style="background: #10b981; color: #ffffff;">
        <span style="font-size: 13pt; line-height: 1;">4</span>
        <span style="font-size: 5pt; text-transform: uppercase;">MIN</span>
      </div>
      <div class="emom-desc-col" style="padding: 5px 7px;">
        <div style="font-size: 8.5pt; font-weight: 900; color: #047857;">DESCANSO ACTIVO OBLIGATORIO</div>
        <div style="font-size: 7.5pt; font-weight: 900; color: #059669;">⏱️ 60 Segundos completos</div>
        <div style="font-size: 6.8pt; color: #334155;">👉 Camina por el box soltando brazos, bebe agua con sales.</div>
      </div>
    </div>
  </div>

  <div class="screen-bot">
    <span>EntrenoApp · Modo Gym View</span>
    <span>Pantalla 4 de 5 · Metcon EMOM 16 min (4 vueltas)</span>
  </div>
</div>

<!-- PANTALLA 5: FINISHER & DESCARGA -->
<div class="screen">
  <div>
    <div class="m-header">
      <div class="m-title">FINISHER CORE & DESCARGA</div>
      <span class="m-tag" style="background:#8b5cf6;">Terapia 6 min</span>
    </div>

    <!-- Finisher Core -->
    <div style="background: #fffbeb; border: 1.5px solid #f59e0b; border-radius: 6px; padding: 4.5px 7px; margin-bottom: 5px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5px;">
        <strong style="color: #92400e; font-size: 8.2pt;">🔥 FINISHER ESTÉTICO CORE (OPCIONAL · 3 MIN):</strong>
        <span style="background: #fef3c7; color: #b45309; font-size: 6.2pt; font-weight: 900; padding: 1px 4px; border-radius: 2px;">CORE PURO</span>
      </div>
      <div style="font-size: 7.5pt; color: #78350f; font-weight: 800;">
        • 3 Rondas: <strong>25 a 30s Hollow Hold en suelo</strong> (Descanso 30s).<br>
        <span style="font-size: 6.8pt; font-weight: 600; color: #92400e;">Pega lumbares a la colchoneta. Tensión máxima en six-pack y transverso.</span>
      </div>
    </div>

    <h2>🔵 Vuelta a la Calma & Estiramientos (6 min)</h2>
    <div class="warmup-grid" style="grid-template-columns: 1fr 1fr 1fr; gap: 3.5px;">
      <!-- Tríceps -->
      <div class="warmup-card" style="flex-direction: column; text-align: center; padding: 3px;">
        <div class="warmup-img" style="width: 100%; height: 50px;">
          <img src="{img_triceps}" style="width: 100%; height: 50px;" alt="Tríceps">
        </div>
        <div style="font-size: 7.2pt; font-weight: 900; color: #0f172a; margin-top: 2px;">1. Tríceps Nuca</div>
        <div style="font-size: 6.5pt; color: #0284c7; font-weight: 800;">1' por brazo</div>
        <a href="https://www.youtube.com/results?search_query=How+to+stretch+triceps+and+shoulders+after+workout" target="_blank" style="font-size: 6pt; color: #0284c7; text-decoration: underline; font-weight: 800;">▶ Vídeo</a>
      </div>
      <!-- Deltoides -->
      <div class="warmup-card" style="flex-direction: column; text-align: center; padding: 3px;">
        <div class="warmup-img" style="width: 100%; height: 50px;">
          <img src="{img_cross}" style="width: 100%; height: 50px;" alt="Deltoides">
        </div>
        <div style="font-size: 7.2pt; font-weight: 900; color: #0f172a; margin-top: 2px;">2. Deltoides Cruz</div>
        <div style="font-size: 6.5pt; color: #0284c7; font-weight: 800;">1' al pecho</div>
      </div>
      <!-- Paloma -->
      <div class="warmup-card" style="flex-direction: column; text-align: center; padding: 3px;">
        <div class="warmup-img" style="width: 100%; height: 50px;">
          <img src="{img_pigeon}" style="width: 100%; height: 50px;" alt="Paloma">
        </div>
        <div style="font-size: 7.2pt; font-weight: 900; color: #0f172a; margin-top: 2px;">3. Postura Paloma</div>
        <div style="font-size: 6.5pt; color: #0284c7; font-weight: 800;">2' piramidal</div>
        <a href="https://www.youtube.com/results?search_query=Squat+University+Pigeon+Stretch+for+hips" target="_blank" style="font-size: 6pt; color: #0284c7; text-decoration: underline; font-weight: 800;">▶ Vídeo</a>
      </div>
    </div>

    <!-- Nutrición -->
    <div style="margin-top: 5px; background: #f0fdf4; border-left: 3.5px solid #10b981; padding: 3.5px 6px; border-radius: 0 4px 4px 0; font-size: 6.8pt; color: #166534;">
      <strong>🍗 CENA POST-ENTRENO (REPARACIÓN MUSCULAR):</strong><br>
      • Arroz blanco o patata cocida + pechuga de pollo o merluza al horno + AOVE.<br>
      • <em>Sin nueces, avellanas ni almendras (cero frutos secos). Semillas de calabaza seguras.</em>
    </div>
  </div>

  <div class="screen-bot">
    <span>EntrenoApp · Modo Gym View</span>
    <span>Pantalla 5 de 5 · Finisher, Descarga & Nutrición · ¡Listo para Zuera!</span>
  </div>
</div>

</body>
</html>
"""

# Reemplazos vectoriales limpios para eliminar fuentes Type3 de Segoe UI Emoji
# (Responsables del 100% de los /SMask y /Pattern procedurales en Chromium Skia)
svg_play = '<svg viewBox="0 0 24 24" width="8" height="8" fill="#ffffff" style="vertical-align:middle;margin-right:2px;"><path d="M8 5v14l11-7z"/></svg>'
svg_clock = '<svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor" style="vertical-align:middle;margin-right:2px;"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.2 3.1.8-1.3-4.5-2.7V7z"/></svg>'

emoji_replacements = {
    "🟢": '<span style="color:#10b981;font-size:9pt;font-weight:900;">●</span>',
    "🔵": '<span style="color:#0284c7;font-size:9pt;font-weight:900;">●</span>',
    "🔴": '<span style="color:#e11d48;font-size:9pt;font-weight:900;">●</span>',
    "⚡": '<span style="color:#f59e0b;font-size:9pt;font-weight:900;">▲</span>',
    "🛡️": '<span style="color:#10b981;font-weight:900;font-size:7pt;">[ESCUDO FISIO]</span>',
    "🛡": '<span style="color:#10b981;font-weight:900;font-size:7pt;">[ESCUDO FISIO]</span>',
    "🎯": '<span style="color:#e11d48;font-weight:900;font-size:7pt;">[OBJETIVO]</span>',
    "🔥": '<span style="color:#e11d48;font-weight:900;font-size:7pt;">[METCON]</span>',
    "👉": '<span style="color:#0284c7;font-weight:900;">→</span>',
    "🔄": '<span style="color:#0284c7;font-weight:900;">↻</span>',
    "🍗": '<span style="color:#0284c7;font-weight:900;font-size:7pt;">[NUTRICIÓN]</span>',
    "🧘": '<span style="color:#10b981;font-weight:900;font-size:7pt;">[DESCARGA]</span>',
    "⏱️": svg_clock,
    "⏱": svg_clock,
    "▶": svg_play,
    "&#9654;": svg_play
}

for k, v in emoji_replacements.items():
    html_content = html_content.replace(k, v)

with open(temp_html, "w", encoding="utf-8") as f:
    f.write(html_content)

chrome_path = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
cmd = [
    chrome_path,
    "--headless=new",
    "--disable-gpu",
    "--no-pdf-header-footer",
    f"--print-to-pdf={temp_raw_pdf}",
    temp_html
]

print("Renderizando HTML a PDF con Chrome headless=new...")
subprocess.run(cmd, check=True)

print("Procesando y saneando con PyMuPDF...")
doc = fitz.open(temp_raw_pdf)
print(f"Páginas renderizadas: {len(doc)}")

# Guardar de forma limpia y desfragmentada
doc.save(output_pdf_desktop, garbage=4, deflate=True, clean=True)
doc.close()

# Copiar a public y root
with open(output_pdf_desktop, "rb") as src:
    buf = src.read()

with open(output_pdf_public, "wb") as dst:
    dst.write(buf)

with open(output_pdf_root, "wb") as dst:
    dst.write(buf)

final_size_kb = len(buf) / 1024
print(f"PDF generado y saneado exitosamente: {final_size_kb:.1f} KB")

# Verificar SMasks finales
check_doc = fitz.open(output_pdf_desktop)
smasks = [x for x in range(1, check_doc.xref_length()) if '/SMask' in check_doc.xref_object(x)]
print(f"SMasks resultantes: {len(smasks)} (Objetivo: 0)")
patterns = [x for x in range(1, check_doc.xref_length()) if check_doc.xref_get_key(x, 'Type')[1] == '/Pattern']
print(f"Patterns resultantes: {len(patterns)} (Objetivo: 0)")
links_count = sum(len(p.get_links()) for p in check_doc)
print(f"Enlaces interactivos verificados: {links_count}")
print(f"Total XRefs: {check_doc.xref_length()}")
check_doc.close()

# Limpiar temporales
if os.path.exists(temp_html):
    os.remove(temp_html)
if os.path.exists(temp_raw_pdf):
    os.remove(temp_raw_pdf)

print("Proceso completado con éxito.")
