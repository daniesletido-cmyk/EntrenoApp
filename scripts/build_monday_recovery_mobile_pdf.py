import os
import subprocess
import fitz
import base64

cwd = os.path.abspath(os.path.dirname(__file__))
project_root = os.path.abspath(os.path.join(cwd, ".."))

output_pdf_desktop = r"C:\Users\danie\Desktop\CROSSFIT_OPENBOX_RECUPERACION_LUNES_DANI.pdf"
output_pdf_public = os.path.join(project_root, "public", "CROSSFIT_OPENBOX_RECUPERACION_LUNES_DANI.pdf")
output_pdf_root = os.path.join(project_root, "CROSSFIT_OPENBOX_RECUPERACION_LUNES_DANI.pdf")
temp_html = os.path.join(project_root, "temp_monday_solid_mobile.html")
temp_raw_pdf = os.path.join(project_root, "temp_monday_raw_mobile.pdf")

opt_dir = r"C:\Users\danie\.gemini\antigravity\brain\14a73e55-9808-4ae9-8af3-5331ec3e5471\optimized_mobile"

def get_base64_img(filename):
    p = os.path.join(opt_dir, filename)
    if not os.path.exists(p):
        print(f"Warning: image {p} not found")
        return ""
    with open(p, "rb") as f:
        data = f.read()
    return f"data:image/jpeg;base64,{base64.b64encode(data).decode('utf-8')}"

img_catcow = get_base64_img("cat_cow_mobility_stretch_1795951247346.jpg")
img_pvc = get_base64_img("pvc_pass_throughs_mobility_1795771487067.jpg")
img_db_bench = get_base64_img("dumbbell_chest_flyes_bench_1795771536696.jpg")
img_db_row = get_base64_img("ring_rows_crossfit_1796037926417.jpg")
img_dips = get_base64_img("parallel_bar_dips_exercise_1795951256316.jpg")
img_t2b = get_base64_img("hanging_knee_raises_1795715307066.jpg")
img_bike = get_base64_img("air_bike_sprint_1795715279557.jpg")
img_rower = get_base64_img("concept2_rower_cardio_1795951265562.jpg")
img_foam = get_base64_img("foam_roller_calves_quads_1795951274069.jpg")
img_couch = get_base64_img("couch_stretch_mobility_1795715342732.jpg")
img_pigeon = get_base64_img("pigeon_stretch_hip_mobility_1795771494269.jpg")

svg_play = '<svg viewBox="0 0 24 24" width="8" height="8" fill="#ffffff" style="vertical-align:middle;margin-right:2px;"><path d="M8 5v14l11-7z"/></svg>'
svg_clock = '<svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor" style="vertical-align:middle;margin-right:2px;"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.2 3.1.8-1.3-4.5-2.7V7z"/></svg>'

