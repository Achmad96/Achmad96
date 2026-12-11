/* Animated GitHub contribution snake SVG card (pure SVG + SMIL, zero scripts).
   Theme: Midnight Obsidian & Electric Amber, with an emerald-to-violet snake eating
   every active contribution day from level 1 (faintest) to level 4 (busiest). */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const f1 = (v) => (+v).toFixed(1).replace(/\.0$/, "");
const f4 = (v) => (+v).toFixed(4).replace(/^0/, "").replace(/\.?0+$/, "") || "0";

const addDays = (iso, delta) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d;
};

const monthYear = (iso) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

/* Parse GitHub's public contributions HTML fragment into a compact validated object. */
export function parseContributionsHtml(html) {
  const days = [];
  const tagRe = /<td\b[^>]*class="[^"]*ContributionCalendar-day[^"]*"[^>]*>/g;
  let m;
  while ((m = tagRe.exec(html))) {
    const tag = m[0];
    const dateM = tag.match(/data-date="(\d{4}-\d{2}-\d{2})"/);
    const levelM = tag.match(/data-level="([0-4])"/);
    if (dateM && levelM) days.push({ date: dateM[1], level: Number(levelM[1]) });
  }
  if (days.length < 350) throw new Error(`contributions HTML returned too few days (${days.length})`);
  days.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  const headingM = html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/);
  const totalM = headingM && headingM[1].replace(/,/g, "").match(/(\d+)\s+contribution/i);
  const total = totalM ? Number(totalM[1]) : days.filter((d) => d.level > 0).length;

  return {
    total,
    startDate: days[0].date,
    endDate: days[days.length - 1].date,
    levels: days.map((d) => d.level).join(""),
  };
}

/* Greedy nearest-neighbor orthogonal path visiting active cells by level 1 -> 4. */
function buildSnakeRoute(cells) {
  const byLevel = { 1: [], 2: [], 3: [], 4: [] };
  for (const c of cells) if (c.level >= 1 && c.level <= 4) byLevel[c.level].push(c);

  const waypoints = [{ col: 0, row: 0 }];
  const eaten = [];
  const tierStart = {};
  let cur = { col: 0, row: 0 };
  let totalDist = 0;

  const moveTo = (target) => {
    if (cur.col !== target.col) {
      totalDist += Math.abs(target.col - cur.col);
      cur = { col: target.col, row: cur.row };
      waypoints.push(cur);
    }
    if (cur.row !== target.row) {
      totalDist += Math.abs(target.row - cur.row);
      cur = { col: cur.col, row: target.row };
      waypoints.push(cur);
    }
  };

  for (const lvl of [1, 2, 3, 4]) {
    const pool = byLevel[lvl].slice();
    if (!pool.length) continue;
    tierStart[lvl] = totalDist;
    while (pool.length) {
      let bestIdx = 0;
      let bestD = Infinity;
      for (let i = 0; i < pool.length; i++) {
        const d = Math.abs(pool[i].col - cur.col) + Math.abs(pool[i].row - cur.row);
        if (d < bestD || (d === bestD && pool[i].col < pool[bestIdx].col)) {
          bestD = d;
          bestIdx = i;
        }
      }
      const next = pool.splice(bestIdx, 1)[0];
      moveTo(next);
      eaten.push({ cell: next, dist: totalDist });
    }
  }

  /* If there were no active cells at all, give the snake a short perimeter patrol. */
  if (totalDist === 0) {
    moveTo({ col: 51, row: 0 });
    moveTo({ col: 51, row: 6 });
    moveTo({ col: 0, row: 6 });
    moveTo({ col: 0, row: 0 });
  }

  return { waypoints, eaten, tierStart, totalDist };
}

