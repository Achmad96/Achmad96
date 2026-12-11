#!/usr/bin/env node
/* Builds the GitHub profile: assets/profile/*.svg plus README.md.
   Drawing code only; hand-written copy lives in profile-content.mjs and live GitHub counts in profile-data.json.
   Zero dependencies. `node scripts/build-profile.mjs` builds offline from profile-data.json;
   `--refresh` fetches live counts from the GitHub API, validates them, and writes nothing on error. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import defaultContent from "./profile-content.mjs";
import { bannerSvg, topicTiles, even } from "./profile-figures.mjs";
import { snakeSvg, parseContributionsHtml } from "./profile-snake.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const DATA_FILE = "scripts/profile-data.json";

/* ---------- small helpers ---------- */
const n = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const ex = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const exAttr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const tw = (s, a = 9.5) => [...s].length * a;

const wrapW = (s, max) => {
  const out = [];
  let cur = "";
  for (const word of String(s).split(/\s+/).filter(Boolean)) {
    const nx = cur ? `${cur} ${word}` : word;
    if (nx.length > max && cur) {
      out.push(cur);
      cur = word;
    } else {
      cur = nx;
    }
  }
  if (cur) out.push(cur);
  return out;
};

const nameLines = (s, max) => {
  const out = [];
  let cur = "";
  for (const p of s.split(/(?<=[-/_])/)) {
    if (cur && (cur + p).length > max) {
      out.push(cur);
      cur = p;
    } else {
      cur += p;
    }
  }
  if (cur) out.push(cur);
  return out;
};

const pct = (row) => row.map((t) => Math.floor(t.share * 10000) / 100);

/* ---------- color ramps with WCAG AA (>= 4.6:1) contrast enforcement ---------- */
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) =>
  "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