html_content = f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>CrossFit Open Box · Recuperación Activa, Pecho & Movilidad · Dani Espinosa</title>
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
    background: #0284c7;
    color: #ffffff;
    font-size: 6pt;
    font-weight: 900;
    padding: 1.5px 5px;
    border-radius: 3px;
    text-transform: uppercase;
  }}
  .m-tag.rose {{ background: #e11d48; }}
  .m-tag.green {{ background: #10b981; }}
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

  /* Tarjeta Móvil Sólida */
  .m-card {{
    border: 1.5px solid #cbd5e1;
    border-radius: 7px;
    background: #ffffff;
    margin-bottom: 5px;
  }}
  .m-card.chest {{ border-left: 6px solid #e11d48; }}
  .m-card.back {{ border-left: 6px solid #0284c7; }}
  .m-card.core {{ border-left: 6px solid #10b981; }}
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
  .pill-main.rose {{ background: #e11d48; }}
  .pill-main.amber {{ background: #d97706; }}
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
  .warmup-text {{
    flex: 1;
  }}
  .warmup-title {{
    font-size: 7.5pt;
    font-weight: 900;
    color: #0f172a;
    line-height: 1.1;
  }}
  .warmup-desc {{
    font-size: 6.2pt;
    color: #475569;
    line-height: 1.15;
  }}

  /* EMOM Box */
  .emom-container {{
    border: 1.5px solid #d97706;
    border-radius: 7px;
    background: #ffffff;
    margin-bottom: 4px;
  }}
  .emom-header {{
    background: #d97706;
    color: #ffffff;
    padding: 3px 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 900;
    font-size: 8.2pt;
  }}
  .emom-station {{
    display: flex;
    border-bottom: 1px solid #fde68a;
    padding: 4px 6px;
    gap: 6px;
    align-items: center;
  }}
  .emom-station:last-child {{
    border-bottom: none;
  }}
  .emom-min-badge {{
    background: #0f172a;
    color: #fef08a;
    font-size: 7.2pt;
    font-weight: 900;
    padding: 2.5px 5px;
    border-radius: 3px;
    white-space: nowrap;
  }}
  .emom-thumb {{
    width: 52px;
    height: 46px;
    min-width: 52px;
  }}
  .emom-thumb img {{
    width: 52px;
    height: 46px;
    object-fit: cover;
    display: block;
    border-radius: 3px;
    border: 1px solid #cbd5e1;
  }}

  /* Footer Pagina */
  .m-footer {{
    background: #0f172a;
    color: #94a3b8;
    padding: 3px 8px;
    border-radius: 4px;
    font-size: 6.2pt;
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: auto;
  }}
</style>
</head>
<body>

<!-- PANTALLA 1: PIZARRA & CALENTAMIENTO -->
<div class="screen">
  <div>
    <div class="m-header">
      <div>
        <div class="m-title">OPEN BOX · RECUPERACIÓN & CORE</div>
        <div style="font-size: 6.8pt; color: #38bdf8; font-weight: 700;">Lunes 30 Nov 2026 · Semana 13 Maratón Madrid</div>
      </div>
      <div style="text-align: right;">
        <span class="m-tag green">RECUPERACIÓN ACTIVA</span>
        <div class="m-meta" style="margin-top: 2px;">Duración: <strong>~45 min</strong> · RPE: <strong>3-4</strong></div>
      </div>
    </div>

    <div class="pizarra-box">
      <strong>ESTRATEGIA DEL FISIO:</strong> Cero impacto en piernas tras la tirada de 14.5k de ayer. Drenaje linfático y bombeo sin impacto articular. Ganancia muscular de <strong>pectoral y core</strong> sin fatiga neuromuscular para las cuestas del miércoles.
    </div>

    <h2><span style="color:#10b981;font-size:9pt;font-weight:900;">●</span> Calentamiento & Movilidad (10 min)</h2>

    <div class="warmup-grid">
      <!-- Cat-Cow -->
      <div class="warmup-card">
        <div class="warmup-img">
          <img src="{img_catcow}" alt="Cat-Cow">
        </div>
        <div class="warmup-text">
          <div class="warmup-title">Cat-Cow en Suelo</div>
          <div class="warmup-desc">2x10 repeticiones lentas. Sincroniza arqueo y flexión dorsal con respiración profunda.</div>
          <a href="https://www.youtube.com/watch?v=w_UK4k1N1wI" class="btn-video" style="margin-top:2px;" target="_blank">{svg_play}Vídeo</a>
        </div>
      </div>

      <!-- PVC Pass-Throughs -->
      <div class="warmup-card">
        <div class="warmup-img">
          <img src="{img_pvc}" alt="PVC Pass-Throughs">
        </div>
        <div class="warmup-text">
          <div class="warmup-title">PVC Pass-Throughs</div>
          <div class="warmup-desc">2x10 dislocaciones con pica. Agarre amplio sin doblar codos. Abre pectoral y deltoides.</div>
          <a href="https://www.youtube.com/watch?v=33P5AI27eiU" class="btn-video" style="margin-top:2px;" target="_blank">{svg_play}Vídeo</a>
        </div>
      </div>
    </div>

    <div style="border: 1px solid #cbd5e1; border-radius: 5px; background: #f8fafc; padding: 4px 7px; margin-bottom: 4px; font-size: 7.2pt;">
      <strong>Activación Previa (3 min Ergómetro Suave):</strong> 3 minutos de Remo o Air Bike muy suave (<120 lpm). Cadencia ágil sin resistencia alta, solo para elevar la temperatura corporal y fluidificar el líquido sinovial.
    </div>

    <div style="border: 1px solid #cbd5e1; border-radius: 5px; background: #f8fafc; padding: 4px 7px; margin-bottom: 4px; font-size: 7.2pt;">
      <strong>Hollow Body Rock (2 x 30"):</strong> Lumbares pegadas al suelo, costillas abajo y brazos extendidos. Activa el transverso profundo y protege la columna.
    </div>
  </div>

  <div class="m-footer">
    <span>EntrenoApp · Modo Gym View</span>
    <span>Pantalla 1 de 5 · Pizarra & Calentamiento</span>
  </div>
</div>

<!-- PANTALLA 2: BLOQUE 1 FUERZA - PECHO & ESPALDA -->
<div class="screen">
  <div>
    <div class="m-header">
      <div>
        <div class="m-title">BLOQUE 1 · HIPERTROFIA TREN SUPERIOR</div>
        <div style="font-size: 6.8pt; color: #38bdf8; font-weight: 700;">Superserie A · Pecho & Tracción Dorsal</div>
      </div>
      <div style="text-align: right;">
        <span class="m-tag rose">HIPERTROFIA PECHO</span>
        <div class="m-meta" style="margin-top: 2px;">Cero Piernas · RPE <strong>5-6</strong></div>
      </div>
    </div>

    <h2><span style="color:#e11d48;font-size:9pt;font-weight:900;">●</span> Ejercicio 1A: Press de Banca Plano con Mancuernas</h2>

    <div class="m-card chest">
      <div class="card-row">
        <div class="card-thumb">
          <img src="{img_db_bench}" alt="Press Banca Mancuernas">
          <div class="card-label-tag">PECHO</div>
        </div>
        <div class="card-content">
          <div class="card-head-row">
            <span class="card-name">Press Plano con Mancuernas</span>
            <a href="https://www.youtube.com/watch?v=VmB1G1K7v94" class="btn-video rose" target="_blank">{svg_play}Técnica</a>
          </div>
          <div class="metrics-strip">
            <span class="pill-main rose">4 SERIES x 10-12 REPS</span>
            <span class="pill-sub">Tempo 3-0-1-0</span>
            <span class="pill-green">Desc. 60"</span>
          </div>
          <div style="font-size: 6.8pt; color: #475569;">
            <strong style="color:#0f172a;">Carga:</strong> Moderada (mancuernas con las que queden 2-3 reps en reserva). Baja en 3 segundos buscando máxima apertura de fibras pectorales.
          </div>
        </div>
      </div>
      <div class="card-footer-cue">
        <span class="tag-shield">[FISIO CUE]</span> Retracción escapular activa en el banco. No rebotes abajo; siente la tensión pura en el pecho y bloquea firme arriba sin hiperextender codos.
      </div>
    </div>

    <h2><span style="color:#0284c7;font-size:9pt;font-weight:900;">●</span> Ejercicio 1B: Remo en Anillas (Ring Rows)</h2>

    <div class="m-card back">
      <div class="card-row">
        <div class="card-thumb">
          <img src="{img_db_row}" alt="Remo en Anillas Ring Rows">
          <div class="card-label-tag">ESPALDA</div>
        </div>
        <div class="card-content">
          <div class="card-head-row">
            <span class="card-name">Remo en Anillas (Ring Rows)</span>
            <a href="https://www.youtube.com/watch?v=xhlRe1bA1oE" class="btn-video" target="_blank">{svg_play}Técnica</a>
          </div>
          <div class="metrics-strip">
            <span class="pill-main">4 SERIES x 12-15 REPS</span>
            <span class="pill-sub">Pausa 1" Arriba</span>
            <span class="pill-green">Desc. 60"</span>
          </div>
          <div style="font-size: 6.8pt; color: #475569;">
            <strong style="color:#0f172a;">Ejecución:</strong> Cuerpo en plancha inclinada (cuanto más horizontal, más intenso). Tira de las anillas hacia el pecho manteniendo los codos pegados al costado.
          </div>
        </div>
      </div>
      <div class="card-footer-cue">
        <span class="tag-shield">[POSTURA]</span> Mantén glúteos y abdomen firmes para que la cadera no caiga. Cero carga lumbar y tracción escapular limpia para compensar el pecho.
      </div>
    </div>
  </div>

  <div class="m-footer">
    <span>EntrenoApp · Modo Gym View</span>
    <span>Pantalla 2 de 5 · Fuerza Pecho & Espalda</span>
  </div>
</div>

<!-- PANTALLA 3: BLOQUE 1 FUERZA - FONDOS & CORE -->
<div class="screen">
  <div>
    <div class="m-header">
      <div>
        <div class="m-title">BLOQUE 1 · HIPERTROFIA PECHO & CORE</div>
        <div style="font-size: 6.8pt; color: #38bdf8; font-weight: 700;">Superserie B · Fondos / Flexiones & Abdomen Puro</div>
      </div>
      <div style="text-align: right;">
        <span class="m-tag green">CORE BLINDADO</span>
        <div class="m-meta" style="margin-top: 2px;">RPE <strong>5-6</strong></div>
      </div>
    </div>

    <h2><span style="color:#e11d48;font-size:9pt;font-weight:900;">●</span> Ejercicio 2A: Fondos en Paralelas (o Flexiones con Déficit)</h2>

    <div class="m-card chest">
      <div class="card-row">
        <div class="card-thumb">
          <img src="{img_dips}" alt="Fondos en Paralelas">
          <div class="card-label-tag">PECHO/TRÍCEPS</div>
        </div>
        <div class="card-content">
          <div class="card-head-row">
            <span class="card-name">Dips / Fondos en Paralelas</span>
            <a href="https://www.youtube.com/watch?v=2z8JmcrW-As" class="btn-video rose" target="_blank">{svg_play}Técnica</a>
          </div>
          <div class="metrics-strip">
            <span class="pill-main rose">3 SERIES x 8-10 REPS</span>
            <span class="pill-sub">Inclinación Leve</span>
            <span class="pill-green">Desc. 60"</span>
          </div>
          <div style="font-size: 6.8pt; color: #475569;">
            <strong style="color:#0f172a;">Opción Escala:</strong> Flexiones con manos sobre discos para ganar recorrido y estiramiento del pectoral. Inclina el torso 15º hacia delante para enfatizar pecho.
          </div>
        </div>
      </div>
      <div class="card-footer-cue">
        <span class="tag-shield">[PROTECCIÓN HOMBRO]</span> Baja solo hasta 90º en el codo. Evita que los hombros se adelanten. Empuje sólido y controlado.
      </div>
    </div>

    <h2><span style="color:#10b981;font-size:9pt;font-weight:900;">●</span> Ejercicio 2B: Toes-To-Bar Estrictos o Hanging Knee Raises</h2>

    <div class="m-card core">
      <div class="card-row">
        <div class="card-thumb">
          <img src="{img_t2b}" alt="Toes-To-Bar / Hanging Knee Raises">
          <div class="card-label-tag">ABDOMINALES</div>
        </div>
        <div class="card-content">
          <div class="card-head-row">
            <span class="card-name">Toes-To-Bar Estrictos</span>
            <a href="https://www.youtube.com/watch?v=_03pCKvd4oo" class="btn-video" style="background:#10b981;border-color:#059669;" target="_blank">{svg_play}Técnica</a>
          </div>
          <div class="metrics-strip">
            <span class="pill-main" style="background:#10b981;">3 SERIES x 8-10 REPS</span>
            <span class="pill-sub">Cero Kipping</span>
            <span class="pill-green">Desc. 60"</span>
          </div>
          <div style="font-size: 6.8pt; color: #475569;">
            <strong style="color:#0f172a;">Foco Abdomen:</strong> Prohibido el balanceo (kipping). Sube las rodillas o puntas contrayendo el recto anterior y retroversión pélvica. Baja lento.
          </div>
        </div>
      </div>
      <div class="card-footer-cue">
        <span class="tag-shield">[BENEFICIO RUNNING]</span> Fortalece la pared abdominal profunda, sosteniendo la pelvis neutra durante los kilómetros finales del Maratón.
      </div>
    </div>
  </div>

  <div class="m-footer">
    <span>EntrenoApp · Modo Gym View</span>
    <span>Pantalla 3 de 5 · Fondos en Paralelas & Core Puro</span>
  </div>
</div>

<!-- PANTALLA 4: BLOQUE 2 FLUJO REGENERATIVO EMOM 10' -->
<div class="screen">
  <div>
    <div class="m-header">
      <div>
        <div class="m-title">BLOQUE 2 · DRENAJE LINFÁTICO (EMOM 10')</div>
        <div style="font-size: 6.8pt; color: #fde047; font-weight: 700;">Bomba Muscular Regenerativa · Cero Impacto Articular</div>
      </div>
      <div style="text-align: right;">
        <span class="m-tag" style="background:#f59e0b;">ZONA AERÓBICA R0</span>
        <div class="m-meta" style="margin-top: 2px;">{svg_clock} 10 MIN · RPE <strong>3</strong></div>
      </div>
    </div>

    <div class="emom-container">
      <div class="emom-header">
        <span>FORMATO EMOM: 10 MINUTOS (5 RONDAS ALTERNAS)</span>
        <span style="font-size: 7pt; font-weight: 800; background: #0f172a; padding: 1.5px 5px; border-radius: 3px;">RITMO FLUIDO</span>
      </div>

      <!-- Estación 1: Air Bike -->
      <div class="emom-station">
        <div class="emom-min-badge">MIN IMPARES<br>(1, 3, 5, 7, 9)</div>
        <div class="emom-thumb">
          <img src="{img_bike}" alt="Air Bike">
        </div>
        <div style="flex:1;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="font-size:8.2pt; color:#0f172a;">45" AIR BIKE SUAVE</strong>
            <a href="https://www.youtube.com/watch?v=iFjK7X2v-5U" class="btn-video amber" target="_blank">{svg_play}Vídeo</a>
          </div>
          <div style="font-size:6.8pt; color:#475569; margin-top:1px;">
            Cadencia continua y relajada (50-55 RPM). Respiración nasal cómoda. El pedaleo sin freno drena cuádriceps cargados.
          </div>
        </div>
      </div>

      <!-- Estación 2: Remo Concept2 -->
      <div class="emom-station">
        <div class="emom-min-badge">MIN PARES<br>(2, 4, 6, 8, 10)</div>
        <div class="emom-thumb">
          <img src="{img_rower}" alt="Remo Concept2">
        </div>
        <div style="flex:1;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="font-size:8.2pt; color:#0f172a;">45" REMO CONCEPT2 SUAVE</strong>
            <a href="https://www.youtube.com/watch?v=H0AMtUX0Yng" class="btn-video amber" target="_blank">{svg_play}Vídeo</a>
          </div>
          <div style="font-size:6.8pt; color:#475569; margin-top:1px;">
            Damper al 3-4 (resistencia ligera). Pase largo y fluido de piernas y brazos. Foco en retorno suave y soltura de gemelos.
          </div>
        </div>
      </div>
    </div>

    <div style="border: 1px solid #cbd5e1; border-radius: 5px; background: #f8fafc; padding: 4.5px 7px; margin-top: 4px; font-size: 7.2pt; line-height: 1.25;">
      <strong>OBJETIVO FISIOLÓGICO:</strong> No busques quemar calorías ni subir de pulsaciones (>130 lpm). El único propósito de estos 10 minutos es bombear sangre oxigenada a los tejidos y facilitar la eliminación del lactato residual de ayer.
    </div>
  </div>

  <div class="m-footer">
    <span>EntrenoApp · Modo Gym View</span>
    <span>Pantalla 4 de 5 · Drenaje Ergométrico EMOM 10'</span>
  </div>
</div>

<!-- PANTALLA 5: BLOQUE 3 DESCARGA MIOFASCIAL & NUTRICIÓN -->
<div class="screen">
  <div>
    <div class="m-header">
      <div>
        <div class="m-title">BLOQUE 3 · DESCARGA MIOFASCIAL & NUTRICIÓN</div>
        <div style="font-size: 6.8pt; color: #38bdf8; font-weight: 700;">Regeneración Muscular de Piernas · Cero Frutos Secos</div>
      </div>
      <div style="text-align: right;">
        <span class="m-tag green">RECUPERACIÓN TOTAL</span>
        <div class="m-meta" style="margin-top: 2px;">{svg_clock} 10 MIN · RPE <strong>1-2</strong></div>
      </div>
    </div>

    <h2><span style="color:#10b981;font-size:9pt;font-weight:900;">●</span> Descarga con Foam Roller & Estiramientos</h2>

    <div class="warmup-grid">
      <!-- Foam Roller -->
      <div class="warmup-card">
        <div class="warmup-img">
          <img src="{img_foam}" alt="Foam Roller">
        </div>
        <div class="warmup-text">
          <div class="warmup-title">Foam Roller Gemelos & Cuádriceps</div>
          <div class="warmup-desc">2 min por grupo muscular. Desplazamiento lento de abajo a arriba buscando puntos de tensión.</div>
          <a href="https://www.youtube.com/watch?v=hB9v9vYk2aQ" class="btn-video" style="margin-top:2px;" target="_blank">{svg_play}Vídeo</a>
        </div>
      </div>

      <!-- Couch Stretch -->
      <div class="warmup-card">
        <div class="warmup-img">
          <img src="{img_couch}" alt="Couch Stretch">
        </div>
        <div class="warmup-text">
          <div class="warmup-title">Couch Stretch (Psoas)</div>
          <div class="warmup-desc">90 seg por pierna contra la pared. Glúteo apretado para abrir flexores de cadera acortados.</div>
          <a href="https://www.youtube.com/watch?v=d_kF1Yp6PGE" class="btn-video" style="margin-top:2px;" target="_blank">{svg_play}Vídeo</a>
        </div>
      </div>
    </div>

    <!-- Pigeon Stretch -->
    <div style="border: 1px solid #cbd5e1; border-radius: 5px; background: #f8fafc; padding: 4px 6px; display: flex; gap: 6px; align-items: center; margin-bottom: 4px;">
      <div style="width: 44px; height: 44px; min-width: 44px;">
        <img src="{img_pigeon}" alt="Pigeon Stretch" style="width: 44px; height: 44px; object-fit: cover; display: block; border-radius: 3px; border: 1px solid #cbd5e1;">
      </div>
      <div style="flex:1;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong style="font-size:7.5pt; color:#0f172a;">Pigeon Stretch en Suelo (Glúteo & Piramidal)</strong>
          <a href="https://www.youtube.com/watch?v=0_zvy_jB3u4" class="btn-video" target="_blank">{svg_play}Vídeo</a>
        </div>
        <div style="font-size:6.2pt; color:#475569; line-height:1.15;">
          90 seg por pierna. Apoya la espinilla en 45º-90º y deja caer el peso de la pelvis sin forzar la rodilla. Alivia la presión ciática.
        </div>
      </div>
    </div>

    <!-- Pauta Nutricional -->
    <div style="border: 1.5px solid #0284c7; border-radius: 5px; background: #f0f9ff; padding: 4.5px 7px; margin-top: 2px;">
      <div style="font-size: 7.2pt; font-weight: 900; color: #0369a1; margin-bottom: 2px;">
        PAUTA NUTRICIONAL & RECUPERACIÓN (SEGURO PARA ALERGIAS):
      </div>
      <div style="font-size: 6.8pt; color: #0c4a6e; line-height: 1.25;">
        • <strong>Hidratación</strong>: 500ml de agua con pizca de sal marina o electrolitos al terminar.<br>
        • <strong>Post-Entreno</strong>: 1 yogur proteico bajo en grasa (o batido de proteína limpia) + 2 tortitas de maíz con pavo. Aporte de 25-30g de proteína limpia para síntesis muscular del pecho.<br>
        • <strong>RESTRICCIÓN MÉDICA VITAL</strong>: Cero nueces, avellanas, almendras o trazas. Usar semillas seguras (pipas de calabaza, chía, sésamo) y aceite de oliva virgen extra.
      </div>
    </div>
  </div>

  <div class="m-footer">
    <span>EntrenoApp · Modo Gym View</span>
    <span>Pantalla 5 de 5 · Descarga, Movilidad & Nutrición · ¡Listo para el Box mañana!</span>
  </div>
</div>

</body>
</html>
"""

# Reemplazar emojis o símbolos que activen Segoe UI Emoji Type3 fonts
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
