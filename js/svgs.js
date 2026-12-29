/* איורים מובנים (SVG) */
const SVGS = {
  refraction: `
  <div class="svg-pair">
    ${refr("מקדם שבירה קטן", 34, "זווית שבירה גדולה")}
    ${refr("מקדם שבירה גדול", 14, "זווית שבירה קטנה")}
  </div>`,

  lamps: lamps(["#ff3b3b", "#2fe07a", "#4b7dff"], ["R", "G", "B"], "#ffffff"),
  lampsUnknown: lamps(["#7f8db0", "#7f8db0", "#7f8db0"], ["?", "?", "?"], "#38e1ff"),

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

/* שלושה פנסים שמאירים אל אותה נקודה על הלוח */
function lamps(colors, labels, spot) {
  const xs = [70, 200, 330];
  return `<svg viewBox="0 0 400 210" class="lamps-svg" role="img" aria-label="שלושה מקורות אור מאירים אל אותה נקודה">
    <rect x="120" y="8" width="160" height="10" rx="3" fill="#e8eefc"/>
    ${xs.map((x, k) => `<polygon points="${x - 13},150 ${x + 13},150 232,18 168,18" fill="${colors[k]}" opacity=".32"/>`).join("")}
    <ellipse cx="200" cy="20" rx="34" ry="12" fill="${spot}" opacity=".95"/>
    ${xs.map((x, k) => `<path d="M${x - 20} 150 H${x + 20} L${x + 13} 168 V200 H${x - 13} V168Z" fill="#24314f" stroke="${colors[k]}" stroke-width="3"/>
      <text x="${x}" y="190" fill="#fff" font-size="18" font-weight="700" text-anchor="middle">${labels[k]}</text>`).join("")}
  </svg>`;
}

/* מבט מלמעלה: הקרן נכנסת למיכל מהצד, נשברת, ופוגעת בלוח המחיק.
   הזוויות מוגזמות לשם ההמחשה. */
function refr(title, angleDeg, label) {
  const tan = g => Math.tan(g * Math.PI / 180), inc = 42;
  const x1 = 84, x2 = 164, board = 226, y = 58;          // דופן כניסה, דופן יציאה, לוח, גובה האנך
  const yOut = y + (x2 - x1) * tan(angleDeg);
  const yHit = yOut + (board - x2) * tan(inc) * .75;
  const r = 34, a = angleDeg * Math.PI / 180;
  return `<figure class="refr">
    <svg viewBox="0 0 240 190" role="img" aria-label="${title}: ${label}">
      <rect x="${x1}" y="14" width="${x2 - x1}" height="162" rx="3" fill="#2a6fdb" opacity=".32" stroke="#9fb4d0" stroke-width="2"/>
      <rect x="${board}" y="6" width="8" height="180" rx="2" fill="#e8eefc"/>
      <line x1="14" y1="${y}" x2="${board}" y2="${y}" stroke="#ccc" stroke-dasharray="5 4"/>
      <polyline points="${x1 - 56},${y - 56 * tan(inc)} ${x1},${y} ${x2},${yOut.toFixed(1)} ${board},${yHit.toFixed(1)}" class="beam"/>
      <path d="M${x1 + r} ${y} A${r} ${r} 0 0 1 ${(x1 + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}" fill="none" stroke="#ffd54a" stroke-width="3.5"/>
      <circle cx="${board}" cy="${yHit.toFixed(1)}" r="6" fill="#ffd54a"/>
      <g fill="#cfe0ff" font-size="13" text-anchor="middle">
        <text x="34" y="${y + 17}">אנך</text><text x="124" y="168">נוזל</text><text x="40" y="168">אוויר</text><text x="204" y="24">לוח</text>
      </g>
    </svg>
    <figcaption><b>${title}</b><br>${label}</figcaption>
  </figure>`;
}