export function snakeSvg(svg, contrib, { ex }) {
  const W = 1240;
  const H = 317;
  const CELL = 18.4;
  const STEP = 21.8;
  const X0 = 44;
  const Y0 = 104;

  const levels = [...contrib.levels].map(Number);
  const startDow = new Date(`${contrib.startDate}T00:00:00Z`).getUTCDay();
  const cells = levels.map((level, idx) => {
    const slot = startDow + idx;
    const col = Math.floor(slot / 7);
    const row = slot % 7;
    const date = addDays(contrib.startDate, idx);
    return { col, row, level, date, x: X0 + col * STEP, y: Y0 + row * STEP };
  });

  /* Month labels placed on the first column where each new month appears */
  const monthLabels = [];
  let prevMonth = -1;
  let lastLabelCol = -4;
  for (const c of cells) {
    const mo = c.date.getUTCMonth();
    if (mo !== prevMonth) {
      if (c.col - lastLabelCol >= 3) {
        const lab = mo === 0 ? String(c.date.getUTCFullYear()) : MONTHS[mo];
        monthLabels.push(`<text x="${f1(X0 + c.col * STEP)}" y="90" class="m" font-size="16" fill="#8f8c9b">${lab}</text>`);
        lastLabelCol = c.col;
      }
      prevMonth = mo;
    }
  }

  const { waypoints, eaten, tierStart, totalDist } = buildSnakeRoute(cells);
  const dur = Math.max(18, Math.min(34, +(totalDist * 0.045).toFixed(1)));
  const activeSpan = 0.91;
  const resetAt = 0.985;

  /* Background grid of empty cells */
  const baseCells = cells
    .map((c) => `<use href="#c" x="${f1(c.x)}" y="${f1(c.y)}"/>`)
    .join("");

  /* Active cells that disappear when the snake head reaches them */
  const eatenMap = new Map(eaten.map((e) => [`${e.cell.col},${e.cell.row}`, e.dist]));
  const activeCells = cells
    .filter((c) => c.level > 0)
    .map((c) => {
      const dist = eatenMap.get(`${c.col},${c.row}`) ?? 0;
      const t = Math.max(0.002, Math.min(activeSpan - 0.004, (dist / totalDist) * activeSpan));
      const t2 = Math.min(activeSpan, t + 0.003);
      return `<use href="#c" x="${f1(c.x)}" y="${f1(c.y)}" class="l${c.level}"><animate attributeName="opacity" dur="${dur}s" repeatCount="indefinite" values="1;1;0;0;1" keyTimes="0;${f4(t)};${f4(t2)};${resetAt};1"/></use>`;
    })
    .join("");

  /* SVG path for animateMotion */
  const motionPath = waypoints
    .map((p, i) => `${i === 0 ? "M" : "L"}${f1(X0 + p.col * STEP)} ${f1(Y0 + p.row * STEP)}`)
    .join("");

  /* Multi-segment emerald-to-violet snake body + head with eyes.
     All segments start at t=0 via keyTimes/keyPoints so none ever sit at (0,0) before moving. */
  const segCount = 5;
  const segColors = ["#34d399", "#2dd4bf", "#67e8f9", "#a78bfa", "#c4b5fd"];
  const segAlphas = [1, 0.86, 0.72, 0.56, 0.4];
  const cellFrac = (1.05 / Math.max(40, totalDist)) * activeSpan;
  const snakeSegs = [];

  for (let i = segCount - 1; i >= 0; i--) {
    const inset = i * 0.9;
    const sz = CELL - inset * 2;
    const rx = Math.max(3, 5.4 - i * 0.5);
    const lag = i * cellFrac;
    const kp = i === 0 ? "0;1;1" : "0;0;1;1";
    const kt = i === 0 ? `0;${f4(activeSpan)};1` : `0;${f4(lag)};${f4(Math.min(resetAt, activeSpan + lag))};1`;
    const motion = `<animateMotion dur="${dur}s" repeatCount="indefinite" calcMode="linear" path="${motionPath}" keyPoints="${kp}" keyTimes="${kt}"/>`;
    const body =
      i === 0
        ? `<g><rect width="${f1(sz)}" height="${f1(sz)}" rx="${f1(rx)}" fill="${segColors[0]}"/><circle cx="5.5" cy="6.2" r="1.8" fill="#091512"/><circle cx="12.9" cy="6.2" r="1.8" fill="#091512"/>${motion}</g>`
        : `<rect x="${f1(inset)}" y="${f1(inset)}" width="${f1(sz)}" height="${f1(sz)}" rx="${f1(rx)}" fill="${segColors[i]}" opacity="${segAlphas[i]}">${motion}</rect>`;
    snakeSegs.push(body);
  }

  /* Bottom legend with live active-tier highlight ring */
  const LX = 1018;
  const LY = 276;
  const tiers = [1, 2, 3, 4].filter((l) => tierStart[l] !== undefined);
  let legend = `<text x="${LX - 12}" y="${LY + 14}" text-anchor="end" class="m" font-size="14" fill="#8f8c9b">Less</text>`;
  for (let l = 0; l <= 4; l++) {
    const bx = LX + l * 23;
    legend += `<use href="#c" x="${bx}" y="${LY}" class="l${l}"/>`;
    if (l >= 1 && tierStart[l] !== undefined) {
      const idx = tiers.indexOf(l);
      const tStart = Math.max(0.001, (tierStart[l] / totalDist) * activeSpan);
      const tEnd = idx + 1 < tiers.length ? (tierStart[tiers[idx + 1]] / totalDist) * activeSpan : resetAt;
      legend += `<rect x="${bx - 2}" y="${LY - 2}" width="${f1(CELL + 4)}" height="${f1(CELL + 4)}" rx="6" fill="none" stroke="#34d399" stroke-width="2" opacity="0"><animate attributeName="opacity" calcMode="discrete" dur="${dur}s" repeatCount="indefinite" values="0;1;0" keyTimes="0;${f4(tStart)};${f4(tEnd)}"/></rect>`;
    }
  }
  legend += `<text x="${LX + 5 * 23 + 8}" y="${LY + 14}" class="m" font-size="14" fill="#8f8c9b">More</text>`;

  /* Bottom-left animated progress bar synced to the snake */
  const progress = `
<text x="${X0}" y="${LY + 14}" class="m" font-size="14" fill="#8f8c9b">${ex(`${contrib.total.toLocaleString("en-US")} contributions`)}</text>
<rect x="${X0 + 178}" y="${LY + 5}" width="180" height="8" rx="4" fill="#f4f1ea" fill-opacity=".08"/>
<rect x="${X0 + 178}" y="${LY + 5}" width="0" height="8" rx="4" fill="#f5b841"><animate attributeName="width" dur="${dur}s" repeatCount="indefinite" values="0;180;180;0" keyTimes="0;${activeSpan};${resetAt};1"/></rect>`;

  const titleRange = `${monthYear(contrib.startDate)} → ${monthYear(contrib.endDate)}`;
  const alt = `GitHub contribution calendar (${titleRange}, ${contrib.total} contributions) rendered as a grid where an emerald snake eats every active day from faintest to busiest.`;

  const css = `.l0{fill:#f4f1ea;fill-opacity:.055}.l1{fill:#453112}.l2{fill:#855916}.l3{fill:#cc8c1d}.l4{fill:#f5b841}`;
  const body = `<defs><rect id="c" width="${CELL}" height="${CELL}" rx="4.4"/></defs>
<rect width="${W}" height="${H}" rx="28" fill="url(#dg)" stroke="#272a3d"/>
<text x="${X0}" y="52" font-size="30" font-weight="700" letter-spacing="-.7" fill="#f4f1ea">${ex(titleRange)}</text>
<text x="${W - X0}" y="52" text-anchor="end" class="m" font-size="16" font-weight="500" fill="#f5b841">one square per day · the snake eats the faintest first</text>
${monthLabels.join("")}
<g class="l0">${baseCells}</g>
${activeCells}
${progress}
${legend}
<g>${snakeSegs.join("")}</g>`;

  return svg(W, H, body, alt, css);
}
