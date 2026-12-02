// Helper functions to generate clean anatomical muscle illustrations (SVGs) for each exercise

export function getAnatomyFacePullsSvg() {
  return `
  <svg viewBox="0 0 120 130" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="130" fill="#0b1120" rx="4"/>
    <!-- Grid pattern subtle -->
    <line x1="0" y1="65" x2="120" y2="65" stroke="#1e293b" stroke-width="0.5" stroke-dasharray="2 2"/>
    <line x1="60" y1="0" x2="60" y2="130" stroke="#1e293b" stroke-width="0.5" stroke-dasharray="2 2"/>
    
    <!-- Title badge -->
    <rect x="6" y="5" width="108" height="12" fill="#1e293b" rx="2"/>
    <text x="60" y="14" fill="#94a3b8" font-size="6" font-family="sans-serif" font-weight="bold" text-anchor="middle" letter-spacing="0.5">VISTA POSTERIOR</text>
    
    <!-- Human Body Silhouette (Back View) -->
    <!-- Head & Neck -->
    <ellipse cx="60" cy="27" rx="9" ry="10" fill="#334155"/>
    <path d="M56 36 L64 36 L66 43 L54 43 Z" fill="#334155"/>
    
    <!-- Torso base silhouette (Slate) -->
    <path d="M54 43 L32 49 L27 68 L36 67 L42 85 L78 85 L84 67 L93 68 L88 49 L66 43 Z" fill="#1e293b" stroke="#334155" stroke-width="1"/>
    <!-- Arms silhouette base -->
    <path d="M27 68 L20 86 L26 88 L34 71 Z" fill="#1e293b"/>
    <path d="M93 68 L100 86 L94 88 L86 71 Z" fill="#1e293b"/>
    
    <!-- HIGHLIGHTED TARGET MUSCLES -->
    <!-- Trapezius Middle / Upper (Amber / Secondary) -->
    <path d="M60 41 L53 45 L50 56 L60 63 L70 56 L67 45 Z" fill="#f59e0b" opacity="0.85"/>
    
    <!-- Rhomboids (Amber / Secondary) -->
    <path d="M53 54 L48 62 L55 64 L57 56 Z" fill="#fbbf24"/>
    <path d="M67 54 L72 62 L65 64 L63 56 Z" fill="#fbbf24"/>
    
    <!-- Posterior Deltoid (PRIMARY RED) -->
    <path d="M36 48 C32 50 30 55 31 61 C34 62 38 58 40 53 C39 50 38 49 36 48 Z" fill="#ef4444" filter="drop-shadow(0 0 3px #ef4444)"/>
    <path d="M84 48 C88 50 90 55 89 61 C86 62 82 58 80 53 C81 50 82 49 84 48 Z" fill="#ef4444" filter="drop-shadow(0 0 3px #ef4444)"/>
    
    <!-- Rotator Cuff (Infraspinatus & Teres Minor) (PRIMARY RED) -->
    <path d="M41 53 L47 57 L44 65 L37 60 Z" fill="#dc2626"/>
    <path d="M79 53 L73 57 L76 65 L83 60 Z" fill="#dc2626"/>

    <!-- OFF MUSCLES (TRICEPS - PROTECTED 0%) -->
    <rect x="18" y="70" width="8" height="15" rx="2" fill="#0f172a" stroke="#10b981" stroke-width="0.8" stroke-dasharray="1 1"/>
    <rect x="94" y="70" width="8" height="15" rx="2" fill="#0f172a" stroke="#10b981" stroke-width="0.8" stroke-dasharray="1 1"/>
    <text x="60" y="94" fill="#38bdf8" font-size="5.5" font-family="sans-serif" font-weight="bold" text-anchor="middle">DELTOIDES POST. & MANGUITO</text>
    
    <!-- Labels / Legend -->
    <circle cx="16" cy="107" r="3" fill="#ef4444"/>
    <text x="23" y="109" fill="#e2e8f0" font-size="5" font-family="sans-serif" font-weight="bold">Delt. Posterior & Manguito</text>
    <circle cx="16" cy="116" r="3" fill="#f59e0b"/>
    <text x="23" y="118" fill="#cbd5e1" font-size="5" font-family="sans-serif">Romboides & Trapecio</text>
    <circle cx="16" cy="124" r="3" fill="#10b981"/>
    <text x="23" y="126" fill="#6ee7b7" font-size="4.8" font-family="sans-serif" font-weight="bold">Tríceps: 0% ESTRÉS (RELAX)</text>
  </svg>`;
}