const lum = (h) => {
  const [r, g, b] = hex(h).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ramp = (stops) => (t) => {
  t = Math.max(0, Math.min(1, t));
  const k = t * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(k));
  return mix(stops[i], stops[i + 1], k - i);
};
const ink = (bg, dark, light) => {
  const L = lum(bg);
  const cd = (L + 0.05) / (lum(dark) + 0.05);
  const cl = (lum(light) + 0.05) / (L + 0.05);
  return cd >= cl ? dark : light;
};
const ratio = (a, b) => {
  const x = lum(a);
  const y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const tone = (stops, dark, light) => (v, max) => {
  let bg = ramp(stops)((v / max) ** 0.72);
  const fg = ink(bg, dark, light);
  for (let k = 0; k < 24 && ratio(bg, fg) < 4.6; k++) {
    bg = mix(bg, fg === light ? "#000000" : "#ffffff", 0.05);
  }
  const soft = [0.22, 0.16, 0.1, 0.05].map((t) => mix(fg, bg, t)).find((c) => ratio(c, bg) >= 4.6) || fg;
  return [bg, fg, soft];
};

/* Midnight Obsidian -> Deep Bronze -> Burnished Gold -> Electric Amber (projects) */
const projectTone = tone(["#131521", "#241e19", "#9e6614", "#f5b841"], "#171104", "#f4f1ea");
/* Midnight Obsidian -> Deep Slate -> Slate Violet (engineering stack) */
const stackTone = tone(["#12141f", "#242742", "#ddd6fe"], "#191533", "#f4f1ea");

const layout = (items, rows, total) => {
  const sorted = items.slice().sort((a, b) => b.v - a.v).map((x) => ({ ...x, w: Math.sqrt(x.v) }));
  const max = sorted[0].v;
  const out = [];
  let k = 0;
  for (const cnt of rows) {
    if (k >= sorted.length) break;
    const part = sorted.slice(k, k + cnt);
    k += cnt;
    out.push({ items: part, sum: part.reduce((a, x) => a + x.w, 0) });
  }
  const all = out.reduce((a, r) => a + r.sum, 0);
  out.forEach((r) => {
    r.h = Math.round((total * r.sum) / all);
    r.items.forEach((x) => {
      x.u = Math.sqrt(x.v / max);
      x.share = x.w / r.sum;
    });
  });
  return { rows: out, max };
};

/* ---------- icons (48x48 stroke icons, stroke = currentColor) ---------- */
const IC = {
  portfolio: `<circle cx="24" cy="24" r="16"/><path d="M8 24h32M24 8c5 5 8 10 8 16s-3 11-8 16c-5-5-8-10-8-16s3-11 8-16z"/>`,
  articles: `<path d="M24 12c-4-3-9-4-16-4v29c7 0 12 1 16 4 4-3 9-4 16-4V8c-7 0-12 1-16 4zM24 12v29"/>`,
  mail: `<rect x="5" y="10" width="38" height="28" rx="4"/><path d="M6 13l18 14 18-14"/>`,
  layers: `<path d="M24 7 6 16l18 9 18-9-18-9zM6 24l18 9 18-9M6 32l18 9 18-9"/>`,
  server: `<rect x="7" y="8" width="34" height="12" rx="3"/><rect x="7" y="28" width="34" height="12" rx="3"/><circle cx="14" cy="14" r="2" class="fillc"/><circle cx="14" cy="34" r="2" class="fillc"/><path d="M22 14h12M22 34h12"/>`,
  mobile: `<rect x="13" y="5" width="22" height="38" rx="4"/><path d="M21 10h6"/><circle cx="24" cy="36" r="2" class="fillc"/>`,
  eye: `<path d="M4 24s7-12 20-12 20 12 20 12-7 12-20 12S4 24 4 24z"/><circle cx="24" cy="24" r="6"/>`,
  shield: `<path d="M24 6 9 12v11c0 10 6.5 16.5 15 19 8.5-2.5 15-9 15-19V12L24 6z"/><path d="M18 24l4 4 8-8"/>`,
  spark: `<path d="M24 6l4 13 13 5-13 5-4 13-4-13-13-5 13-5z"/>`,
  brain: `<circle cx="13" cy="16" r="4"/><circle cx="13" cy="32" r="4"/><circle cx="35" cy="16" r="4"/><circle cx="35" cy="32" r="4"/><circle cx="24" cy="24" r="4.5"/><path d="M16.5 18.5 20.5 21.5M16.5 29.5 20.5 26.5M31.5 18.5 27.5 21.5M31.5 29.5 27.5 26.5M13 20v8M35 20v8"/>`,
  compass: `<circle cx="24" cy="24" r="17"/><path d="M31 17l-4.5 10.5L17 31l4.5-10.5z"/>`,
  code: `<path d="M17 14 7 24l10 10M31 14l10 10-10 10M27 10l-6 28"/>`,
  terminal: `<rect x="5" y="9" width="38" height="30" rx="5"/><path d="M13 19l6 5-6 5M23 29h11"/>`,
  pulse: `<path d="M5 25h8l5-13 7 24 5-11h13"/>`,
};

const BRP = {
  linkedin:
    "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  kaggle:
    "M18.825 23.859c-.022.092-.117.141-.281.141h-3.139c-.187 0-.351-.082-.492-.248l-5.178-6.589-1.448 1.374v5.111c0 .235-.117.352-.351.352H5.505c-.236 0-.354-.117-.354-.352V.353c0-.233.118-.353.354-.353h2.431c.234 0 .351.12.351.353v14.343l6.203-6.272c.165-.165.33-.246.495-.246h3.239c.144 0 .236.06.285.18.046.149.034.255-.036.315l-6.555 6.344 6.836 8.507c.095.104.117.208.07.358",
  leetcode:
    "M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z",
};

const nest = (k, x, y, z, col) =>
  `<svg x="${x}" y="${y}" viewBox="0 0 24 24" width="${z}" height="${z}" fill="${col}" aria-hidden="true"><path d="${BRP[k]}"/></svg>`;
const gi = (k, x, y, s, col) =>
  `<g transform="translate(${x} ${y}) scale(${s / 48})" style="color:${col}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</g>`;
const arr = (x, y, col, s = 12) =>
  `<path d="M${x - s} ${y + s}L${x} ${y}M${x - s * 0.72} ${y}H${x}V${y + s * 0.72}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

/* ---------- SVG frame & Midnight Obsidian + Electric Amber palette ---------- */
const PAL = {
  obsidian: ["url(#dg)", "#f4f1ea", "#a8a5b5", "#f5b841"],
  amber: ["#f5b841", "#171104", "#5c440e", "#171104"],
  violet: ["#ddd6fe", "#1b1636", "#4c4375", "#1b1636"],
  parchment: ["#f4ede1", "#191714", "#5c554a", "#191714"],
  emerald: ["#a7f3d0", "#08291d", "#2c5f4b", "#08291d"],
  coral: ["#fecdd3", "#2d0b14", "#6e293b", "#2d0b14"],
};

const DEFS = `<linearGradient id="dg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d1e2e"/><stop offset=".75" stop-color="#0f111a"/></linearGradient>`;
const MONO = `ui-monospace,"SF Mono","Cascadia Mono",Consolas,monospace`;
const DISP = `"Bricolage Grotesque","Segoe UI Variable Display","Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif`;
const BASE = `text{font-family:${DISP}}.m{font-family:${MONO}}.fillc{fill:currentColor;stroke:none}`;

const svg = (W, H, body, title, css = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><title>${ex(title)}</title><style>${BASE}${css}</style><defs>${DEFS}</defs>${body}</svg>`;

const lines = (arr, x, y, lh, attr) => arr.map((s, i) => `<text x="${x}" y="${y + i * lh}" ${attr}>${ex(s)}</text>`).join("");

/* ---------- validation ---------- */
export function validate(data, content = defaultContent) {
  const bad = (m) => {
    throw new Error(`profile data: ${m}`);
  };
  const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
  if (!isObj(data)) bad("not an object");
  if (typeof data.asOf !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data.asOf)) {
    bad(`asOf must be YYYY-MM-DD, got ${JSON.stringify(data.asOf)}`);
  }
  const d = new Date(`${data.asOf}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== data.asOf) {
    bad(`asOf is not a real date: ${data.asOf}`);
  }
  if (!isObj(data.profile)) bad("profile is missing");
  if (!Number.isInteger(data.profile.publicRepos) || data.profile.publicRepos < 1) {
    bad(`profile.publicRepos must be a positive integer, got ${JSON.stringify(data.profile.publicRepos)}`);
  }
  if (!Number.isInteger(data.profile.followers) || data.profile.followers < 0) {
    bad(`profile.followers must be a non-negative integer, got ${JSON.stringify(data.profile.followers)}`);
  }
  if (!isObj(data.own)) bad("own is missing");
  for (const r of content.own) {
    const e = data.own[r.name];
    if (!isObj(e)) bad(`own repo ${r.name} is missing`);
    if (!Number.isInteger(e.stars) || e.stars < 0) bad(`stars for ${r.name} must be a non-negative integer, got ${JSON.stringify(e.stars)}`);
    if (!Number.isInteger(e.forks) || e.forks < 0) bad(`forks for ${r.name} must be a non-negative integer, got ${JSON.stringify(e.forks)}`);
    if (e.language !== null && typeof e.language !== "string") bad(`language for ${r.name} must be a string or null`);
  }
  if (!isObj(data.contributions)) bad("contributions is missing");
  const c = data.contributions;
  if (!Number.isInteger(c.total) || c.total < 0) bad(`contributions.total must be a non-negative integer, got ${JSON.stringify(c.total)}`);
  for (const k of ["startDate", "endDate"]) {
    if (typeof c[k] !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(c[k])) bad(`contributions.${k} must be YYYY-MM-DD`);
  }
  if (typeof c.levels !== "string" || c.levels.length < 350 || !/^[0-4]+$/.test(c.levels)) {
    bad("contributions.levels must be a string of >=350 digits in 0..4");
  }
  return data;
}

