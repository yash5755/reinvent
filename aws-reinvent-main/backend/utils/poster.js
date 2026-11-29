/**
 * Generates a personalised attendee poster SVG.
 * No external dependencies: pure SVG template string.
 * Returns the UTF-8 string; callers can Buffer.from(svg) it for email attachment.
 *
 * Layout (1080 × 1080px, 1:1 for LinkedIn / social):
 *   - Dark gradient background with accent glows
 *   - AWS re:Invent Watch & Build Party branding
 *   - Attendee name large in the centre
 *   - Event details bar at the bottom
 */
export function generatePoster(opts) {
  const { full_name = "Attendee", dateLabel = "Fri, 4 December 2026", timeLabel = "5:30 PM – 9:30 PM IST", venue = "Atmosphere, Mysuru" } = opts;

  // Truncate long names gracefully with a smaller font.
  const nameLen = full_name.length;
  const nameFontSize = nameLen <= 20 ? 72 : nameLen <= 30 ? 56 : 44;
  const sanitize = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" width="1080" height="1080" font-family="Arial, Helvetica, sans-serif">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07030d"/>
      <stop offset="100%" stop-color="#150828"/>
    </linearGradient>
    <linearGradient id="pinkgold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#ff1f8e"/>
      <stop offset="100%" stop-color="#ffc72e"/>
    </linearGradient>
    <linearGradient id="cyanfade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#22d3ee" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="glow1" cx="20%" cy="20%" r="50%">
      <stop offset="0%" stop-color="#ff1f8e" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#ff1f8e" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="80%" cy="75%" r="45%">
      <stop offset="0%" stop-color="#ffc72e" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#ffc72e" stop-opacity="0"/>
    </radialGradient>
    <filter id="blur4"><feGaussianBlur stdDeviation="4"/></filter>
    <clipPath id="card"><rect width="1080" height="1080" rx="32"/></clipPath>
  </defs>

  <!-- Background -->
  <rect width="1080" height="1080" fill="url(#bg)"/>
  <rect width="1080" height="1080" fill="url(#glow1)"/>
  <rect width="1080" height="1080" fill="url(#glow2)"/>

  <!-- Decorative grid lines -->
  <g opacity="0.06" stroke="#ffffff" stroke-width="1">
    <line x1="0" y1="216" x2="1080" y2="216"/>
    <line x1="0" y1="432" x2="1080" y2="432"/>
    <line x1="0" y1="648" x2="1080" y2="648"/>
    <line x1="0" y1="864" x2="1080" y2="864"/>
    <line x1="216" y1="0" x2="216" y2="1080"/>
    <line x1="432" y1="0" x2="432" y2="1080"/>
    <line x1="648" y1="0" x2="648" y2="1080"/>
    <line x1="864" y1="0" x2="864" y2="1080"/>
  </g>

  <!-- Top gradient bar -->
  <rect y="0" width="1080" height="8" fill="url(#pinkgold)"/>

  <!-- AWS + re:Invent wordmark area -->
  <text x="540" y="96" text-anchor="middle" fill="#ffc72e" font-size="18" font-weight="700" letter-spacing="8">AWS</text>
  <text x="540" y="168" text-anchor="middle" fill="white" font-size="90" font-weight="800" letter-spacing="-2">re:Invent</text>
  <text x="540" y="218" text-anchor="middle" font-size="26" font-weight="600" letter-spacing="2">
    <tspan fill="#ff80c0">Watch</tspan>
    <tspan fill="#fff"> &amp; </tspan>
    <tspan fill="#ffd45c">Build</tspan>
    <tspan fill="#fff"> Party</tspan>
  </text>

  <!-- Thin separator -->
  <rect x="200" y="244" width="680" height="2" rx="1" fill="url(#pinkgold)" opacity="0.5"/>

  <!-- "I'M ATTENDING" badge -->
  <rect x="300" y="280" width="480" height="52" rx="26" fill="none" stroke="url(#pinkgold)" stroke-width="2"/>
  <text x="540" y="314" text-anchor="middle" fill="white" font-size="20" font-weight="700" letter-spacing="4">I'M ATTENDING</text>

  <!-- Attendee name -->
  <text x="540" y="${460 + (72 - nameFontSize)}" text-anchor="middle" font-size="${nameFontSize}" font-weight="800" fill="url(#pinkgold)" filter="url(#blur4)" opacity="0.4">${sanitize(full_name)}</text>
  <text x="540" y="${460 + (72 - nameFontSize)}" text-anchor="middle" font-size="${nameFontSize}" font-weight="800" fill="url(#pinkgold)">${sanitize(full_name)}</text>

  <!-- Tagline -->
  <text x="540" y="540" text-anchor="middle" fill="#c4b9d9" font-size="22">Let&apos;s build something and connect!</text>

  <!-- Mysuru -->
  <text x="540" y="610" text-anchor="middle" fill="#22d3ee" font-size="38" font-weight="700" letter-spacing="3">MYSURU</text>
  <text x="540" y="650" text-anchor="middle" fill="#8f84a3" font-size="18">Fri, 4 Dec 2026 · Atmosphere, Mysuru</text>

  <!-- Decorative palace dome silhouette (simplified) -->
  <g fill="none" stroke="#ffd45c" stroke-width="1.5" opacity="0.2" transform="translate(390,680)">
    <rect x="0" y="40" width="300" height="60" rx="2"/>
    <path d="M60 40 V20 Q60 0 80 0 Q100 0 100 20 V40 Z"/>
    <path d="M130 40 V10 Q130 -15 150 -18 Q170 -15 170 10 V40 Z"/>
    <path d="M200 40 V20 Q200 0 220 0 Q240 0 240 20 V40 Z"/>
  </g>

  <!-- Bottom details bar -->
  <rect x="0" y="880" width="1080" height="200" fill="#0d0520" opacity="0.85"/>
  <rect x="0" y="880" width="1080" height="3" fill="url(#pinkgold)"/>

  <text x="540" y="940" text-anchor="middle" fill="#ffd45c" font-size="20" font-weight="700" letter-spacing="1">${sanitize(dateLabel)}</text>
  <text x="540" y="978" text-anchor="middle" fill="#c4b9d9" font-size="17">${sanitize(timeLabel)}</text>
  <text x="540" y="1016" text-anchor="middle" fill="#c4b9d9" font-size="17">📍 ${sanitize(venue)}</text>
  <text x="540" y="1055" text-anchor="middle" fill="#8f84a3" font-size="14">reinvent.awsmysuru.in</text>

  <!-- Bottom gradient bar -->
  <rect y="1072" width="1080" height="8" fill="url(#pinkgold)"/>
</svg>`;
}