export function getAnatomyInclineRowSvg() {
  return `
  <svg viewBox="0 0 120 130" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="130" fill="#0b1120" rx="4"/>
    <line x1="0" y1="65" x2="120" y2="65" stroke="#1e293b" stroke-width="0.5" stroke-dasharray="2 2"/>
    <line x1="60" y1="0" x2="60" y2="130" stroke="#1e293b" stroke-width="0.5" stroke-dasharray="2 2"/>
    
    <rect x="6" y="5" width="108" height="12" fill="#1e293b" rx="2"/>
    <text x="60" y="14" fill="#94a3b8" font-size="6" font-family="sans-serif" font-weight="bold" text-anchor="middle" letter-spacing="0.5">VISTA POSTERIOR (ESPALDA)</text>
    
    <ellipse cx="60" cy="27" rx="9" ry="10" fill="#334155"/>
    <path d="M56 36 L64 36 L66 43 L54 43 Z" fill="#334155"/>
    
    <!-- Torso base -->
    <path d="M54 43 L30 48 L25 66 L34 66 L44 86 L76 86 L86 66 L95 66 L90 48 L66 43 Z" fill="#1e293b" stroke="#334155" stroke-width="1"/>
    <path d="M25 66 L18 84 L24 86 L32 68 Z" fill="#334155"/>
    <path d="M95 66 L102 84 L96 86 L88 68 Z" fill="#334155"/>

    <!-- TARGET: LATISSIMUS DORSI (DORSAL ANCHO) - PRIMARY RED -->
    <!-- Left Lat -->
    <path d="M46 56 C41 62 36 71 39 80 C44 82 48 83 55 83 L55 64 Z" fill="#ef4444" filter="drop-shadow(0 0 3px #ef4444)"/>
    <!-- Right Lat -->
    <path d="M74 56 C79 62 84 71 81 80 C76 82 72 83 65 83 L65 64 Z" fill="#ef4444" filter="drop-shadow(0 0 3px #ef4444)"/>
    
    <!-- Rhomboids & Teres Major (Amber) -->
    <path d="M46 51 L55 54 L55 63 L44 59 Z" fill="#f59e0b"/>
    <path d="M74 51 L65 54 L65 63 L76 59 Z" fill="#f59e0b"/>
    
    <!-- Biceps Brachii (Synergist pull - green/amber) -->
    <path d="M24 70 L28 78 L25 80 L21 72 Z" fill="#10b981"/>
    <path d="M96 70 L92 78 L95 80 L99 72 Z" fill="#10b981"/>

    <text x="60" y="95" fill="#38bdf8" font-size="5.5" font-family="sans-serif" font-weight="bold" text-anchor="middle">DORSAL ANCHO & ESPALDA MEDIA</text>
    
    <!-- Legend -->
    <circle cx="16" cy="107" r="3" fill="#ef4444"/>
    <text x="23" y="109" fill="#e2e8f0" font-size="5" font-family="sans-serif" font-weight="bold">Dorsal Ancho (Motor Primario)</text>
    <circle cx="16" cy="116" r="3" fill="#f59e0b"/>
    <text x="23" y="118" fill="#cbd5e1" font-size="5" font-family="sans-serif">Romboides & Redondo Mayor</text>
    <circle cx="16" cy="124" r="3" fill="#10b981"/>
    <text x="23" y="126" fill="#6ee7b7" font-size="4.8" font-family="sans-serif" font-weight="bold">Banco a 45º: 0% ESTRÉS LUMBAR</text>
  </svg>`;
}

