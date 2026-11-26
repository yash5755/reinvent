// Three-city skyline: Las Vegas (Luxor, Sphere, Paris Eiffel Tower, Stratosphere),
// New York (Statue of Liberty, Chrysler, Empire State, One WTC) and the Mysore Palace.
// Pure SVG, decorative only.
const INK = "#07030d";

export default function Skyline({ className = "" }: { className?: string }) {
  const archesX = [832, 856, 880, 904, 928, 1072, 1096, 1120, 1144];
  return (
    <svg viewBox="0 0 1200 240" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true" role="presentation">
      <defs>
        <linearGradient id="sk-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f0d33" />
          <stop offset="1" stopColor="#0b0512" />
        </linearGradient>
        <linearGradient id="sk-glow" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ff1f8e" />
          <stop offset=".5" stopColor="#ffc72e" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
        <linearGradient id="sk-beam" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ffd45c" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffd45c" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sk-dome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe38a" />
          <stop offset="1" stopColor="#cc8500" />
        </linearGradient>
      </defs>

      {/* ============ LAS VEGAS ============ */}
      <g fill="url(#sk-fade)" stroke="#ff4da6" strokeWidth="1.3" strokeLinejoin="round">
        {/* Luxor pyramid and its sky beam */}
        <polygon points="86,152 94,152 140,0 40,0" fill="url(#sk-beam)" stroke="none" />
        <polygon points="10,230 90,152 170,230" />
        <path d="M90 152 L90 230 M50 192 L130 192" stroke="#ff4da6" strokeOpacity=".5" />
        {/* The Sphere */}
        <circle cx="212" cy="190" r="40" />
        <g stroke="#ff4da6" strokeOpacity=".45" fill="none">
          <ellipse cx="212" cy="190" rx="40" ry="14" />
          <ellipse cx="212" cy="190" rx="20" ry="40" />
          <path d="M172 190 H252" />
        </g>
        {/* Paris Las Vegas Eiffel Tower */}
        <polygon points="270,230 290,170 286,170 296,122 302,74 306,36 310,74 316,122 326,170 322,170 342,230 330,230 306,194 282,230" />
        <path d="M290 170 H322 M296 122 H316 M302 74 H310" fill="none" />
        <path d="M306 36 V10" fill="none" />
        {/* Stratosphere tower */}
        <rect x="372" y="98" width="9" height="132" />
        <ellipse cx="376.5" cy="92" rx="22" ry="7" />
        <rect x="366" y="72" width="21" height="18" />
        <path d="M376.5 72 V6" fill="none" />
      </g>

      {/* ============ NEW YORK ============ */}
      <g fill="url(#sk-fade)" stroke="#ffc72e" strokeWidth="1.3" strokeLinejoin="round">
        {/* Statue of Liberty */}
        <path d="M422 230 V208 H466 V230 Z" />
        <path d="M430 208 L434 188 H454 L458 208 Z" />
        <path d="M436 188 L440 146 H448 L452 188 Z" />
        <circle cx="444" cy="138" r="6.5" />
        <path d="M444 132 L433 124 M444 132 L438 120 M444 132 L444 118 M444 132 L450 120 M444 132 L455 124" fill="none" />
        <path d="M448 150 L460 118" fill="none" strokeWidth="3" />
        <path d="M456 118 H464 L462 106 L460 96 L458 106 Z" fill="#ffc72e" />
        <rect x="433" y="156" width="6" height="12" />

        {/* Chrysler Building */}
        <rect x="498" y="124" width="36" height="106" />
        <path d="M498 124 Q516 84 534 124 Z" />
        <path d="M504 106 Q516 74 528 106 Z" />
        <path d="M509 90 Q516 62 523 90 Z" />
        <path d="M516 62 V28" fill="none" />

        {/* Empire State Building */}
        <rect x="566" y="166" width="96" height="64" />
        <rect x="580" y="130" width="68" height="36" />
        <rect x="592" y="100" width="44" height="30" />
        <rect x="601" y="78" width="26" height="22" />
        <rect x="607" y="64" width="14" height="14" />
        <path d="M614 64 V12" fill="none" />

        {/* One World Trade Center */}
        <polygon points="696,230 702,104 725,52 748,104 754,230" />
        <path d="M725 52 V6" fill="none" />
        <path d="M725 52 L702 104 M725 52 L748 104" fill="none" strokeOpacity=".5" />

        {/* Low-rise blocks */}
        <rect x="764" y="158" width="38" height="72" />
        <rect x="540" y="176" width="22" height="54" />
      </g>

      {/* ============ MYSURU: MYSORE PALACE ============ */}
      <g fill="url(#sk-fade)" stroke="#22d3ee" strokeWidth="1.3" strokeLinejoin="round">
        {/* plinth and long colonnade */}
        <rect x="810" y="206" width="380" height="24" />
        <rect x="820" y="166" width="360" height="40" />
        <rect x="820" y="160" width="360" height="6" />

        {/* tall five-storey tower with golden dome (right of the gate) */}
        <rect x="1060" y="86" width="34" height="74" />
        <path d="M1060 112 H1094 M1060 136 H1094" fill="none" strokeOpacity=".5" />
        <path d="M1056 86 Q1056 50 1077 50 Q1098 50 1098 86 Z" fill="url(#sk-dome)" stroke="#ffe38a" />
        <path d="M1077 50 V28" fill="none" stroke="#ffe38a" />
        <circle cx="1077" cy="26" r="3.5" fill="#ffe38a" stroke="none" />

        {/* central gateway with scalloped arch */}
        <rect x="948" y="118" width="104" height="112" />
        <rect x="940" y="110" width="120" height="10" />
        <path d="M972 230 V176 a28 28 0 0 1 56 0 V230 Z" fill={INK} />
        <path d="M980 176 a20 20 0 0 1 40 0" fill="none" stroke="#22d3ee" strokeOpacity=".6" />
        {/* domed pavilion over the gate */}
        <rect x="982" y="92" width="36" height="18" />
        <path d="M976 92 Q976 62 1000 62 Q1024 62 1024 92 Z" fill="url(#sk-dome)" stroke="#ffe38a" />
        <path d="M1000 62 V44" fill="none" stroke="#ffe38a" />
        <circle cx="1000" cy="42" r="3.5" fill="#ffe38a" stroke="none" />
        {/* small chhatris on the gate parapet */}
        {[952, 1038].map((x) => (
          <g key={x}>
            <rect x={x} y="98" width="10" height="12" />
            <path d={`M${x - 2} 98 Q${x - 2} 84 ${x + 5} 84 Q${x + 12} 84 ${x + 12} 98 Z`} fill="url(#sk-dome)" stroke="#ffe38a" />
          </g>
        ))}

        {/* corner pavilions with domes */}
        {[814, 1146].map((x) => (
          <g key={x}>
            <rect x={x} y="116" width="40" height="90" />
            <rect x={x - 3} y="108" width="46" height="8" />
            <path d={`M${x + 2} 108 Q${x + 2} 78 ${x + 20} 78 Q${x + 38} 78 ${x + 38} 108 Z`} fill="url(#sk-dome)" stroke="#ffe38a" />
            <path d={`M${x + 20} 78 V62`} fill="none" stroke="#ffe38a" />
            <circle cx={x + 20} cy="60" r="3" fill="#ffe38a" stroke="none" />
            <path d={`M${x + 8} 206 V150 a12 12 0 0 1 24 0 V206 Z`} fill={INK} />
          </g>
        ))}

        {/* colonnade arches */}
        {archesX.map((x) => (
          <path key={x} d={`M${x} 206 V184 a8 8 0 0 1 16 0 V206 Z`} fill={INK} />
        ))}
      </g>
      {/* The palace is famous for being lit by thousands of bulbs */}
      <g stroke="#ffe38a" strokeLinecap="round" strokeWidth="3" strokeDasharray="0.1 9" fill="none">
        <path d="M820 160 H1180 M820 206 H1190 M940 110 H1060 M814 108 H854 M1146 108 H1186" />
      </g>

      {/* Glowing horizon line */}
      <rect x="0" y="228" width="1200" height="4" fill="url(#sk-glow)" />

      {/* Lit windows */}
      <g fill="#ffd45c" opacity=".85">
        {[
          [20, 200], [60, 205], [70, 180], [190, 170], [236, 205], [286, 205], [380, 140], [366, 190],
          [510, 140], [520, 170], [580, 180], [616, 148], [632, 200], [706, 140], [738, 170], [770, 175], [783, 200],
          [596, 118], [616, 90], [712, 200],
        ].map(([x, y], i) => <rect key={i} x={x} y={y} width="4" height="6" />)}
      </g>
    </svg>
  );
}
