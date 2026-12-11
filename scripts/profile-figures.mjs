/* Animated pure-SVG + CSS figures for the GitHub profile (no scripts, GitHub-safe).
   - bannerSvg: Midnight Obsidian & Electric Amber ML-to-Production Loop across 4 stations
     (Ingest -> Detect -> Retrieve -> Ship) with feedback telemetry and 2-cycle rhythm.
   - topicTiles: Three connected focus-area tiles joined by a flowing dashed conduit.
   With prefers-reduced-motion both render a meaningful still frame with zero animation. */

/* ---------- keyframe helpers: positions are percentages of one loop ---------- */
const pc = (v) => `${+(+v).toFixed(2)}%`;
const frames = (name, pts) => `@keyframes ${name}{${pts.map(([p, css]) => `${pc(p)}{${css}}`).join("")}}`;

/* visible inside each [from, to] window, hidden elsewhere */
const shown = (name, wins, hi = 1, f = 0.8) => {
  const pts = [];
  if (wins[0][0] > 0) pts.push([0, "opacity:0"]);
  for (const [a, b] of wins) {
    pts.push([a, "opacity:0"], [a + f, `opacity:${hi}`], [b - f, `opacity:${hi}`], [b, "opacity:0"]);
  }
  if (wins[wins.length - 1][1] < 100) pts.push([100, "opacity:0"]);
  return frames(name, pts);
};

/* active glow border for a station across two cycles */
const glow = (name, wins, lo = 0.16, hi = 0.95, f = 1.0) => {
  const pts = [];
  if (wins[0][0] > 0) pts.push([0, `stroke-opacity:${lo}`]);
  for (const [a, b] of wins) {
    pts.push([a, `stroke-opacity:${lo}`], [a + f, `stroke-opacity:${hi}`], [b - f, `stroke-opacity:${hi}`], [b, `stroke-opacity:${lo}`]);
  }
  if (wins[wins.length - 1][1] < 100) pts.push([100, `stroke-opacity:${lo}`]);
  return frames(name, pts);
};

/* horizontal travel pulse from 0 -> dx during two cycle windows */
const pulseX = (name, wins, dx) => {
  const pts = [[0, "opacity:0;transform:translateX(0)"]];
  for (const [a, b] of wins) {
    const mid1 = a + (b - a) * 0.15;
    const mid2 = b - (b - a) * 0.15;
    pts.push(
      [a, "opacity:0;transform:translateX(0)"],
      [mid1, `opacity:1;transform:translateX(${(dx * 0.15).toFixed(1)}px)`],
      [mid2, `opacity:1;transform:translateX(${(dx * 0.85).toFixed(1)}px)`],
      [b, `opacity:0;transform:translateX(${dx}px)`],
    );
  }
  pts.push([100, `opacity:0;transform:translateX(${dx}px)`]);
  return frames(name, pts);
};

/* Wraps to the width, then narrows while line count stays the same so the last line is balanced. */
export const even = (wrapW, s, max) => {
  let best = wrapW(s, max);
  for (let m = max - 1; m > max / 2; m--) {
    const w = wrapW(s, m);
    if (w.length > best.length) break;
    best = w;
  }
  return best;
};

/* ---------- banner: Midnight Obsidian & Electric Amber ML-to-Production Loop ---------- */
const LOOP_S = 24;
const W = 1280;
const H = 576;

/* Two full pipeline passes inside 0..100%:
   Cycle 1: 0..50%  (Ingest 0-12, Detect 12-25, Retrieve 25-37, Ship 37-50)
   Cycle 2: 50..100% (Ingest 50-62, Detect 62-75, Retrieve 75-87, Ship 87-100) */
const P = {
  s1: [[0, 12], [50, 62]],
  s2: [[12, 25], [62, 75]],
  s3: [[25, 37], [75, 87]],
  s4: [[37, 50], [87, 100]],
};