export function getAnatomyHipThrustSvg() {
  return `
  <svg viewBox="0 0 120 130" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="130" fill="#0b1120" rx="4"/>
    <line x1="0" y1="65" x2="120" y2="65" stroke="#1e293b" stroke-width="0.5" stroke-dasharray="2 2"/>
    <line x1="60" y1="0" x2="60" y2="130" stroke="#1e293b" stroke-width="0.5" stroke-dasharray="2 2"/>
    
    <rect x="6" y="5" width="108" height="12" fill="#1e293b" rx="2"/>
    <text x="60" y="14" fill="#94a3b8" font-size="6" font-family="sans-serif" font-weight="bold" text-anchor="middle" letter-spacing="0.5">VISTA POSTERIOR / INFERIOR</text>
    
    <!-- Upper body muted / inactive -->
    <rect x="42" y="22" width="36" height="20" rx="4" fill="#1e293b" stroke="#334155" stroke-width="0.8"/>
    <text x="60" y="34" fill="#64748b" font-size="5" font-family="sans-serif" text-anchor="middle">Tren Superior Relajado</text>
    
    <!-- Pelvis & Legs base -->
    <path d="M38 44 L82 44 L88 72 L76 100 L68 100 L76 72 L60 66 L44 72 L52 100 L44 100 L32 72 Z" fill="#1e293b" stroke="#334155" stroke-width="1"/>
    
    <!-- TARGET: GLUTEUS MAXIMUS (PRIMARY CRIMSON RED) -->
    <!-- Left Glute -->
    <path d="M40 45 C36 55 38 68 49 71 C55 72 58 68 59 62 L59 47 Z" fill="#ef4444" filter="drop-shadow(0 0 4px #ef4444)"/>
    <!-- Right Glute -->
    <path d="M80 45 C84 55 82 68 71 71 C65 72 62 68 61 62 L61 47 Z" fill="#ef4444" filter="drop-shadow(0 0 4px #ef4444)"/>
    
    <!-- TARGET: HAMSTRINGS (ISQUIOSURALES) (AMBER SECONDARY) -->
    <!-- Left Hamstring -->
    <path d="M47 72 L55 72 L52 92 L44 92 Z" fill="#f59e0b"/>
    <!-- Right Hamstring -->
    <path d="M73 72 L65 72 L68 92 L76 92 Z" fill="#f59e0b"/>

    <text x="60" y="99" fill="#38bdf8" font-size="5.5" font-family="sans-serif" font-weight="bold" text-anchor="middle">GLÚTEO MAYOR & ISQUIOTIBIALES</text>
    
    <!-- Legend -->
    <circle cx="16" cy="107" r="3" fill="#ef4444"/>
    <text x="23" y="109" fill="#e2e8f0" font-size="5" font-family="sans-serif" font-weight="bold">Glúteo Mayor (Extensión Pura)</text>
    <circle cx="16" cy="116" r="3" fill="#f59e0b"/>
    <text x="23" y="118" fill="#cbd5e1" font-size="5" font-family="sans-serif">Isquiosurales (Sinergistas)</text>
    <circle cx="16" cy="124" r="3" fill="#10b981"/>
    <text x="23" y="126" fill="#6ee7b7" font-size="4.8" font-family="sans-serif" font-weight="bold">Brazos: 0% ESTRÉS (RELAJADOS)</text>
  </svg>`;
}