/* ---------- chip row helper for tags/stack items ---------- */
const drawChips = (items, x0, y0, maxW, fg, chipH = 30, fs = 14, gapX = 8, gapY = 8) => {
  let cx = x0;
  let cy = y0;
  let out = "";
  for (const lab of items) {
    const cw = Math.round(lab.length * (fs * 0.62) + 22);
    if (cx > x0 && cx + cw > x0 + maxW) {
      cx = x0;
      cy += chipH + gapY;
    }
    out += `<rect x="${cx}" y="${cy}" width="${cw}" height="${chipH}" rx="${chipH / 2}" fill="${fg}" fill-opacity=".1" stroke="${fg}" stroke-opacity=".28"/>`;
    out += `<text x="${cx + cw / 2}" y="${cy + chipH * 0.68}" text-anchor="middle" class="m" font-size="${fs}" font-weight="500" fill="${fg}">${ex(lab)}</text>`;
    cx += cw + gapX;
  }
  return { svg: out, bottom: cy + chipH };
};

const measureChipsHeight = (items, maxW, chipH = 30, fs = 14, gapX = 8, gapY = 8) => {
  let cx = 0;
  let rows = 1;
  for (const lab of items) {
    const cw = Math.round(lab.length * (fs * 0.62) + 22);
    if (cx > 0 && cx + cw > maxW) {
      cx = 0;
      rows++;
    }
    cx += cw + gapX;
  }
  return rows * chipH + (rows - 1) * gapY;
};

