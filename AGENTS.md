<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# REGLAS INMUTABLES DEL PROYECTO ENTRENOAPP (DANIEL ESPINOSA)

Estas reglas tienen prioridad absoluta en cualquier tarea, modificación o generación de código en este repositorio.

---

## 1. REGLA DE ORO DE LOS ENTRENAMIENTOS DE CARRERA (RUNNING)

1. **La distancia indicada en el título o código del entrenamiento (ej. 12 km, 14 km, 8 km) es SIEMPRE la PARTE PRINCIPAL (Trabajo Clave)**:
   - **PROHIBIDO** restar el calentamiento ni la vuelta a la calma de esa distancia. Si la sesión es de "12 km", la **Parte Principal son 12.0 km íntegros**.
   - El **volumen total de la sesión** en la base de datos (`distance_km`) y en la interfaz es siempre:
     $$\text{Total Sesión} = \text{Calentamiento (1.0-1.5 km)} + \text{Parte Principal (ej. 12.0 km)} + \text{Vuelta a la Calma (1.0 km)} = 14.5 \text{ km}$$
2. **Estructura tripartita obligatoria**:
   Toda sesión de running debe presentar de manera clara e individual los 3 bloques en notas y en la UI:
   - 🟢 **Calentamiento**: 1.0 - 1.5 km (~6-9 min) a ritmo **5:45 - 5:30 min/km (Zona R0 suave)** + activación dinámica/movilidad.
   - ⚡ **Parte Principal**: Kilometraje clave íntegro con el ritmo objetivo exacto de la sesión.
   - 🔵 **Vuelta a la Calma**: 1.0 km (~6 min) a ritmo **> 6:00 min/km (Trote muy suave / Caminata)** + estiramientos completos.
3. **Zonas de Ritmo Fisiológicas (VAM de Dani: 3:59 min/km · 15.06 km/h)**:
   - **R0 (Regenerativo / Calentamiento)**: `> 5:25 - 5:45 min/km` (FC < 140 lpm)
   - **R1 (Base Aeróbica / Rodaje Continuo)**: `5:25 - 4:59 min/km` (RPE 4-5)
   - **R5 (Tirada Larga Zuera)**: `5:25 - 5:10 min/km` con los últimos 3-4 km a Ritmo Maratón (`5:05 - 5:10 min/km`)
   - **R2 (Tempo / Moderado Progresivo)**: `4:59 - 4:35 min/km`
   - **R3 / R4 (Intervalos y Series de Umbral)**: `4:18 - 4:20 min/km` (Recuperación activa al trote a `~6:00 min/km`)
   - **Cuestas / Rectas de Potencia**: Aceleración explosiva y elástica en subida (RPE 8-9) con bajada caminando (cero impacto articular).

---

## 2. REGLA DE SINCRONIZACIÓN DUAL DE BASES DE DATOS

- Todo cambio, actualización de sesiones o ajuste en la base de datos debe ejecutarse **SIMULTÁNEAMENTE** en:
  1. `data/entrenoapp.db` (base de datos activa local)
  2. `seed/entrenoapp.db` (base de datos para producción y Vercel)
- Vercel y los entornos serverless inicializan su base de datos a partir de `seed/entrenoapp.db`. Si `seed/entrenoapp.db` no contiene los cambios, cualquier despliegue revertirá las sesiones del usuario a versiones obsoletas.

---

## 3. PROTECCIÓN CONTRA PÉRDIDA DE DATOS

- Las rutas de sincronización (como `/api/sync-annual-plan`) **NUNCA deben hacer `DELETE FROM sessions`** indiscriminados ni pisar sesiones modificadas por el usuario o personalizadas (por ejemplo, adaptaciones de festivos, días de montaña o entrenamientos completados).
- Los datos registrados por el usuario (`user_notes`, `fit_data`, `fit_backup`, `status = 'completado'`) son sagrados y no se pueden sobrescribir bajo ningún concepto.

---

## 4. VALIDACIÓN PRE-DEPLOYMENT

- Antes de dar por finalizada una tarea en los entrenamientos o desplegar a producción:
  - Ejecutar `npm run validate-plan` para comprobar que ninguna sesión de carrera tenga partes principales reducidas por resta.
  - Verificar que TypeScript compila sin errores (`npx tsc --noEmit`).

---

## 5. RESTRICCIÓN MÉDICA Y ALERGIA ALIMENTARIA (ESTRICTA / VITAL)