export function getAnatomyAirBikeSvg() {
  return `
  <svg viewBox="0 0 120 130" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="130" fill="#0b1120" rx="4"/>
    <line x1="0" y1="65" x2="120" y2="65" stroke="#1e293b" stroke-width="0.5" stroke-dasharray="2 2"/>
    <line x1="60" y1="0" x2="60" y2="130" stroke="#1e293b" stroke-width="0.5" stroke-dasharray="2 2"/>
    
    <rect x="6" y="5" width="108" height="12" fill="#1e293b" rx="2"/>
    <text x="60" y="14" fill="#94a3b8" font-size="6" font-family="sans-serif" font-weight="bold" text-anchor="middle" letter-spacing="0.5">VISTA ANTERIOR (DESAGÜE)</text>
    
    <!-- Heart / Cardiovascular icon -->
    <circle cx="60" cy="35" r="14" fill="#ef4444" opacity="0.15"/>
    <path d="M60 41 C54 34 48 30 48 24 C48 19 53 16 60 21 C67 16 72 19 72 24 C72 30 66 34 60 41 Z" fill="#ef4444" filter="drop-shadow(0 0 3px #ef4444)"/>
    <text x="60" y="47" fill="#f87171" font-size="4.5" font-family="sans-serif" font-weight="bold" text-anchor="middle">AERÓBICO Z2</text>
    
    <!-- Pelvis & Legs -->
    <!-- Left Quad -->
    <path d="M42 56 C38 66 39 78 43 86 C47 87 52 86 54 84 C56 76 56 65 52 56 Z" fill="#ef4444" filter="drop-shadow(0 0 2px #ef4444)"/>
    <!-- Right Quad -->
    <path d="M78 56 C82 66 81 78 77 86 C73 87 68 86 66 84 C64 76 64 65 68 56 Z" fill="#ef4444" filter="drop-shadow(0 0 2px #ef4444)"/>
    
    <!-- Calves (Gemelos) -->
    <path d="M43 89 L48 89 L46 99 L42 99 Z" fill="#f59e0b"/>
    <path d="M77 89 L72 89 L74 99 L78 99 Z" fill="#f59e0b"/>

    <text x="60" y="103" fill="#38bdf8" font-size="5.5" font-family="sans-serif" font-weight="bold" text-anchor="middle">CUÁDRICEPS & SISTEMA CARDIACO</text>
    
    <!-- Legend -->
    <circle cx="16" cy="111" r="3" fill="#ef4444"/>
    <text x="23" y="113" fill="#e2e8f0" font-size="5" font-family="sans-serif" font-weight="bold">Cuádriceps & Retorno Venoso</text>
    <circle cx="16" cy="120" r="3" fill="#10b981"/>
    <text x="23" y="122" fill="#6ee7b7" font-size="4.8" font-family="sans-serif" font-weight="bold">Brazos: PEDALEO DE PIERNAS (0 EMPUJE)</text>
  </svg>`;
}

export function getAnatomyKBSwingSvg() {
  return `
  <svg viewBox="0 0 120 130" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="130" fill="#0b1120" rx="4"/>
    <line x1="0" y1="65" x2="120" y2="65" stroke="#1e293b" stroke-width="0.5" stroke-dasharray="2 2"/>
    <line x1="60" y1="0" x2="60" y2="130" stroke="#1e293b" stroke-width="0.5" stroke-dasharray="2 2"/>
    
    <rect x="6" y="5" width="108" height="12" fill="#1e293b" rx="2"/>
    <text x="60" y="14" fill="#94a3b8" font-size="6" font-family="sans-serif" font-weight="bold" text-anchor="middle" letter-spacing="0.5">CADENA POSTERIOR (0 OVERHEAD)</text>
    
    <!-- Torso Spine Erectors (Amber) -->
    <path d="M56 36 L64 36 L64 62 L56 62 Z" fill="#f59e0b" filter="drop-shadow(0 0 2px #f59e0b)"/>
    <rect x="58" y="32" width="4" height="32" fill="#fbbf24"/>
    
    <!-- Gluteus Maximus (PRIMARY RED) -->
    <path d="M42 56 C37 66 40 76 50 78 C57 78 58 73 59 66 L59 56 Z" fill="#ef4444" filter="drop-shadow(0 0 4px #ef4444)"/>
    <path d="M78 56 C83 66 80 76 70 78 C63 78 62 73 61 66 L61 56 Z" fill="#ef4444" filter="drop-shadow(0 0 4px #ef4444)"/>
    
    <!-- Hamstrings (Isquios) (PRIMARY RED) -->
    <path d="M46 79 L54 79 L51 98 L43 98 Z" fill="#dc2626"/>
    <path d="M74 79 L66 79 L69 98 L77 98 Z" fill="#dc2626"/>

    <!-- Arms as Passive Cables (Green line) -->
    <path d="M36 42 Q25 58 36 70" stroke="#10b981" stroke-width="1.8" stroke-dasharray="2 2" fill="none"/>
    <path d="M84 42 Q95 58 84 70" stroke="#10b981" stroke-width="1.8" stroke-dasharray="2 2" fill="none"/>

    <text x="60" y="103" fill="#38bdf8" font-size="5.5" font-family="sans-serif" font-weight="bold" text-anchor="middle">BISAGRA DE CADERA EXPLOSIVA</text>
    
    <!-- Legend -->
    <circle cx="16" cy="111" r="3" fill="#ef4444"/>
    <text x="23" y="113" fill="#e2e8f0" font-size="5" font-family="sans-serif" font-weight="bold">Glúteos & Isquiotibiales (Latigazo)</text>
    <circle cx="16" cy="119" r="3" fill="#f59e0b"/>
    <text x="23" y="121" fill="#cbd5e1" font-size="5" font-family="sans-serif">Erectores Espinales & Core</text>
    <circle cx="16" cy="126" r="3" fill="#10b981"/>
    <text x="23" y="127" fill="#6ee7b7" font-size="4.8" font-family="sans-serif" font-weight="bold">Brazos: CABLES PASIVOS (0 HOMBROS)</text>
  </svg>`;
}