/* ---------- repo tiles: area and tone follow weight, live stats from GitHub API ---------- */
const repoTiles = (list) => {
  const lay = layout(list, [1, 2, 99], 540);
  const FULL = 1240;
  const G = 8;

  return lay.rows.map((row, ri) => {
    const big = ri === 0;
    const mid = ri === 1;

    /* Pre-measure each tile in the row so every description fits cleanly */
    const plan = row.items.map((x, xi) => {
      const W = Math.round(x.share * FULL);
      const w = W - (xi === row.items.length - 1 ? 0 : G);
      const label = x.displayName || x.r;
      const meta = [x.lang || "Code", x.stars > 0 ? `★ ${n(x.stars)}` : null].filter(Boolean).join(" · ");

      if (big) {
        const dl = wrapW(x.big || x.d, 86);
        const need = 126 + dl.length * 30 + 18 + 38 + 36 + 76 + 32;
        return { x, W, w, label, meta, dl, need };
      }

      const pad = mid ? 24 : 18;
      const hasIcon = mid;
      const x0 = pad + (hasIcon ? 54 : 0);
      const fsN = mid ? 21 : 16.5;
      const cwN = fsN * 0.62;
      const fsD = mid ? 18 : 15.5;
      const lhD = fsD + 6;
      const nl = nameLines(label, Math.max(10, Math.floor((w - x0 - pad) / cwN)));
      const dl = wrapW(x.d, Math.max(16, Math.floor((w - 2 * pad) / (fsD * 0.53))));
      const chipsH = mid ? measureChipsHeight(x.tags, w - 2 * pad, 28, 13.5, 8, 8) : 0;
      const topH = pad + Math.max(hasIcon ? 44 : 0, nl.length * (fsN + 5) + 4);
      const need = topH + 16 + dl.length * lhD + (mid ? 16 + chipsH : 14) + 26 + pad + G;
      return { x, W, w, label, meta, pad, hasIcon, x0, fsN, fsD, lhD, nl, dl, topH, chipsH, need };
    });

    const H = Math.max(row.h, Math.ceil(Math.max(...plan.map((t) => t.need))));
    const h = H - G;

    return plan.map((t) => {
      const { x, W, w, label, meta } = t;
      const [bg, fg, soft] = projectTone(x.v, lay.max);
      let b = `<rect width="${w}" height="${h}" rx="${big ? 28 : 22}" fill="${bg}"/>`;

      if (big) {
        b += `<rect x="34" y="32" width="58" height="58" rx="16" fill="${fg}" fill-opacity=".12"/>${gi(x.ic, 47, 45, 32, fg)}`;
        b += `<text x="110" y="62" class="m" font-size="28" font-weight="700" fill="${fg}">${ex(label)}</text>`;
        b += `<text x="110" y="86" class="m" font-size="16" fill="${soft}">FLAGSHIP · ${ex(x.lang || "TypeScript")}</text>`;
        b += `<text x="${w - 56}" y="66" text-anchor="end" class="m" font-size="18" font-weight="600" fill="${fg}">★ ${n(x.stars)} · ${n(x.forks)} forks</text>${arr(w - 34, 54, fg, 12)}`;
        b += lines(t.dl, 34, 130, 30, `font-size="22" font-weight="500" fill="${soft}"`);
        const chipY = 130 + t.dl.length * 30 + 6;
        b += drawChips(x.tags, 34, chipY, w - 68, fg, 34, 15, 10, 8).svg;
        b += `<text x="34" y="${h - 30}" fill="${fg}"><tspan font-size="52" font-weight="700" letter-spacing="-1.6">YOLO + Hybrid RAG</tspan><tspan dx="18" class="m" font-size="18" fill="${soft}">real-time vision · multimodal nutrition</tspan></text>`;
      } else if (mid) {
        const { pad, x0, fsN, fsD, lhD, nl, dl } = t;
        b += `<rect x="${pad}" y="${pad}" width="42" height="42" rx="12" fill="${fg}" fill-opacity=".12"/>${gi(x.ic, pad + 9, pad + 9, 24, fg)}`;
        nl.forEach((l, i) => {
          b += `<text x="${x0}" y="${pad + 27 + i * (fsN + 5)}" class="m" font-size="${fsN}" font-weight="700" fill="${fg}">${ex(l)}</text>`;
        });
        b += `<text x="${w - pad - 20}" y="${pad + 26}" text-anchor="end" class="m" font-size="15.5" fill="${soft}">${ex(meta)}</text>${arr(w - pad, pad + 15, soft, 10)}`;
        const dy = pad + 68;
        b += lines(dl, pad, dy, lhD, `font-size="${fsD}" fill="${soft}"`);
        const chipY = h - pad - t.chipsH;
        b += drawChips(x.tags, pad, chipY, w - 2 * pad, fg, 28, 13.5, 8, 8).svg;
      } else {
        const { pad, fsN, fsD, lhD, nl, dl } = t;
        nl.forEach((l, i) => {
          b += `<text x="${pad}" y="${pad + 20 + i * (fsN + 4)}" class="m" font-size="${fsN}" font-weight="700" fill="${fg}">${ex(l)}</text>`;
        });
        const dy = pad + 20 + nl.length * (fsN + 4) + 12;
        b += lines(dl, pad, dy, lhD, `font-size="${fsD}" fill="${soft}"`);
        const tagLine = x.tags.join(" · ");
        b += `<text x="${pad}" y="${h - pad - 2}" class="m" font-size="13.5" font-weight="600" fill="${fg}">${ex(tagLine)}</text>`;
        b += `<text x="${w - pad}" y="${h - pad - 2}" text-anchor="end" class="m" font-size="13.5" fill="${soft}">${x.stars > 0 ? `★ ${n(x.stars)}` : ex(x.lang || "")}</text>`;
      }

      const alt = `${x.r}: ${(x.big || x.d).replace(/\.$/, "")}. ${x.stars} stars.`;
      return { key: x.r, alt, share: x.share, file: `repo-${x.r}.svg`, svg: svg(W, H, b, alt) };
    });
  });
};