- **ALERGIA SEVERA**: Dani es **alérgico estricto a las nueces, avellanas y almendras** (y por extensión a cualquier fruto seco de cáscara o trazas de los mismos: cremas de frutos secos, harina de almendra/avellana, leche de almendras, turrones, granolas o barritas con frutos secos).
- **PROHIBICIÓN TOTAL**: Jamás recomendar, incluir ni sugerir nuez, avellana, almendra ni genéricos de "frutos secos" en ningún menú (`menu_items`), notas de entrenamiento (`sessions.notes`), consejos de hidratación/nutrición o respuestas del Coach AI.
- **ALTERNATIVAS SEGURAS**: Usar exclusivamente semillas sin riesgo alérgico:
  - Semillas de calabaza (pipas de calabaza)
  - Semillas de girasol (pipas de girasol)
  - Semillas de chía
  - Semillas de lino
  - Sésamo / Tahini 100% puro
  - Avena, fruta fresca/deshidratada (plátano, dátiles, pasas) y grasas saludables limpias (AOVE, aguacate).

---

## 6. REGLA INMUTABLE DE SESIONES DE CROSSFIT (DESGLOSE COMPLETO Y MÉTRICAS)

1. **Desglose Exhaustivo Línea por Línea (PROHIBIDO RESÚMENES GENÉRICOS)**:
   - Prohibido recortar o condensar el WOD con etiquetas repetidas de "Detalle Adicional".
   - Cada bloque de CrossFit debe estructurarse con encabezados dedicados:
     - 🟢 **Calentamiento & Movilidad**: Minutos específicos y ejercicios de movilidad articular y activación dinámica.
     - ⚡ **Bloque 1 — Fuerza / Halterofilia**: Formato exacto, series, repeticiones, cargas en kg / RPE y foco técnico.
     - ⚡ **Bloque 2 — WOD / Metcon**: Formato exacto (AMRAP, For Time, Chipper), listado línea por línea de cada ejercicio con repeticiones y pesos en kg, junto a notas preventivas del fisioterapeuta para articulaciones/tendones.
     - 🔵 **Vuelta a la Calma & Descarga**: Minutos, descompresión espinal y estiramientos dirigidos.
2. **Tarjeta "Qué se trabaja hoy"**:
   - Grupos musculares principales trabajados en píldoras limpias.
   - Estímulo fisiológico y vía energética predominante.
   - Pacing y adaptaciones articulares del fisioterapeuta deportivo.
3. **Métricas en Box (Sin Distancia de Carrera)**:
   - Las sesiones de box de CrossFit tienen `distance_km = NULL`. Los chips superiores en la UI deben mostrar `Modalidad: Fuerza + WOD`, `Duración: ~55-60 min` y `Esfuerzo: RPE 7-8` (nunca distancia de running).

---

## 7. REGLA INMUTABLE DE ENTRENAMIENTOS DE NATACIÓN (DESGLOSE SERIE POR SERIE Y MÉTRICAS)

1. **Desglose Estructurado Serie por Serie (PROHIBIDO RESÚMENES GENÉRICOS)**:
   - Prohibido dejar descripciones ambiguas como "300m variados" o "series con pull-buoy" sin especificar distancias, estilos, repeticiones y descansos.
   - Cada bloque de natación debe estructurarse con encabezados dedicados y desglosado en líneas limpias:
     - 🟢 **Calentamiento & Activación en Agua**: Metros exactos, estilos (crol, espalda doble brazo, patada con tabla) y descansos en segundos (ej. `desc. 15"`).
     - ⚡ **Bloque Principal & Técnica**: Metros exactos, series estructuradas con repeticiones, estilos y material específico (ej. `pull-buoy`, palas, aletas), descansos exactos y foco biomecánico (ej. `técnica punto muerto/recobro alto`).
     - 🔵 **Vuelta a la Calma & Descarga**: Metros exactos, nado regenerativo y soltura articular.
2. **Suma Exacta de Metros**:
   - La suma de los metros del Calentamiento + Bloque Principal + Vuelta a la Calma debe ser **exactamente igual** al volumen total de la sesión (`Total sesión: X.XXXm`). Ejemplo: $350\text{m} + 1200\text{m} + 250\text{m} = 1800\text{m}$ (`distance_km = 1.8`).