export function getAnatomyAbMatSvg() {
  return `
  <svg viewBox="0 0 120 130" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="130" fill="#0b1120" rx="4"/>
    <line x1="0" y1="65" x2="120" y2="65" stroke="#1e293b" stroke-width="0.5" stroke-dasharray="2 2"/>
    <line x1="60" y1="0" x2="60" y2="130" stroke="#1e293b" stroke-width="0.5" stroke-dasharray="2 2"/>
    
    <rect x="6" y="5" width="108" height="12" fill="#1e293b" rx="2"/>
    <text x="60" y="14" fill="#94a3b8" font-size="6" font-family="sans-serif" font-weight="bold" text-anchor="middle" letter-spacing="0.5">VISTA ANTERIOR (CORE)</text>
    
    <!-- Torso outline -->
    <path d="M42 25 L78 25 L84 55 L74 88 L46 88 L36 55 Z" fill="#1e293b" stroke="#334155" stroke-width="1"/>
    
    <!-- Pectorals muted -->
    <path d="M44 32 C52 32 58 38 58 42 L44 42 Z" fill="#334155"/>
    <path d="M76 32 C68 32 62 38 62 42 L76 42 Z" fill="#334155"/>
    
    <!-- TARGET: RECTUS ABDOMINIS (SIX PACK) (PRIMARY CRIMSON RED) -->
    <!-- Upper Abs -->
    <rect x="49" y="44" width="9" height="7" rx="1.5" fill="#ef4444" filter="drop-shadow(0 0 3px #ef4444)"/>
    <rect x="62" y="44" width="9" height="7" rx="1.5" fill="#ef4444" filter="drop-shadow(0 0 3px #ef4444)"/>
    <!-- Mid Abs -->
    <rect x="49" y="53" width="9" height="7" rx="1.5" fill="#ef4444" filter="drop-shadow(0 0 3px #ef4444)"/>
    <rect x="62" y="53" width="9" height="7" rx="1.5" fill="#ef4444" filter="drop-shadow(0 0 3px #ef4444)"/>
    <!-- Lower Abs -->
    <rect x="50" y="62" width="8.5" height="8" rx="1.5" fill="#dc2626"/>
    <rect x="61.5" y="62" width="8.5" height="8" rx="1.5" fill="#dc2626"/>

    <!-- Obliques (Amber secondary) -->
    <path d="M42 48 L47 48 L47 68 L44 64 Z" fill="#f59e0b"/>
    <path d="M78 48 L73 48 L73 68 L76 64 Z" fill="#f59e0b"/>

    <text x="60" y="99" fill="#38bdf8" font-size="5.5" font-family="sans-serif" font-weight="bold" text-anchor="middle">RECTO ABDOMINAL & OBLICUOS</text>
    
    <!-- Legend -->
    <circle cx="16" cy="111" r="3" fill="#ef4444"/>
    <text x="23" y="113" fill="#e2e8f0" font-size="5" font-family="sans-serif" font-weight="bold">Recto Abdominal (Flexión de Tronco)</text>
    <circle cx="16" cy="119" r="3" fill="#f59e0b"/>
    <text x="23" y="121" fill="#cbd5e1" font-size="5" font-family="sans-serif">Oblicuos & Transverso del Abdomen</text>
    <circle cx="16" cy="126" r="3" fill="#10b981"/>
    <text x="23" y="127" fill="#6ee7b7" font-size="4.8" font-family="sans-serif" font-weight="bold">En Suelo: 0% ESTRÉS EN AGARRE / BARRA</text>
  </svg>`;
}