/* ---------- Engineering Stack Bento tiles (2 large + 3 compact) ---------- */
const stackTiles = (groups) => {
  const lay = layout(groups.map((g) => ({ ...g, v: g.weight })), [2, 3], 410);
  const FULL = 1240;
  const G = 8;

  return lay.rows.map((row, ri) => {
    const big = ri === 0;
    const pad = big ? 28 : 22;
    const fsT = big ? 23 : 19;
    const fsS = big ? 17.5 : 15.5;
    const lhS = fsS + 6;
    const chipH = big ? 32 : 28;
    const chipFs = big ? 14.5 : 13.5;

    const plan = row.items.map((x, xi) => {
      const W = Math.round(x.share * FULL);
      const w = W - (xi === row.items.length - 1 ? 0 : G);
      const sl = wrapW(x.summary, Math.floor((w - 2 * pad) / (fsS * 0.52)));
      const chipsH = measureChipsHeight(x.items, w - 2 * pad, chipH, chipFs, 8, 8);
      const need = pad + 44 + 14 + sl.length * lhS + 18 + chipsH + pad + G;
      return { x, W, w, sl, chipsH, need };
    });

    const H = Math.max(row.h, Math.ceil(Math.max(...plan.map((t) => t.need))));
    const h = H - G;

    return plan.map((t) => {
      const { x, W, w, sl } = t;
      const [bg, fg, soft] = stackTone(x.v, lay.max);
      let b = `<rect width="${w}" height="${h}" rx="${big ? 26 : 22}" fill="${bg}"/>`;
      b += `<rect x="${pad}" y="${pad}" width="40" height="40" rx="12" fill="${fg}" fill-opacity=".12"/>${gi(x.icon, pad + 8, pad + 8, 24, fg)}`;
      b += `<text x="${pad + 54}" y="${pad + 27}" font-size="${fsT}" font-weight="700" letter-spacing="-.4" fill="${fg}">${ex(x.title)}</text>`;
      b += `<text x="${w - pad}" y="${pad + 26}" text-anchor="end" class="m" font-size="14.5" fill="${soft}">${x.items.length} tools</text>`;
      const sy = pad + 66;
      b += lines(sl, pad, sy, lhS, `font-size="${fsS}" fill="${soft}"`);
      const chipY = h - pad - t.chipsH;
      b += drawChips(x.items, pad, chipY, w - 2 * pad, fg, chipH, chipFs, 8, 8).svg;

      const alt = `${x.title}: ${x.items.join(", ")}.`;
      return { key: x.key, alt, share: x.share, file: `stack-${x.key}.svg`, svg: svg(W, H, b, alt) };
    });
  });
};