3. **Separación Limpia de Nutrición e Hidratación**:
   - Prohibido mezclar las recomendaciones de hidratación o ingesta de alimentos dentro de los bloques de series acuáticas. Las pautas de nutrición/hidratación van siempre en su propio bloque dedicado/desplegable.

---

## 8. OBJETIVO SECUNDARIO DE HIPERTROFIA / ESTÉTICA (PECTORALES Y ABDOMINALES)

- Dani tiene como **objetivo secundario activo** ganar masa muscular y definición en **pectorales y abdominales** (core).
- Al recomendar días óptimos de CrossFit, rutinas de gimnasio o accesorios post-entreno, priorizar estímulos de empuje horizontal/inclinado (press banca, flexiones, fondos en anillas) y core directo (toes-to-bar, hollow hold, planchas, GHD) que son compatibles al 100% con el volumen de carrera hacia el Maratón de Madrid.

---

## 9. REGLA INMUTABLE DE FORMATO DE PDFs DE ENTRENAMIENTO (MODO MÓVIL / GYM VIEW / ZERO ZOOM)

Siempre que el usuario solicite un PDF para entrenar (sesión de gimnasio, CrossFit, carrera o circuito):
1. **Formato Pantalla Móvil 9:16 (Zero Zoom Obligatorio)**:
   - Prohibido maquetar en formato folio A4 tradicional con tipografías diminutas que obliguen al atleta a pellizcar o ampliar la pantalla en el box.
   - Usar `@page { size: 110mm 195mm; margin: 4mm 5mm; }` (proporción vertical 9:16 de smartphone) para que cada página llene al 100% el ancho de la pantalla del teléfono sin bandas blancas ni desplazamiento horizontal.
   - Tipografía grande y de alto contraste: títulos en 9.5-12pt, métricas en 8.5-10pt bold y píldoras destacadas legibles a un metro de distancia.
2. **Optimización Extrema de Peso (< 1.5 MB, Cero Parpadeo y Cero Bloqueos)**:
   - Toda imagen fotográfica debe optimizarse y redimensionarse previamente (resolución web/móvil ~480px, calidad JPEG ~75-80%, ~30-40 KB por imagen).
   - El peso total del archivo PDF nunca debe superar 1.5 MB (prohibido incrustar fotos raw de 1-3 MB que saturan la memoria del visor móvil y provocan parpadeos o cuelgues).
3. **Estructura Visual con Fotos Reales y Botones Táctiles**:
   - Usar siempre fotografías reales de atletas ejecutando el movimiento en un box/gimnasio (prohibido muñecos de palo o dibujos esquemáticos).
   - Botones táctiles grandes para vídeos técnicos (1-tap a YouTube).
   - Cues biomecánicos del fisioterapeuta directos al grano en una sola frase en negrita.
   - Desglose estructurado por pantallas: Calentamiento, Bloques de Fuerza (máx. 2 ejercicios grandes por pantalla), Metcon/WOD con reloj visual, y Finisher/Descarga.

---

## 10. ESTÁNDARES PERMANENTES DE CRAFT UI/UX (`.agents/skills/`)

- Este proyecto integra de forma permanente las skills de ingeniería UI/UX de `.agents/skills/` (`better-interface`, `better-layout`, `better-ui`, `better-typography`, `better-colors`, `better-motion`, `better-accessibility`, `better-writing`, `interface-review`).
- Antes de diseñar o modificar cualquier vista, tarjeta, modal o componente interactivo, aplicar estrictamente sus criterios de radios concéntricos (`outerRadius = innerRadius + padding`), alineación óptica, `tabular-nums` en métricas y ritmos, jerarquía tipográfica, sombras/bordes limpios en claro y oscuro, transiciones táctiles (`150ms–200ms`, `ease-out`, `prefers-reduced-motion`) y accesibilidad WCAG 2.2.

---

## 11. ESTÁNDAR PARA MAPA MUSCULAR ANATÓMICO TRIDIMENSIONAL (REALISTA)