export function getAnatomyCouchStretchSvg() {
  return `
  <svg viewBox="0 0 120 130" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="130" fill="#0b1120" rx="4"/>
    <rect x="6" y="5" width="108" height="12" fill="#1e293b" rx="2"/>
    <text x="60" y="14" fill="#94a3b8" font-size="6" font-family="sans-serif" font-weight="bold" text-anchor="middle">FLEXORES DE CADERA & CUÁDRICEPS</text>
    
    <!-- Psoas-Iliaco & Rectus Femoris (Primary purple/red) -->
    <path d="M50 42 C50 52 54 62 58 72 L64 72 C60 62 56 52 56 42 Z" fill="#8b5cf6" filter="drop-shadow(0 0 3px #8b5cf6)"/>
    <path d="M58 72 C55 80 56 90 60 98 L65 98 C62 90 61 80 64 72 Z" fill="#ef4444" filter="drop-shadow(0 0 3px #ef4444)"/>
    
    <text x="60" y="110" fill="#38bdf8" font-size="5.5" font-family="sans-serif" font-weight="bold" text-anchor="middle">DESCOMPRESIÓN DE PSOAS</text>
    <circle cx="16" cy="119" r="3" fill="#8b5cf6"/>
    <text x="23" y="121" fill="#e2e8f0" font-size="5" font-family="sans-serif">Psoas Ilíaco (Elongación)</text>
    <circle cx="16" cy="126" r="3" fill="#ef4444"/>
    <text x="23" y="127" fill="#cbd5e1" font-size="5" font-family="sans-serif">Recto Femoral (Cuádriceps)</text>
  </svg>`;
}

export function getAnatomyTricepsStretchSvg() {
  return `
  <svg viewBox="0 0 120 130" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="130" fill="#0b1120" rx="4"/>
    <rect x="6" y="5" width="108" height="12" fill="#1e293b" rx="2"/>
    <text x="60" y="14" fill="#94a3b8" font-size="6" font-family="sans-serif" font-weight="bold" text-anchor="middle">DESCARGA TRÍCEPS TRAS NUCA</text>
    
    <!-- Arm overhead position -->
    <!-- Triceps Brachii Long / Lateral head highlighted -->
    <rect x="52" y="30" width="16" height="34" rx="4" fill="#8b5cf6" filter="drop-shadow(0 0 4px #8b5cf6)"/>
    <path d="M55 35 L65 35 L63 58 L57 58 Z" fill="#ec4899"/>
    
    <text x="60" y="104" fill="#38bdf8" font-size="5.5" font-family="sans-serif" font-weight="bold" text-anchor="middle">ELONGACIÓN TRÍCEPS BRAQUIAL</text>
    <circle cx="16" cy="115" r="3" fill="#ec4899"/>
    <text x="23" y="117" fill="#e2e8f0" font-size="5" font-family="sans-serif">Vasto Lateral & Cabeza Larga</text>
    <circle cx="16" cy="123" r="3" fill="#8b5cf6"/>
    <text x="23" y="125" fill="#cbd5e1" font-size="5" font-family="sans-serif">Cápsula Posterior del Hombro</text>
  </svg>`;
}

export function getAnatomyPigeonStretchSvg() {
  return `
  <svg viewBox="0 0 120 130" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="130" fill="#0b1120" rx="4"/>
    <rect x="6" y="5" width="108" height="12" fill="#1e293b" rx="2"/>
    <text x="60" y="14" fill="#94a3b8" font-size="6" font-family="sans-serif" font-weight="bold" text-anchor="middle">ROTADORES DE CADERA & PIRAMIDAL</text>
    
    <!-- Deep Piriformis and Glute medius stretch -->
    <path d="M42 50 C38 60 44 72 56 75 C66 72 70 60 66 50 Z" fill="#8b5cf6" filter="drop-shadow(0 0 4px #8b5cf6)"/>
    <ellipse cx="54" cy="62" rx="10" ry="7" fill="#ef4444"/>
    
    <text x="60" y="104" fill="#38bdf8" font-size="5.5" font-family="sans-serif" font-weight="bold" text-anchor="middle">LIBERACIÓN PIRIFORME / CIÁTICA</text>
    <circle cx="16" cy="115" r="3" fill="#ef4444"/>
    <text x="23" y="117" fill="#e2e8f0" font-size="5" font-family="sans-serif">Músculo Piramidal / Rotadores</text>
    <circle cx="16" cy="123" r="3" fill="#8b5cf6"/>
    <text x="23" y="125" fill="#cbd5e1" font-size="5" font-family="sans-serif">Cápsula de Cadera para Zuera</text>
  </svg>`;
}