/* ---------- buttons & slim highlight cards ---------- */
const pill = (k, label, pal) => {
  const [bg, fg] = PAL[pal];
  const W = Math.round(62 + tw(label, 9.6));
  const icon = BRP[k] ? nest(k, 18, 13, 20, fg) : gi(k, 16, 11, 24, fg);
  return svg(
    W,
    46,
    `<rect width="${W}" height="46" rx="23" fill="${bg}"/>${icon}<text x="48" y="29" font-size="16" font-weight="600" fill="${fg}">${ex(label)}</text>`,
    label,
  );
};

const hcard = (h, W) => {
  const [bg, fg, mu] = PAL[h.pal];
  const ql = even(wrapW, h.q, Math.floor((W - 56) / 12.6));
  const alt = `${h.chip}. ${h.q}`;
  const b =
    `${gi(h.icon, 26, 22, 26, fg)}<text x="62" y="40" class="m" font-size="15.5" fill="${mu}">${ex(h.chip)}</text>` +
    lines(ql, 28, 84, 29, `font-size="21" font-weight="600" letter-spacing="-.4" fill="${fg}"`);
  return {
    alt,
    h: 84 + (ql.length - 1) * 29 + 30,
    draw: (H, gap = 0) =>
      svg(
        W + gap,
        H,
        `<rect width="${W}" height="${H}" rx="22" fill="${bg}"/>${b}${arr(W - 28, 28, fg, 12)}`,
        alt,
      ),
  };
};

