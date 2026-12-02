import sqlite3

planned_code = 'CrossFit Open Box · "Zero Impact y Descarga de Brazos" (Kettlebell Swing + Hip Thrust + AbMat EMOM)'
duration_min = 50.0
rpe = 6.5

notes = '''CROSSFIT OPEN BOX · "ZERO IMPACT Y DESCARGA DE BRAZOS" (Compensación Escapular + Cadena Posterior · 50 min · RPE 6.5):
- 🟢 Calentamiento y Movilidad Dinámica (10 min):
  • 3 min Ergonómetro suave (Air Bike pedaleando con piernas o Remo suave a ritmo regenerativo < 60% FC).
  • 10 Dislocaciones muy suaves con pica de PVC (agarre amplio para abrir pecho sin forzar).
  • Couch stretch (apertura de psoas y cuádriceps en pared) 1 min por pierna tras los wall balls de ayer.
  • 2 rondas de activación sin brazos: 20s Hollow hold + 20s Glute bridge en suelo + 10 Monster walks con minibanda.
- ⚡ Bloque 1 — Fuerza Compensatoria y Postura (15 min):
  • Formato: Superset compensatorio y descompresivo (Cada 3:00 min x 4 series · RPE 6-6.5):
    - A1. Face Pulls suaves con Banda Elástica o Polea muy ligera: 12 a 15 reps controladas (enfoque en rotadores externos y deltoides posterior, bombeo suave sin forzar tríceps ni trapecios).
    - A2. Remo con Mancuernas en Banco Inclinado (apoyo esternal a 45º): 8 a 10 reps con 15 kg (tracción dorsal pura con bíceps; cero tríceps y cero tensión en la zona lumbar).
    - A3. Hip Thrust con Barra o Mancuerna pesada: 10 reps con 25-30 kg y 1s de pausa isométrica arriba (activación concéntrica de glúteo mayor, preparando la zancada de Zuera sin impacto).
    - Descanso: 60-90 segundos entre series.
  • Criterio Fisioterapeuta: Cero empujes verticales ni extensiones de tríceps. Permite descansar los tríceps y deltoides anteriores inflamados por los 130 wall balls y burpees de ayer.
- ⚡ Bloque 2 — Metcon EMOM 16 min "Desagüe Aeróbico & Cero Overhead" (18 min):
  • Formato: EMOM 16 minutos (4 rondas de 4 estaciones · Ritmo regenerativo Z2, RPE 6):
    - Minuto 1: 10 a 12 Calorías Air Bike (empujando suave con piernas) o Remo Concept2 relajado.
    - Minuto 2: 12 Kettlebell Swings Rusos (16 kg a la altura del pecho/esternón). *Sustituye al DB Snatch:* Cero empuje de brazos; la potencia sale 100% del latigazo de cadera y glúteo.
    - Minuto 3: 12 a 15 Sit-ups controlados en AbMat (descarga total de brazos y hombros; trabajo exclusivo de pared abdominal anterior).
    - Minuto 4: Descanso activo (caminar por el box, soltar brazos y respiración nasal).
  • Criterio Fisioterapeuta: Eliminado el bloqueo overhead del snatch. Cero impacto articular y cero estrés en tríceps. Drenaje activo de piernas y activación de glúteos para el fin de semana.
- 🔵 Vuelta a la Calma y Terapia Miofascial (7 min):
  • Estiramiento suave de tríceps tras nuca (1 min por brazo sin rebotes).
  • Estiramiento de deltoides posterior cruzando el brazo al pecho (1 min por brazo).
  • 2 min Postura de la paloma en suelo por pierna (glúteo y piramidal).
  • 2 min Piernas elevadas en cajón con respiración diafragmática 4-7-8.
- Qué se trabaja hoy:
  • Músculos principales: Glúteo mayor, isquiosurales, dorsal ancho, core anterior y rotadores externos.
  • Músculos protegidos / descargados: Tríceps, deltoides anterior, pectoral y articulación acromioclavicular (cero empuje).
  • Estímulo fisiológico: Activación neuromuscular de cadena posterior + Recirculación aeróbica regenerativa (Z2).
  • Pacing y Criterio Fisio: RPE 6-6.5. Si notas cualquier molestia en el hombro, baja los face pulls a banda elástica ultra suave. El objetivo de hoy es soltar el cuerpo para volar el domingo en Zuera.
- Estrategia Nutrición:
  • Merienda pre-entreno: 2 tortitas de arroz o maíz con miel o membrillo + agua. Cero frutos secos.
  • Cena post-entreno: Plato equilibrado de carbohidratos limpios (arroz o patata cocida) con proteína magra (pollo o pescado blanco) para reparar fibras. Cero frutos secos.
- Enfoque Psicológico y Tip Mental: Inteligencia Táctica: Escuchar las señales del cuerpo tras una sesión brutal como la de ayer es la diferencia entre progresar o lesionarse. Hoy saldrás con los hombros relajados y la musculatura reseteada.'''

for path in ['data/entrenoapp.db', 'seed/entrenoapp.db']:
    con = sqlite3.connect(path)
    cur = con.cursor()
    cur.execute('''
        UPDATE sessions 
        SET planned_code = ?, duration_min = ?, rpe = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
        WHERE date = '2026-11-27'
    ''', (planned_code, duration_min, rpe, notes))
    con.commit()
    print(f'Updated {path}: {cur.rowcount} row(s)')
    con.close()
