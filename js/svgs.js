/* איורים מובנים (SVG) */
const SVGS = {
  refraction: `
  <div class="svg-pair">
    ${refr("מקדם שבירה קטן", 52, "זווית שבירה גדולה")}
    ${refr("מקדם שבירה גדול", 22, "זווית שבירה קטנה")}
  </div>`,

  rgb: `
  <svg viewBox="0 0 220 200" class="rgb-svg" role="img" aria-label="שלושה עיגולי אור חופפים: אדום, ירוק וכחול">
    <rect width="220" height="200" rx="16" fill="#05070d"/>
    <g style="mix-blend-mode:screen">
      <circle cx="110" cy="78" r="52" fill="#ff0000"/>
      <circle cx="80" cy="128" r="52" fill="#00ff00" style="mix-blend-mode:screen"/>
      <circle cx="140" cy="128" r="52" fill="#0000ff" style="mix-blend-mode:screen"/>
    </g>
    <text x="110" y="45" fill="#fff" font-size="13" text-anchor="middle">R</text>
    <text x="55" y="160" fill="#fff" font-size="13" text-anchor="middle">G</text>
    <text x="165" y="160" fill="#fff" font-size="13" text-anchor="middle">B</text>
  </svg>`,

  tankExit: tank(`
    <polyline points="0,140 22,128 95,58" class="beam"/>
    <polyline points="95,58 150,4" class="beam"/>
    <polyline points="95,58 150,110" class="beam faint"/>`),

  tankTIR: tank(`
    <polyline points="0,140 22,128 85,58 150,148 215,58 280,148 300,120" class="beam"/>`),

  tankStraight: tank(`
    <polyline points="0,150 320,20" class="beam"/>`),

  waterJet: waterJet()
};

function tank(inner) {
  return `<svg viewBox="0 0 320 165" class="tank-svg">
    <rect x="22" y="20" width="278" height="135" rx="4" fill="none" stroke="#9fb4d0" stroke-width="3"/>
    <rect x="23.5" y="58" width="275" height="95.5" fill="#2a6fdb" opacity=".35"/>
    <line x1="23" y1="58" x2="298" y2="58" stroke="#7fb2ff" stroke-width="2"/>
    ${inner}
  </svg>`;
}

/* זרם מים שיוצא מהבקבוק, והאור מוחזר בתוכו בזיגזג עד הכיור */
function waterJet() {
  const x0 = 118, y0 = 112, dx = 190, dy = 128, w = 11;   // ראשית הזרם, גודלו וחצי רוחבו
  const edge = (t, side) => {
    const nx = -2 * dy * t, ny = dx, n = Math.hypot(nx, ny);
    return [x0 + dx * t + side * w * nx / n, y0 + dy * t * t + side * w * ny / n];
  };
  const pt = p => p.map(v => v.toFixed(1)).join(",");
  const ts = Array.from({ length: 31 }, (_, k) => k / 30);
  const stream = [...ts.map(t => edge(t, -1)), ...ts.slice().reverse().map(t => edge(t, 1))].map(pt).join(" ");
  const hits = [.1, .24, .38, .51, .63, .74, .84, .93].map((t, k) => edge(t, (k % 2 ? -1 : 1) * .86));
  const beam = [[44, y0], [x0, y0 - 3], ...hits, edge(1, 0)].map(pt).join(" ");
  return `<svg viewBox="0 0 400 270" class="jet-svg" role="img" aria-label="זרם מים יוצא מהבקבוק וקרן האור מוחזרת בתוכו בזיגזג עד הכיור">
    <path d="M66 44 V30 H98 V44 Q118 50 118 66 V136 H46 V66 Q46 50 66 44Z" fill="#05070d" stroke="#9fb4d0" stroke-width="3"/>
    <rect x="49" y="60" width="66" height="73" fill="#2a6fdb" opacity=".3"/>
    <rect x="14" y="${y0 - 11}" width="30" height="22" rx="4" fill="#5b6b8c" stroke="#cfe0ff" stroke-width="2"/>
    <path d="M34 138 H130 V148 H34Z" fill="#24314f"/>
    <path d="M232 196 V246 Q232 258 244 258 H372 Q384 258 384 246 V196" fill="none" stroke="#cfe0ff" stroke-width="4"/>
    <rect x="284" y="${y0 + dy}" width="48" height="14" rx="2" fill="#fffdf4"/>
    <polygon points="${stream}" fill="#2a6fdb" opacity=".5" stroke="#7fb2ff" stroke-width="1.5"/>
    <polyline points="${beam}" class="beam uv"/>
    <g fill="#cfe0ff" font-size="14" text-anchor="middle">
      <text x="82" y="20">בקבוק</text><text x="24" y="92">פנס</text>
      <text x="262" y="112">זרם מים</text><text x="356" y="186">כיור</text>
    </g>
  </svg>`;
}

function refr(title, angleDeg, label) {
  // קרן פוגעת ב-40° מהנורמל, נשברת בזווית angleDeg
  const cx = 100, cy = 90, L = 80;
  const a1 = 40 * Math.PI / 180, a2 = angleDeg * Math.PI / 180;
  const x1 = cx - L * Math.sin(a1), y1 = cy - L * Math.cos(a1);
  const x2 = cx + L * Math.sin(a2), y2 = cy + L * Math.cos(a2);
  // קשת זווית השבירה
  const r = 30;
  const ax = cx + r * Math.sin(a2), ay = cy + r * Math.cos(a2);
  return `<figure class="refr">
    <svg viewBox="0 0 200 180">
      <rect x="0" y="90" width="200" height="90" fill="#2a6fdb" opacity=".3"/>
      <line x1="0" y1="90" x2="200" y2="90" stroke="#7fb2ff" stroke-width="2"/>
      <line x1="100" y1="5" x2="100" y2="175" stroke="#ccc" stroke-dasharray="5 4"/>
      <line x1="${x1}" y1="${y1}" x2="${cx}" y2="${cy}" class="beam"/>
      <line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" class="beam"/>
      <path d="M100 ${cy + r} A ${r} ${r} 0 0 0 ${ax} ${ay}" fill="none" stroke="#ffd54a" stroke-width="3"/>
      <text x="192" y="22" fill="#cfe0ff" font-size="12">אוויר</text>
      <text x="192" y="170" fill="#cfe0ff" font-size="12">נוזל</text>
    </svg>
    <figcaption><b>${title}</b><br>${label}</figcaption>
  </figure>`;
}