/* a row of tiles as README html: no whitespace between adjacent images, widths sum to <= 100% */
const rowHtml = (rows, p, href) =>
  rows
    .map((row) => {
      const ws = pct(row);
      return row
        .map((t, i) => {
          const url = href ? href(t) : null;
          const img = `<img src="${p}${t.file}" width="${ws[i]}%" alt="${exAttr(t.alt)}">`;
          return url ? `<a href="${exAttr(url)}">${img}</a>` : img;
        })
        .join("");
    })
    .join("\n");

/* ---------- public: render(data, content) -> Map<relPath, text> ---------- */
export function render(data, content = defaultContent) {
  validate(data, content);
  const out = new Map();
  const p = "assets/profile/";
  const kit = { ex, tw, wrapW, lines, PAL, gi };

  out.set(`${p}banner.svg`, bannerSvg(svg, content, kit));

  for (const btn of content.buttons) {
    out.set(`${p}btn-${btn.key}.svg`, pill(btn.key, btn.label, btn.pal));
  }

  const topicRow = topicTiles(svg, content, content.topics, kit);
  topicRow.forEach((t) => out.set(`${p}${t.file}`, t.svg));

  const RW = 1240;
  const RG = 12;
  const W1 = (RW - RG) / 2;
  const cards = content.highlights.map((h) => ({ meta: h, card: hcard(h, W1) }));
  const H = Math.max(...cards.map((c) => c.card.h));
  const rw = [W1 + RG, W1].map((w) => Math.floor((w / RW) * 10000) / 100);
  cards.forEach((c, i) => {
    out.set(`${p}highlight-${c.meta.key}.svg`, c.card.draw(H, i === 0 ? RG : 0));
  });

  const repoRows = repoTiles(
    content.own.map((r) => ({
      r: r.name,
      displayName: r.displayName,
      ic: r.icon,
      v: r.weight,
      tags: r.tags,
      d: r.desc,
      big: r.bigDesc,
      stars: data.own[r.name].stars,
      forks: data.own[r.name].forks,
      lang: data.own[r.name].language,
    })),
  );
  repoRows.flat().forEach((t) => out.set(`${p}${t.file}`, t.svg));

  const stackRows = stackTiles(content.stack);
  stackRows.flat().forEach((t) => out.set(`${p}${t.file}`, t.svg));

  const snake = snakeSvg(svg, data.contributions, kit);
  const snakeAlt = `The past year of GitHub contributions (${data.contributions.total} total) drawn as a grid with one square per day, and a snake that eats every active square from faintest to busiest.`;
  out.set(`${p}activity-snake.svg`, snake);

  const readme = `<!-- Generated by scripts/build-profile.mjs. Do not edit by hand: edit scripts/profile-content.mjs for wording and scripts/profile-data.json for live counts. -->
<a href="${exAttr(content.site)}"><img src="${p}banner.svg" width="100%" alt="${exAttr(content.bannerAlt)}"></a>

<p>
${content.buttons
  .map((b) => `<a href="${exAttr(b.href)}"><img src="${p}btn-${b.key}.svg" height="40" alt="${exAttr(b.label)}"></a>`)
  .join("\n")}
</p>

<p>${ex(content.bio)}</p>

<h3>${ex(content.headings.focus)}</h3>
<p><b>${ex(content.question)}</b></p>
<p>
${topicRow
  .map((t) => `<a href="${exAttr(t.href)}"><img src="${p}${t.file}" width="${Math.floor(t.share * 10000) / 100}%" alt="${exAttr(t.alt)}"></a>`)
  .join("")}
</p>
<p>
${cards
  .map((c, i) => `<a href="${exAttr(c.meta.href)}"><img src="${p}highlight-${c.meta.key}.svg" width="${rw[i]}%" alt="${exAttr(c.card.alt)}"></a>`)
  .join("")}
</p>

<h3>${ex(content.headings.projects)}</h3>
<p>
${rowHtml(repoRows, p, (t) => `${content.github}/${t.key}`)}
</p>

<h3>${ex(content.headings.stack)}</h3>
<p>
${rowHtml(stackRows, p, null)}
</p>

<h3>${ex(content.headings.activity)}</h3>
<a href="${exAttr(content.github)}"><img src="${p}activity-snake.svg" width="100%" alt="${exAttr(snakeAlt)}"></a>

<sub>${ex(content.footer(data.asOf, data.profile.publicRepos))} · <a href="${exAttr(content.site)}">Portfolio</a></sub>
`;

  out.set("README.md", readme);
  return out;
}