export function getAnatomyChestFlyesSvg() {
  return `
  <svg viewBox="0 0 120 130" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="130" fill="#0b1120" rx="4"/>
    <line x1="0" y1="65" x2="120" y2="65" stroke="#1e293b" stroke-width="0.5" stroke-dasharray="2 2"/>
    <line x1="60" y1="0" x2="60" y2="130" stroke="#1e293b" stroke-width="0.5" stroke-dasharray="2 2"/>
    
    <rect x="6" y="5" width="108" height="12" fill="#1e293b" rx="2"/>
    <text x="60" y="14" fill="#94a3b8" font-size="6" font-family="sans-serif" font-weight="bold" text-anchor="middle" letter-spacing="0.5">VISTA ANTERIOR (PECTORAL)</text>
    
    <!-- Torso outline -->
    <path d="M42 25 L78 25 L86 52 L76 86 L44 86 L34 52 Z" fill="#1e293b" stroke="#334155" stroke-width="1"/>
    
    <!-- Arms fixed arc (adduction arrows) -->
    <path d="M22 45 Q32 36 44 42" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="2 2" fill="none"/>
    <path d="M98 45 Q88 36 76 42" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="2 2" fill="none"/>
    
    <!-- TARGET: PECTORALIS MAJOR (PRIMARY CRIMSON RED GLOW) -->
    <!-- Left Pec (Clavicular & Sternal) -->
    <path d="M44 32 C52 31 59 34 59 48 C51 51 43 48 39 40 C40 35 42 33 44 32 Z" fill="#ef4444" filter="drop-shadow(0 0 4px #ef4444)"/>
    <!-- Right Pec (Clavicular & Sternal) -->
    <path d="M76 32 C68 31 61 34 61 48 C69 51 77 48 81 40 C80 35 78 33 76 32 Z" fill="#ef4444" filter="drop-shadow(0 0 4px #ef4444)"/>
    
    <!-- Sternal division line -->
    <line x1="60" y1="32" x2="60" y2="52" stroke="#0b1120" stroke-width="1.5"/>

    <!-- Core slight stabilization -->
    <rect x="52" y="56" width="7" height="6" rx="1" fill="#f59e0b" opacity="0.6"/>
    <rect x="61" y="56" width="7" height="6" rx="1" fill="#f59e0b" opacity="0.6"/>

    <!-- Arms fixed (0 triceps) -->
    <rect x="18" y="44" width="8" height="18" rx="2" fill="#0f172a" stroke="#10b981" stroke-width="0.8" stroke-dasharray="1 1"/>
    <rect x="94" y="44" width="8" height="18" rx="2" fill="#0f172a" stroke="#10b981" stroke-width="0.8" stroke-dasharray="1 1"/>

    <text x="60" y="99" fill="#38bdf8" font-size="5.5" font-family="sans-serif" font-weight="bold" text-anchor="middle">ADUCCIÓN HORIZONTAL PURA</text>
    
    <!-- Legend -->
    <circle cx="16" cy="111" r="3" fill="#ef4444"/>
    <text x="23" y="113" fill="#e2e8f0" font-size="5" font-family="sans-serif" font-weight="bold">Pectoral Mayor (Tensión Aislada)</text>
    <circle cx="16" cy="119" r="3" fill="#f59e0b"/>
    <text x="23" y="121" fill="#cbd5e1" font-size="5" font-family="sans-serif">Pectoral Clavicular & Core</text>
    <circle cx="16" cy="126" r="3" fill="#10b981"/>
    <text x="23" y="127" fill="#6ee7b7" font-size="4.8" font-family="sans-serif" font-weight="bold">Tríceps: 0% ESTRÉS (CODO FIJO)</text>
  </svg>`;
}