export function bannerSvg(svg, C, { ex, tw, wrapW, lines }) {
  const motion = [];
  const keys = [];
  const T = `${LOOP_S}s`;
  const run = (sel, name, ease = "linear") => motion.push(`${sel}{animation:${name} ${T} ${ease} infinite}`);

  /* Left header: eyebrow chip, name, 2-line lead */
  const chipW = Math.round(48 + tw(C.eyebrow, 10.6));
  const left = `
<rect x="64" y="34" width="${chipW}" height="36" rx="18" fill="#f5b841" fill-opacity=".1" stroke="#f5b841" stroke-opacity=".42"/>
<circle cx="84" cy="52" r="5" fill="#34d399"/>
<text x="98" y="58" class="m" font-size="17" fill="#f5e2ba">${ex(C.eyebrow)}</text>
<text x="64" y="156" font-size="88" font-weight="700" letter-spacing="-3" fill="#f4f1ea">${ex(C.nameHead)}<tspan fill="#f5b841">${ex(C.nameTail)}</tspan></text>
${lines(C.lead, 64, 208, 38, 'font-size="27" font-weight="500" letter-spacing="-.4" fill="#d8d4cb"')}`;

  /* Right header: loop rail + animated step pills + captions */
  const X0 = 740;
  const CW = 476;
  const steps = C.loop.steps.map((s, i) => `${i + 1} ${s}`);
  const ws = steps.map((s) => Math.round(30 + tw(s, 10.0)));
  const gap = Math.max(6, Math.min(10, Math.floor((CW - ws.reduce((a, b) => a + b, 0)) / (steps.length - 1))));
  let cx = X0;
  const rail = steps.map((s, i) => {
    const w = ws[i];
    const tx = `x="${w / 2}" y="24.5" text-anchor="middle" font-size="17" font-weight="600"`;
    const g = `<g transform="translate(${cx} 106)">
      <rect width="${w}" height="36" rx="18" fill="#151824" stroke="#f4f1ea" stroke-opacity=".2"/>
      <text ${tx} fill="#a8a49c">${ex(s)}</text>
      <g class="on p${i + 1}">
        <rect width="${w}" height="36" rx="18" fill="#f5b841"/>
        <text ${tx} fill="#0e1017">${ex(s)}</text>
      </g>
    </g>`;
    cx += w + gap;
    return g;
  }).join("");

  const caps = C.loop.caps
    .map((c, i) => `<g class="cap p${i + 1}">${lines(even(wrapW, c, 44), X0, 184, 28, 'font-size="20" fill="#ebe7de"')}</g>`)
    .join("");
  const cycles = [1, 2]
    .map((k) => `<text class="yr y${k} m" x="${X0 + CW}" y="88" text-anchor="end" font-size="16.5" letter-spacing="1.4" fill="#ebe7de">${ex(C.loop.cycle(k))}</text>`)
    .join("");

  const side = `
<text x="${X0 + CW}" y="50" text-anchor="end" class="m" font-size="14" fill="#85838f">${ex(C.loop.note)}</text>
<text x="${X0}" y="88" class="m" font-size="16.5" letter-spacing="1.5" fill="#f5b841">${ex(C.loop.head)}</text>
${cycles}${rail}${caps}`;

  keys.push(
    shown("p1", P.s1),
    shown("p2", P.s2),
    shown("p3", P.s3),
    shown("p4", P.s4),
    shown("y1", [[0, 50]]),
    shown("y2", [[50, 100]]),
  );
  for (const k of ["p1", "p2", "p3", "p4", "y1", "y2"]) run(`.${k}`, k);

  /* ---------- Bottom Pipeline Scene (4 stations + conduits + feedback return) ---------- */
  const SY = 292;
  const SH = 192;

  /* Station coordinates: [x, width, accent, key, tag] */
  const S1 = { x: 64, w: 234, c: "#94a3b8", tag: "01 · INGEST" };
  const S2 = { x: 368, w: 240, c: "#f5b841", tag: "02 · DETECT" };
  const S3 = { x: 678, w: 240, c: "#c4b5fd", tag: "03 · RETRIEVE" };
  const S4 = { x: 988, w: 228, c: "#34d399", tag: "04 · SHIP" };

  keys.push(
    glow("g1", P.s1),
    glow("g2", P.s2),
    glow("g3", P.s3),
    glow("g4", P.s4),
  );
  for (let i = 1; i <= 4; i++) run(`.st${i}`, `g${i}`);

  /* Station 1: Ingest — live camera frame + sensor signal bars + stream packets */
  const st1 = `
<g transform="translate(${S1.x} ${SY})">
  <rect width="${S1.w}" height="${SH}" rx="20" fill="#121520" stroke="${S1.c}" stroke-width="1.6" class="st st1"/>
  <text x="18" y="30" class="m" font-size="13" font-weight="600" letter-spacing="1" fill="#a8b3c7">${S1.tag}</text>
  <circle cx="${S1.w - 22}" cy="25" r="4" fill="#94a3b8" class="ind p1"/>
  <!-- Stream rows -->
  <rect x="18" y="48" width="198" height="36" rx="10" fill="#191d2c" stroke="#2c334a"/>
  <circle cx="36" cy="66" r="7" fill="none" stroke="#94a3b8" stroke-width="1.8"/>
  <circle cx="36" cy="66" r="2.5" fill="#f5b841"/>
  <text x="52" y="70" class="m" font-size="12.5" fill="#d8d4cb">camera.frame</text>
  <rect x="166" y="61" width="38" height="10" rx="5" fill="#94a3b8" fill-opacity=".28"/>
  <rect x="166" y="61" width="26" height="10" rx="5" fill="#f5b841" class="bar1"/>

  <rect x="18" y="94" width="198" height="36" rx="10" fill="#191d2c" stroke="#2c334a"/>
  <path d="M29 116l5-8 5 4 6-10" fill="none" stroke="#c4b5fd" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="52" y="116" class="m" font-size="12.5" fill="#d8d4cb">events.stream</text>
  <rect x="166" y="107" width="38" height="10" rx="5" fill="#94a3b8" fill-opacity=".28"/>
  <rect x="166" y="107" width="32" height="10" rx="5" fill="#c4b5fd" class="bar2"/>

  <rect x="18" y="140" width="198" height="34" rx="10" fill="#191d2c" stroke="#2c334a"/>
  <circle cx="36" cy="157" r="4" fill="#34d399"/>
  <circle cx="36" cy="157" r="8" fill="none" stroke="#34d399" stroke-opacity=".45"/>
  <text x="52" y="161" class="m" font-size="12.5" fill="#d8d4cb">gps.sqlite.wal</text>
</g>`;

  /* Station 2: Detect — Computer Vision viewport with scanning beam + YOLO bbox + confidence */
  const st2 = `
<g transform="translate(${S2.x} ${SY})">
  <rect width="${S2.w}" height="${SH}" rx="20" fill="#121520" stroke="${S2.c}" stroke-width="1.6" class="st st2"/>
  <text x="18" y="30" class="m" font-size="13" font-weight="600" letter-spacing="1" fill="#f5b841">${S2.tag}</text>
  <text x="${S2.w - 18}" y="30" text-anchor="end" class="m" font-size="12" fill="#9e998f">YOLO</text>
  <!-- Vision viewport -->
  <rect x="18" y="46" width="204" height="128" rx="12" fill="#0b0d14" stroke="#292d3e"/>
  <!-- Subtle scene shapes (food bowl + item / target silhouettes) -->
  <circle cx="88" cy="116" r="34" fill="#1c2233" stroke="#343d58" stroke-width="1.5"/>
  <circle cx="88" cy="116" r="21" fill="#252d42"/>
  <rect x="142" y="84" width="52" height="58" rx="10" fill="#1b2030" stroke="#343d58" stroke-width="1.5"/>
  <!-- Scanning laser line -->
  <line x1="22" y1="54" x2="218" y2="54" stroke="#f5b841" stroke-width="2" stroke-opacity=".85" class="scan"/>
  <!-- YOLO bounding boxes (animated pop during Detect, visible in static frame) -->
  <g class="bbox">
    <rect x="48" y="76" width="80" height="80" rx="6" fill="#f5b841" fill-opacity=".12" stroke="#f5b841" stroke-width="2"/>
    <rect x="48" y="58" width="70" height="18" rx="4" fill="#f5b841"/>
    <text x="83" y="71" text-anchor="middle" class="m" font-size="11.5" font-weight="700" fill="#0d0f15">OBJ 0.98</text>
    <rect x="137" y="78" width="62" height="70" rx="6" fill="#34d399" fill-opacity=".1" stroke="#34d399" stroke-width="1.8" stroke-dasharray="4 3"/>
    <rect x="137" y="60" width="56" height="18" rx="4" fill="#34d399"/>
    <text x="165" y="73" text-anchor="middle" class="m" font-size="11" font-weight="700" fill="#062217">OK 0.95</text>
  </g>
</g>`;

  /* Station 3: Retrieve — Hybrid RAG vector constellation (pgvector + TF-IDF -> top-k) */
  const st3 = `
<g transform="translate(${S3.x} ${SY})">
  <rect width="${S3.w}" height="${SH}" rx="20" fill="#121520" stroke="${S3.c}" stroke-width="1.6" class="st st3"/>
  <text x="18" y="30" class="m" font-size="13" font-weight="600" letter-spacing="1" fill="#c4b5fd">${S3.tag}</text>
  <text x="${S3.w - 18}" y="30" text-anchor="end" class="m" font-size="12" fill="#9e998f">pgvector</text>
  <!-- Embedding field -->
  <rect x="18" y="46" width="204" height="92" rx="12" fill="#0b0d14" stroke="#292d3e"/>
  <!-- Background corpus dots -->
  <circle cx="44" cy="70" r="3" fill="#475569"/><circle cx="72" cy="118" r="3" fill="#475569"/>
  <circle cx="116" cy="64" r="3" fill="#475569"/><circle cx="156" cy="122" r="3" fill="#475569"/>
  <circle cx="196" cy="112" r="3" fill="#475569"/><circle cx="62" cy="96" r="3" fill="#475569"/>
  <!-- Retrieval rays -->
  <g class="rays">
    <path d="M98 92L144 74M98 92L168 96M98 92L134 116" stroke="#c4b5fd" stroke-width="1.8" stroke-dasharray="4 4"/>
    <circle cx="144" cy="74" r="6" fill="#c4b5fd"/><circle cx="168" cy="96" r="6" fill="#f5b841"/><circle cx="134" cy="116" r="5" fill="#c4b5fd"/>
  </g>
  <!-- Query point -->
  <circle cx="98" cy="92" r="11" fill="#c4b5fd" fill-opacity=".18" stroke="#c4b5fd" stroke-width="1.5"/>
  <circle cx="98" cy="92" r="4.5" fill="#f4f1ea"/>
  <!-- Ranked context bar -->
  <rect x="18" y="146" width="204" height="28" rx="8" fill="#191d2c" stroke="#2c334a"/>
  <text x="28" y="164" class="m" font-size="11.5" fill="#c4b5fd">top-3</text>
  <rect x="76" y="155" width="46" height="10" rx="5" fill="#c4b5fd" class="rk"/>
  <rect x="128" y="155" width="38" height="10" rx="5" fill="#f5b841" class="rk"/>
  <rect x="172" y="155" width="36" height="10" rx="5" fill="#34d399" class="rk"/>
</g>`;

  /* Station 4: Ship — Production Web + Mobile UI lighting up with 200 OK */
  const st4 = `
<g transform="translate(${S4.x} ${SY})">
  <rect width="${S4.w}" height="${SH}" rx="20" fill="#121520" stroke="${S4.c}" stroke-width="1.6" class="st st4"/>
  <text x="18" y="30" class="m" font-size="13" font-weight="600" letter-spacing="1" fill="#34d399">${S4.tag}</text>
  <!-- Mini web browser -->
  <rect x="18" y="48" width="124" height="126" rx="10" fill="#0b0d14" stroke="#2c334a"/>
  <rect x="18" y="48" width="124" height="22" rx="10" fill="#181c2b"/>
  <circle cx="30" cy="59" r="3" fill="#fb7185"/><circle cx="40" cy="59" r="3" fill="#f5b841"/><circle cx="50" cy="59" r="3" fill="#34d399"/>
  <rect x="28" y="80" width="104" height="28" rx="6" fill="#171d2c" stroke="#34d399" stroke-opacity=".5" class="shipcard"/>
  <text x="80" y="98" text-anchor="middle" class="m" font-size="11.5" font-weight="600" fill="#34d399">200 OK · 42ms</text>
  <rect x="28" y="118" width="68" height="10" rx="4" fill="#334155"/>
  <rect x="28" y="136" width="96" height="10" rx="4" fill="#273045"/>
  <rect x="28" y="154" width="54" height="10" rx="4" fill="#f5b841" fill-opacity=".6"/>
  <!-- Mini mobile device -->
  <rect x="152" y="58" width="58" height="116" rx="12" fill="#0b0d14" stroke="#2c334a" stroke-width="1.5"/>
  <rect x="172" y="65" width="18" height="3.5" rx="2" fill="#334155"/>
  <rect x="160" y="78" width="42" height="36" rx="6" fill="#171d2c" stroke="#f5b841" stroke-opacity=".55" class="shipcard"/>
  <circle cx="181" cy="96" r="9" fill="#34d399" fill-opacity=".2" stroke="#34d399" stroke-width="1.6"/>
  <path d="M177 96l3 3 5-6" fill="none" stroke="#34d399" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="160" y="124" width="42" height="8" rx="3" fill="#334155"/>
  <rect x="160" y="138" width="32" height="8" rx="3" fill="#273045"/>
  <rect x="160" y="152" width="42" height="10" rx="4" fill="#34d399" fill-opacity=".75"/>
</g>`;

  /* Conduits between stations + animated signal packets + bottom feedback return */
  const CY = SY + SH / 2;
  const c1x = S1.x + S1.w;
  const c2x = S2.x + S2.w;
  const c3x = S3.x + S3.w;
  const gapW = S2.x - c1x;

  const conduits = `
<path class="cond" d="M${c1x} ${CY}H${S2.x}M${c2x} ${CY}H${S3.x}M${c3x} ${CY}H${S4.x}"/>
<path d="M${S2.x - 8} ${CY - 5}l8 5-8 5M${S3.x - 8} ${CY - 5}l8 5-8 5M${S4.x - 8} ${CY - 5}l8 5-8 5" fill="none" stroke="#64748b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="${c1x + 4}" cy="${CY}" r="5" fill="#f5b841" class="pk pk1"/>
<circle cx="${c2x + 4}" cy="${CY}" r="5" fill="#c4b5fd" class="pk pk2"/>
<circle cx="${c3x + 4}" cy="${CY}" r="5" fill="#34d399" class="pk pk3"/>
<!-- Feedback loop returning from Ship back to Ingest -->
<path class="fb" d="M${S4.x + S4.w / 2} ${SY + SH}v18a12 12 0 0 1-12 12H${S1.x + S1.w / 2 + 12}a12 12 0 0 1-12-12v-16"/>
<path d="M${S1.x + S1.w / 2 - 5} ${SY + SH + 8}l5-7 5 7" fill="none" stroke="#f5b841" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;

  /* Signal keyframes */
  keys.push(
    pulseX("pk1", [[9, 14], [59, 64]], gapW - 10),
    pulseX("pk2", [[22, 27], [72, 77]], gapW - 10),
    pulseX("pk3", [[34, 39], [84, 89]], gapW - 10),
    frames("scan", [
      [0, "opacity:0;transform:translateY(0)"],
      [12, "opacity:0;transform:translateY(0)"],
      [14, "opacity:.9;transform:translateY(10px)"],
      [22, "opacity:.9;transform:translateY(112px)"],
      [25, "opacity:0;transform:translateY(116px)"],
      [62, "opacity:0;transform:translateY(0)"],
      [64, "opacity:.9;transform:translateY(10px)"],
      [72, "opacity:.9;transform:translateY(112px)"],
      [75, "opacity:0;transform:translateY(116px)"],
      [100, "opacity:0;transform:translateY(116px)"],
    ]),
    shown("bbox", [[15, 48], [65, 98]], 1, 1.2),
    shown("rays", [[26, 48], [76, 98]], 1, 1.2),
    shown("shipcard", [[38, 49.5], [88, 99.5]], 1, 1.0),
    `@keyframes cond{to{stroke-dashoffset:-24}}`,
    `@keyframes fb{to{stroke-dashoffset:28}}`,
  );
  run(".pk1", "pk1");
  run(".pk2", "pk2");
  run(".pk3", "pk3");
  run(".scan", "scan", "ease-in-out");
  run(".bbox", "bbox");
  run(".rays", "rays");
  run(".shipcard", "shipcard");
  motion.push(`.cond{animation:cond 1.6s linear infinite}.fb{animation:fb 2.4s linear infinite}`);

  /* Bottom legend */
  const LY = H - 20;
  const legendItems = [
    ["#94a3b8", C.loop.legend.ingest],
    ["#f5b841", C.loop.legend.detect],
    ["#c4b5fd", C.loop.legend.rag],
    ["#34d399", C.loop.legend.ship],
    ["#f5b841", C.loop.legend.loop, true],
  ];
  let lx = 64;
  let legend = "";
  for (const [col, lab, dashed] of legendItems) {
    if (dashed) {
      legend += `<line x1="${lx}" y1="${LY - 5}" x2="${lx + 18}" y2="${LY - 5}" stroke="${col}" stroke-width="2" stroke-dasharray="4 3"/>`;
      legend += `<text x="${lx + 26}" y="${LY}" class="m" font-size="14.5" fill="#9a98a6">${ex(lab)}</text>`;
      lx += 26 + tw(lab, 9.2) + 28;
    } else {
      legend += `<rect x="${lx}" y="${LY - 11}" width="12" height="12" rx="3" fill="${col}"/>`;
      legend += `<text x="${lx + 20}" y="${LY}" class="m" font-size="14.5" fill="#9a98a6">${ex(lab)}</text>`;
      lx += 20 + tw(lab, 9.2) + 28;
    }
  }

  /* Background geometry: obsidian gradient, micro dot grid, subtle architectural orbits */
  const orbits = Array.from({ length: 5 }, (_, j) =>
    `<ellipse class="cn" cx="1050" cy="110" rx="${110 + j * 68}" ry="${48 + j * 34}" transform="rotate(-14 1050 110)"/>`,
  ).join("");

  const body = `<defs>
<clipPath id="br"><rect width="${W}" height="${H}" rx="28"/></clipPath>
<pattern id="bd" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="14" cy="14" r="1" fill="#f4f1ea" opacity=".08"/></pattern>
<radialGradient id="bh" cx=".84" cy=".06" r="1.05"><stop offset="0" stop-color="#221f35"/><stop offset=".48" stop-color="#11131d"/><stop offset="1" stop-color="#090a0f"/></radialGradient>
<radialGradient id="ag" cx=".18" cy=".28" r=".55"><stop offset="0" stop-color="#f5b841" stop-opacity=".11"/><stop offset="1" stop-color="#f5b841" stop-opacity="0"/></radialGradient>
</defs>
<g clip-path="url(#br)">
<rect width="${W}" height="${H}" fill="url(#bh)"/>
<rect width="${W}" height="${H}" fill="url(#ag)"/>
<rect width="${W}" height="${H}" fill="url(#bd)"/>
${orbits}
<line x1="64" y1="264" x2="1216" y2="264" stroke="#f4f1ea" stroke-opacity=".07"/>
${conduits}
${st1}${st2}${st3}${st4}
${legend}
${left}
${side}
</g>`;

  /* Default static frame (prefers-reduced-motion): Step 2 active, bbox + rays + shipcard visible */
  const base = `.cn{fill:none;stroke:#f5b841;opacity:.055}
.cond{fill:none;stroke:#64748b;stroke-width:1.8;stroke-dasharray:6 6;stroke-opacity:.65}
.fb{fill:none;stroke:#f5b841;stroke-width:1.5;stroke-dasharray:5 6;stroke-opacity:.42}
.st{stroke-opacity:.28}.st2,.st4{stroke-opacity:.75}
.on,.cap,.yr,.pk,.scan,.ind{opacity:0}
.p2,.y1,.bbox,.rays,.shipcard{opacity:1}`;

  return svg(
    W,
    H,
    body,
    C.bannerAlt,
    `${base}\n@media (prefers-reduced-motion:no-preference){${motion.join("")}}\n${keys.join("")}`,
  );
}

/* ---------- focus-area tiles (3 connected animated cards) ---------- */
const TW_ = 405;
const TG = 12;
const PADX = 28;
const FIGW = TW_ - 2 * PADX;
const FIGH = 116;

const FIGS = {
  /* Computer Vision & Deep Learning: camera viewfinder + scanning beam + YOLO box */
  vision: (fg, mu, fig) => `
<rect x="6" y="10" width="204" height="96" rx="12" fill="${fg}" fill-opacity=".05" stroke="${fg}" stroke-width="1.8"/>
<path d="M22 24h14M22 24v14M194 24h-14M194 24v14M22 92h14M22 92v-14M194 92h-14M194 92v-14" fill="none" stroke="${fg}" stroke-width="1.8" stroke-linecap="round"/>
<circle cx="84" cy="60" r="22" fill="${fg}" fill-opacity=".1" stroke="${fg}" stroke-width="1.6"/>
<rect x="54" y="32" width="60" height="56" rx="6" fill="none" stroke="${fg}" stroke-width="2" stroke-dasharray="4 3" class="pulse"/>
<line x1="18" y1="30" x2="198" y2="30" stroke="${fg}" stroke-width="1.8" stroke-opacity=".65" class="vscan"/>
<rect x="128" y="34" width="60" height="22" rx="6" fill="${fg}"/>
<text x="158" y="49" text-anchor="middle" class="m" font-size="13" font-weight="600" fill="#f4ede1">${fig.score}</text>
<path class="fl" d="M210 58H256" stroke="${fg}"/>
<path d="M250 53l7 5-7 5" fill="none" stroke="${fg}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="262" y="24" width="84" height="68" rx="12" fill="${fg}" fill-opacity=".08" stroke="${fg}" stroke-width="1.8"/>
<text x="304" y="53" text-anchor="middle" class="m" font-size="13.5" font-weight="600" fill="${fg}">YOLO</text>
<text x="304" y="74" text-anchor="middle" class="m" font-size="12" fill="${mu}">${fig.frame}</text>`,

  /* Hybrid Retrieval & NLP: query splitting across dense (pgvector) & sparse (TF-IDF) to top-k */
  rag: (fg, mu, fig) => `
<circle cx="24" cy="58" r="18" fill="${fg}" fill-opacity=".1" stroke="${fg}" stroke-width="1.8"/>
<text x="24" y="63" text-anchor="middle" class="m" font-size="14" font-weight="700" fill="${fg}">Q</text>
<path class="fl" d="M42 52C82 26 116 26 146 26M42 64C82 90 116 90 146 90" stroke="${fg}"/>
<rect x="146" y="10" width="86" height="32" rx="9" fill="${fg}" fill-opacity=".08" stroke="${fg}" stroke-width="1.8"/>
<text x="189" y="31" text-anchor="middle" class="m" font-size="13" font-weight="600" fill="${fg}">${fig.dense}</text>
<rect x="146" y="74" width="86" height="32" rx="9" fill="${fg}" fill-opacity=".08" stroke="${fg}" stroke-width="1.8"/>
<text x="189" y="95" text-anchor="middle" class="m" font-size="13" font-weight="600" fill="${fg}">${fig.sparse}</text>
<path class="fl" d="M232 26C256 26 266 48 286 54M232 90C256 90 266 68 286 62" stroke="${fg}"/>
<rect x="286" y="24" width="62" height="68" rx="12" fill="${fg}"/>
<text x="317" y="54" text-anchor="middle" class="m" font-size="13.5" font-weight="700" fill="#ddd6fe">${fig.ranked}</text>
<rect x="298" y="64" width="38" height="5" rx="2.5" fill="#ddd6fe" fill-opacity=".8"/>
<rect x="298" y="74" width="26" height="5" rx="2.5" fill="#ddd6fe" fill-opacity=".55"/>`,

  /* Production Web & Mobile Systems: API shield <-> Web + Mobile clients */
  systems: (fg, mu, fig) => `
<rect x="6" y="22" width="90" height="72" rx="14" fill="${fg}" fill-opacity=".1" stroke="${fg}" stroke-width="1.8"/>
<text x="51" y="53" text-anchor="middle" class="m" font-size="15" font-weight="700" fill="${fg}">${fig.api}</text>
<text x="51" y="73" text-anchor="middle" class="m" font-size="12" fill="${mu}">LOCK · JWT</text>
<path class="fl" d="M96 42C146 14 198 14 246 38" stroke="${fg}"/>
<path d="M240 31l7 7-9 2" fill="none" stroke="${fg}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
<path class="fl" d="M246 78C198 102 146 102 96 74" stroke="${fg}"/>
<path d="M103 82l-7-8 9-1" fill="none" stroke="${fg}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
<text x="171" y="63" text-anchor="middle" class="m" font-size="13.5" font-weight="700" fill="${fg}">${fig.ok}</text>
<rect x="252" y="16" width="54" height="84" rx="10" fill="${fg}" fill-opacity=".08" stroke="${fg}" stroke-width="1.8"/>
<rect x="260" y="28" width="38" height="10" rx="3" fill="${fg}" fill-opacity=".55"/>
<rect x="260" y="45" width="38" height="18" rx="4" fill="${fg}" fill-opacity=".2"/>
<rect x="260" y="70" width="26" height="8" rx="3" fill="${fg}" fill-opacity=".4"/>
<rect x="314" y="28" width="34" height="66" rx="8" fill="${fg}" fill-opacity=".12" stroke="${fg}" stroke-width="1.8"/>
<circle cx="331" cy="84" r="3" fill="${fg}"/>`,
};

const TILE_CSS = `.fl{fill:none;stroke-width:1.8;stroke-linecap:round;stroke-dasharray:4 8}
@media (prefers-reduced-motion:no-preference){.fl{animation:fl 1.2s linear infinite}.vscan{animation:vscan 2.8s ease-in-out infinite alternate}.pulse{animation:pulse 2.2s ease-in-out infinite}}
@keyframes fl{to{stroke-dashoffset:-12}}@keyframes vscan{from{transform:translateY(0)}to{transform:translateY(56px)}}@keyframes pulse{0%,100%{stroke-opacity:.95}50%{stroke-opacity:.35}}`;

export function topicTiles(svg, C, topics, { ex, wrapW, lines, PAL }) {
  const fig = Object.fromEntries(Object.entries(C.fig).map(([k, v]) => [k, ex(v)]));
  const built = topics.map((t, i) => {
    const [bg, fg, mu] = PAL[t.pal];
    const last = i === topics.length - 1;
    const tl = even(wrapW, t.title, Math.floor(FIGW / 17.6));
    const ql = even(wrapW, t.q, Math.floor(FIGW / 11.4));
    const hl = even(wrapW, t.how, Math.floor(FIGW / 10.0));
    const textH = tl.length * 35 + 6 + ql.length * 28 + 8 + hl.length * 25;
    const h = 76 + FIGH + 28 + textH + 20;
    const alt = `${t.title}. ${t.q} ${t.how}`;
    const draw = (Ht) => {
      const slack = Ht - h;
      let y = 76 + FIGH + 28 + slack + 28;
      let b = "";
      b += lines(tl, PADX, y, 35, `font-size="29" font-weight="600" letter-spacing="-.7" fill="${fg}"`);
      y += tl.length * 35 + 6;
      b += lines(ql, PADX, y - 6, 28, `font-size="20" font-weight="500" fill="${fg}"`);
      y += ql.length * 28 + 8;
      b += lines(hl, PADX, y - 8, 25, `font-size="18" fill="${mu}"`);
      const Wt = TW_ + (last ? 0 : TG);
      const x0 = i ? 0 : 64;
      const line =
        `<path class="fl" d="M${x0} 40H${last ? TW_ - 34 : TW_}" stroke="${fg}" stroke-opacity=".58"/>` +
        (last
          ? `<path d="M-9 -5L0 0-9 5" transform="translate(${TW_ - 30} 40)" fill="none" stroke="${fg}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
          : `<path class="fl" d="M${TW_} 40H${Wt}" stroke="#64748b"/>`);
      const num = `<circle cx="46" cy="40" r="18" fill="${fg}"/><text x="46" y="45.5" text-anchor="middle" class="m" font-size="15.5" font-weight="600" fill="${bg}">${String(i + 1).padStart(2, "0")}</text>`;
      return svg(
        Wt,
        Ht,
        `<rect width="${TW_}" height="${Ht}" rx="28" fill="${bg}"/>${line}${num}<g transform="translate(${PADX} ${76 + slack / 2})">${FIGS[t.key](fg, mu, fig)}</g>${b}`,
        alt,
        TILE_CSS,
      );
    };
    return { t, h, draw, alt };
  });

  const Ht = Math.max(...built.map((b) => b.h));
  const total = topics.length * TW_ + (topics.length - 1) * TG;
  return built.map((b, i) => ({
    key: b.t.key,
    href: b.t.href,
    file: `topic-${b.t.key}.svg`,
    svg: b.draw(Ht),
    share: (TW_ + (i === topics.length - 1 ? 0 : TG)) / total,
    alt: b.alt,
  }));
}