/* ---------- public: refresh(fetchImpl, token) -> fresh data, or throws ---------- */
export async function refresh(fetchImpl, token, content = defaultContent, now = new Date()) {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "achmad-profile-tiles-refresh",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const get = async (url) => {
    let res;
    try {
      res = await fetchImpl(url, { headers });
    } catch (e) {
      throw new Error(`GET ${url} failed: ${e && e.message ? e.message : e}`);
    }
    if (!res || !res.ok) throw new Error(`GET ${url} failed: HTTP ${res && res.status}`);
    return res.json();
  };
  const getText = async (url) => {
    let res;
    try {
      res = await fetchImpl(url, { headers: { "User-Agent": headers["User-Agent"] } });
    } catch (e) {
      throw new Error(`GET ${url} failed: ${e && e.message ? e.message : e}`);
    }
    if (!res || !res.ok) throw new Error(`GET ${url} failed: HTTP ${res && res.status}`);
    return res.text();
  };

  const user = await get(`https://api.github.com/users/${content.login}`);
  const contribHtml = await getText(`https://github.com/users/${content.login}/contributions`);
  const data = {
    asOf: now.toISOString().slice(0, 10),
    profile: {
      publicRepos: user.public_repos,
      followers: user.followers,
    },
    own: {},
    contributions: parseContributionsHtml(contribHtml),
  };

  for (const r of content.own) {
    const j = await get(`https://api.github.com/repos/${content.login}/${r.name}`);
    data.own[r.name] = {
      stars: j.stargazers_count,
      forks: j.forks_count,
      language: j.language ?? null,
    };
  }

  validate(data, content);
  return data;
}

/* ---------- CLI ---------- */
const defaultIo = {
  read: (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8"),
  write: (rel, text) => {
    const f = path.join(ROOT, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, text, "utf8");
  },
  fetchImpl: (...a) => globalThis.fetch(...a),
  token: process.env.GITHUB_TOKEN,
  log: (m) => console.log(m),
  err: (m) => console.error(m),
};

export async function main(argv = [], io = {}, content = defaultContent) {
  const o = { ...defaultIo, ...io };
  try {
    let data;
    let fresh = false;
    if (argv.includes("--refresh")) {
      data = await refresh(o.fetchImpl, o.token, content);
      fresh = true;
    } else {
      data = JSON.parse(o.read(DATA_FILE));
      validate(data, content);
    }
    const files = render(data, content);
    if (fresh) o.write(DATA_FILE, JSON.stringify(data, null, 2) + "\n");
    for (const [f, s] of files) o.write(f, s);
    o.log(`profile: ${files.size} files${fresh ? ", numbers refreshed " + data.asOf : ""}`);
    return 0;
  } catch (e) {
    o.err(`profile build failed: ${e && e.message ? e.message : e}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((c) => {
    process.exitCode = c;
  });
}