1. **Fotorrealismo Físico y Anatómico (Adiós 2D Plano):**
   - **Visualización tridimensional con volumen:** En lugar de ilustraciones planas en 2D, generar las vistas **frontal y dorsal** del mapa de carga muscular semanal con el aspecto de un **maniquí o modelo anatómico de resina/plástico duro tridimensional** de color gris oscuro, con el cuerpo dividido en zonas musculares bien definidas por líneas de relieve y contornos.
   - **Renderizado realista con iluminación natural:** Aplicar iluminación suave y natural de día (con ligeros reflejos y sombras ópticas sobre el material de resina) que aporte volumen, profundidad y textura realista.
   - **Proporciones y anatomía perfecta:** Ambas siluetas deben mostrar proporción física real y natural, de pie (frontal de cara y dorsal de espaldas, lado a lado) sin deformarse ni estirarse, con la musculatura bien detallada (hombros, pectorales, bíceps, antebrazos, core/abdomen, cuádriceps, glúteos, isquiotibiales, gemelos).
2. **Aplicación Texturizada del Semáforo de Carga:**
   - Aplicar los colores como **zonas de color natural integradas en el propio material de resina** con sutiles degradados, reflejos y texturas de desgaste (nunca pintura plana digital):
     - **Rojo intenso apagado:** Carga alta / fatiga preventiva (ej. cuádriceps, glúteos, hombros).
     - **Naranja / Amarillo cálido:** Carga moderada / fatiga (ej. gemelos, brazos).
     - **Verde oliva suave:** Carga óptima / asimilada (ej. isquiotibiales, pectoral, core).
     - **Gris oscuro/neutro original:** Zonas sin carga semanal (cuello, pies, lumbares si no han trabajado).
3. **Integración Limpia en la Interfaz:**
   - **Fondo de estudio interior sutil:** Modelo sobre fondo de estudio interior muy sutilmente iluminado (tipo gimnasio o clínica deportiva con material desenfocado al fondo).
   - **Encuadre amplio sin distorsión:** Lienzo grande de alta resolución (300 DPI) perfectamente centrado, sin textos flotantes ni etiquetas encima de la anatomía que tapen las zonas. Las etiquetas de `"FRONTAL"` y `"DORSAL"` deben ir arriba en tipografía fina discreta, dejando el modelo totalmente limpio e interactivo.

---

## 12. DETERMINISMO BIOMÉTRICO, CARGA REAL Y ARQUITECTURA UI

1. **Determinismo Absoluto (`0` Aleatoriedad):** Prohibido `Math.random()`, jitter o dependencias de hora/segundos en **Recuperación (`0–100%`)**, **Sueño (`0–100%`)** y **EF**. `calcularBaseMatutina` es pura y se congela en Supabase (`daily_readiness`); `/hoy` y `/estado` comparten fuente única de verdad.
2. **Solo Ejecutado + Variante Activa (`esEntrenoRealizado`):** Prohibido sumar sesiones futuras o pendientes. Prioridad en completadas: (1) Suunto/`.FIT` real, (2) Variante `Adaptación` (ignorando el plan descartado), (3) Plan programado.
3. **Mapa Muscular SVG Continuo + Biomecánica Real:** Silueta continua Frontal/Dorsal adaptada a Claro/Noche, coloreada solo con carga real semanal y desglose por sesión.
4. **Parsers Limpios + 0 Emojis:** Cero emoticonos Unicode (`lucide-react` exclusivamente); nodos `A`–`D` en CrossFit y 3 bloques separados en Carrera.
5. **Layout Responsivo (`1440px+` y `390px`):** Columnas apiladas independientes (`flex flex-col gap-6`) en PC con estética mate clara/noche, y `grid-cols-1` sin desbordamiento en móvil.








---

## 13. REVISIÓN OBLIGATORIA DE GOOGLE CALENDAR + CONFIRMACIÓN PREVIA

1. **Lectura Obligatoria al Planificar:** Al abrir `Plan` (`/plan-semanal`) o recalcular semanas, la app debe consultar los eventos de Google Calendar de la semana en curso y la siguiente (excluyendo festivos informativos que no bloqueen agenda), detectando solapamientos directos de horario y conflictos fisiológicos indirectos.
2. **Modo Borrador Obligatorio (Prohibido Sobrescribir Silenciosamente):** Jamás se sobrescribirá el plan definitivo sin mostrar antes una propuesta de cambios (**Borrador de Adaptación Semanal**) con el evento detectado, el cambio propuesto y los botones **`Confirmar y Aplicar`** y **`Descartar / Mantener Plan`**.
3. **Invariantes Blindados:** Cero emojis Unicode (`lucide-react` exclusivamente), cálculo determinista y prioridad estricta `Suunto Real > Adaptación > Programado`.
