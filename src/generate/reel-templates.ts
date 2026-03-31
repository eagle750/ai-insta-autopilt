/**
 * Vertical 1080×1920 HTML fragments for reel frames (Puppeteer → PNG → ffmpeg).
 */
import { AGENT_CONFIG } from "../config";

const W = 1080;
const H = 1920;
const HANDLE = AGENT_CONFIG.handle;
const TOP_LABEL = process.env.REEL_TOP_LABEL?.trim() || "REEL";

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Preserve intentional line breaks from reel slide bodies (brief mode uses \\n). */
function escapeHtmlMultiline(s: string): string {
  return String(s)
    .split(/\n/)
    .map((line) => escapeHtml(line))
    .join("<br/>");
}

/** Split dense body into two columns for Puppeteer — single column was an unreadable wall at 28px. */
function bodyToTwoColumnHtml(body: string): string {
  const lines = String(body)
    .split(/\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length <= 4) {
    return `<div style="font-size:24px;color:${TEXT};line-height:1.38;">${escapeHtmlMultiline(body)}</div>`;
  }
  const mid = Math.ceil(lines.length / 2);
  const left = lines.slice(0, mid);
  const right = lines.slice(mid);
  const col = (arr: string[]) =>
    arr
      .map(
        (l) =>
          `<div style="margin-bottom:10px;">${escapeHtml(l)}</div>`
      )
      .join("");
  return `<div style="display:flex;gap:20px;align-items:flex-start;">
    <div style="flex:1;min-width:0;font-size:21px;color:${TEXT};line-height:1.36;">${col(left)}</div>
    <div style="flex:1;min-width:0;font-size:21px;color:${TEXT};line-height:1.36;">${col(right)}</div>
  </div>`;
}

const BG = "#FAFAF8";
const ACCENT = "#5B4FD4";
const ACCENT_LIGHT = "#EBE9FC";
const CORAL = "#E8604C";
const CORAL_LIGHT = "#FDE8E4";
const TEAL = "#1A9E7A";
const TEXT = "#1C1C1E";
const MUTED = "#6B6B70";
const BORDER = "#E5E4E0";

const ROLE_COLORS = [
  { bg: "#DBEAFE", border: "#93C5FD", text: "#1E40AF" },
  { bg: "#EDE9FE", border: "#C4B5FD", text: "#5B21B6" },
  { bg: "#FEF3C7", border: "#FCD34D", text: "#92400E" },
  { bg: "#D1FAE5", border: "#6EE7B7", text: "#065F46" },
  { bg: "#FEE2E2", border: "#FCA5A5", text: "#991B1B" },
  { bg: "#FFEDD5", border: "#FDBA74", text: "#9A3412" },
] as const;

function pickColor(i: number, hint?: string): (typeof ROLE_COLORS)[number] {
  if (hint) {
    const map: Record<string, number> = {
      blue: 0,
      purple: 1,
      amber: 2,
      green: 3,
      red: 4,
      orange: 5,
    };
    const idx = map[hint.toLowerCase()];
    if (idx !== undefined) return ROLE_COLORS[idx]!;
  }
  return ROLE_COLORS[i % ROLE_COLORS.length]!;
}

export interface ReelSlide {
  heading: string;
  body: string;
  color?: string;
}

export interface ReelStat {
  value: string;
  label: string;
}

export interface ReelFramesInput {
  title: string;
  subtitle?: string;
  slides: ReelSlide[];
  insight?: string;
  stats?: ReelStat[];
}

/** Same slide window as `reelFrames` (keeps HTML + Gemini prompts aligned). */
export function sliceReelSlides(data: ReelFramesInput): ReelSlide[] {
  const hasInsight = Boolean(data.insight?.trim());
  const hasStats = (data.stats?.length ?? 0) > 0;
  const maxMiddle = 8 - 1 - 1 - (hasInsight ? 1 : 0) - (hasStats ? 1 : 0);
  return (data.slides ?? []).slice(0, Math.max(2, Math.min(5, maxMiddle)));
}

/** Matches feed singles/carousels: warm light editorial (not dark neon). Named colors in prose — hex stripped before Gemini elsewhere. */
const GEMINI_REEL_BASE = `Professional vertical Reel slide **9:16 full-bleed portrait** (1080×1920 style), light editorial mode. Warm off-white / paper background, soft gradient. White or very light **filled** cards/pills only — soft diffuse shadow, 16–24px rounded corners. Charcoal headings, body gray, muted labels. Accent colors indigo, coral, teal — flat vector only, NO neon glow, NO dark navy canvas, NO top "TECH NEWS" pill. Ultra-sharp sans-serif; every word spelled correctly; Figma-export clarity.

**FORBIDDEN (models default to this — reject it):** wireframe **grids**, matrices of **empty** rounded rectangles, placeholder “cells”, sparse 4×N or 12×N **box templates** with only a few boxes filled, or any layout where **most rectangles are blank white**. **Do not** draw empty boxes “for structure” — only draw shapes that **already contain text**.

**FORBIDDEN — empty “pill slot” strips:** **Never** draw a **fixed number** of horizontal pill rows (e.g. 10–12 slots) with **most slots blank**. Only draw **as many** pill rows as there are **lines of copy** — every pill row must be **fully filled** with text. **No** pre-printed empty strips.

**FORBIDDEN — bloated column headers:** Colored **title bars** must be **tight** to the heading text (minimal height) — **not** a huge tinted rectangle with one line of text and 60–70% empty white below the title inside that box.

**FORBIDDEN — vertical / sideways labels:** **No** text rotated 90° on the **left or right edge** (e.g. “DATA QUALITY” running vertically) — it **garbles and mirrors**. Use **horizontal** words only; extra keywords as a **vertical stack of small horizontal pills** near the margin if needed.

**ALIGNMENT:** Multi-column layouts: **same number of content rows** in each column where possible; **equal row heights** across columns for each tier; **no** one column ending with a giant empty block while another is dense.

**PREFER instead:** vertical **stacks** of wide pills/bands; **two side-by-side columns of bullet text** inside **solid** tinted panels; flow arrows between **labeled** nodes; one dense bento block — **never** a sparse table grid.`;

function reelGeminiDensitySuffix(): string {
  const dense =
    Boolean(process.env.REEL_BRIEF_FILE?.trim()) ||
    process.env.REEL_DENSE_REEL_UI === "1";
  const base = `

**CANVAS USE (always):** Fill **≥92%** of the 9:16 frame with panels, type, dividers, or diagrams — **no** tall empty paper above or below the content stack.`;
  if (!dense) return base;
  return `${base}

**MAXIMUM DENSITY (brief / REEL_DENSE_REEL_UI):** Push to **≥96%** coverage. **At least 5 active zones:** eyebrow + **tight** headline bar + **two columns of stacked text pills** (each pill **filled** — **zero** pre-drawn empty pill slots) or timeline + bottom fact/chip row. Side keywords = **horizontal** mini-pills stacked — **not** vertical rotated text. Many **short-phrase** sub-bullets; **fully labeled** mini-diagrams. **Never** a sparse N×M box matrix or 12-row slot UI. No real third-party logos.`;
}

/**
 * One Gemini prompt per frame, same order and count as `reelFrames(data)`.
 */
export function reelGeminiImagePrompts(data: ReelFramesInput): string[] {
  const slides = sliceReelSlides(data);
  const prompts: string[] = [];

  prompts.push(
    `${GEMINI_REEL_BASE}\n\nTITLE SLIDE: Large headline: "${data.title}". ${data.subtitle ? `Subtitle: "${data.subtitle}".` : ""} Small caps label "${TOP_LABEL}" at top with a thin gradient accent bar. **Below title:** add a **dense preview strip** — 4 compact era chips or a mini horizontal timeline with labels (not empty). Footer: "Swipe for the breakdown" + ${HANDLE}.${reelGeminiDensitySuffix()}`
  );

  slides.forEach((slide, i) => {
    prompts.push(
      `${GEMINI_REEL_BASE}\n\nCONTENT FRAME: Bold heading: "${slide.heading}". Supporting text — render **every line** exactly (preserve line breaks as separate rows): "${slide.body}". Layout: **minimum 4 zones** — **tight** title band + **two equal-width columns** with **the same number of text rows** in each column (synchronized tiers; **equal-height** row pairs) + bottom ribbon with micro-facts. **Dense bullet lists** only — **no** empty pill slots, **no** oversized header boxes with empty space inside. If comparing A vs B, use **paired filled rows** only — **not** a 12-row template. ${slide.color ? `Use a ${slide.color}-tinted panel accent.` : "Vary soft tints (blue/purple/amber/green)."} Top: ${TOP_LABEL} small. Footer: ${HANDLE}. No "Slide X/Y" counters.${reelGeminiDensitySuffix()}`
    );
  });

  if (data.insight?.trim()) {
    prompts.push(
      `${GEMINI_REEL_BASE}\n\nKEY TAKEAWAY SLIDE: Label "KEY TAKEAWAY". Main message in large type: "${data.insight.trim()}". **Surround** with a **dense ring**: 4–6 small chips (e.g. data, algorithms, compute, engineering) + one compact 2-column "why it matters" micro-list — frame must stay full, not one lonely sentence. ${HANDLE} at bottom.${reelGeminiDensitySuffix()}`
    );
  }

  const statsRaw = (data.stats ?? []).slice(0, 3);
  if (statsRaw.length > 0) {
    const stats = [...statsRaw];
    while (stats.length < 3) stats.push({ value: "—", label: "—" });
    const lines = stats.map((s) => `"${s.value}" — ${s.label}`).join(" | ");
    prompts.push(
      `${GEMINI_REEL_BASE}\n\nSTATS SLIDE: Section title "BY THE NUMBERS" and "Why it matters". Three equal stat cards in a row: ${lines}. ${HANDLE} centered or footer.${reelGeminiDensitySuffix()}`
    );
  }

  prompts.push(
    `${GEMINI_REEL_BASE}\n\nCTA SLIDE: Big text "Follow for daily tech, decoded". Prominent pill or button with ${HANDLE}. Secondary line inviting comments on next topic. Thin gradient stripe along bottom edge.${reelGeminiDensitySuffix()}`
  );

  return prompts;
}

function shell(w: number, inner: string): string {
  return `<div style="width:${w}px;height:${H}px;background:${BG};display:flex;flex-direction:column;box-sizing:border-box;font-family:'Inter',system-ui,sans-serif;position:relative;overflow:hidden;">${inner}</div>`;
}

/** ~5–8 frames: title, slides, optional insight, optional stats, CTA (caps to ≤8 middle segments budget). */
export function reelFrames(data: ReelFramesInput): string[] {
  const frames: string[] = [];
  const slides = sliceReelSlides(data);

  // 1) Title
  frames.push(
    shell(
      W,
      `
      <div style="padding:72px 56px 0;">
        <div style="font-size:12px;font-weight:700;letter-spacing:2px;color:${ACCENT};text-transform:uppercase;">${escapeHtml(TOP_LABEL)}</div>
        <div style="margin-top:16px;height:4px;width:220px;background:linear-gradient(90deg,${ACCENT},${CORAL},${TEAL});border-radius:2px;"></div>
        <div style="margin-top:48px;font-size:56px;font-weight:900;color:${TEXT};line-height:1.08;letter-spacing:-1px;">${escapeHtml(data.title)}</div>
        ${data.subtitle ? `<div style="margin-top:28px;font-size:26px;color:${MUTED};line-height:1.45;">${escapeHtml(data.subtitle)}</div>` : ""}
      </div>
      <div style="margin-top:auto;padding:0 56px 120px;display:flex;flex-direction:column;align-items:center;">
        <div style="font-size:22px;color:${MUTED};">Swipe for the breakdown</div>
        <div style="margin-top:32px;font-size:18px;font-weight:600;color:${ACCENT};">${escapeHtml(HANDLE)}</div>
      </div>
    `
    )
  );

  // 2) Content slides
  slides.forEach((slide, i) => {
    const c = pickColor(i, slide.color);
    frames.push(
      shell(
        W,
        `
        <div style="padding:56px 56px 0;display:flex;justify-content:space-between;align-items:center;">
          <div style="font-size:11px;font-weight:700;letter-spacing:2px;color:${ACCENT};text-transform:uppercase;">${escapeHtml(TOP_LABEL)}</div>
          <div style="font-size:14px;color:${MUTED};">${escapeHtml(HANDLE)}</div>
        </div>
        <div style="flex:1;display:flex;flex-direction:column;justify-content:center;padding:40px 56px;">
          <div style="background:${c.bg};border:3px solid ${c.border};border-radius:28px;padding:48px 44px;box-shadow:0 16px 48px rgba(28,28,30,0.08);">
            <div style="font-size:36px;font-weight:800;color:${c.text};line-height:1.12;">${escapeHtml(slide.heading)}</div>
            <div style="margin-top:20px;">${bodyToTwoColumnHtml(slide.body)}</div>
          </div>
        </div>
        <div style="padding-bottom:100px;text-align:center;font-size:16px;color:${MUTED};">Save · Share · Follow</div>
      `
      )
    );
  });

  // 3) Insight
  if (data.insight?.trim()) {
    frames.push(
      shell(
        W,
        `
        <div style="padding:56px 56px 0;">
          <div style="font-size:12px;font-weight:700;letter-spacing:2px;color:${ACCENT};">KEY TAKEAWAY</div>
        </div>
        <div style="flex:1;display:flex;align-items:center;padding:32px 56px;">
          <div style="width:100%;background:linear-gradient(135deg,${ACCENT_LIGHT},${CORAL_LIGHT});border-radius:28px;padding:52px 44px;border:1px solid ${BORDER};">
            <div style="font-size:30px;font-weight:700;color:${TEXT};line-height:1.38;">${escapeHtml(data.insight.trim())}</div>
          </div>
        </div>
        <div style="padding-bottom:100px;text-align:center;font-size:16px;color:${ACCENT};font-weight:600;">${escapeHtml(HANDLE)}</div>
      `
      )
    );
  }

  // 4) Stats (3 mini cards)
  const statsRaw = (data.stats ?? []).slice(0, 3);
  if (statsRaw.length > 0) {
    const stats = [...statsRaw];
    while (stats.length < 3) {
      stats.push({ value: "—", label: "—" });
    }
    const row = stats
      .map(
        (s) => `
      <div style="flex:1;background:#F3F2EE;border:1px solid ${BORDER};border-radius:20px;padding:28px 20px;text-align:center;">
        <div style="font-size:44px;font-weight:900;color:${ACCENT};">${escapeHtml(s.value)}</div>
        <div style="margin-top:10px;font-size:18px;color:${MUTED};line-height:1.3;">${escapeHtml(s.label)}</div>
      </div>
    `
      )
      .join("");
    frames.push(
      shell(
        W,
        `
        <div style="padding:56px 56px 0;">
          <div style="font-size:12px;font-weight:700;letter-spacing:2px;color:${ACCENT};">BY THE NUMBERS</div>
          <div style="margin-top:20px;font-size:40px;font-weight:800;color:${TEXT};">Why it matters</div>
        </div>
        <div style="flex:1;display:flex;align-items:center;padding:32px 48px;">
          <div style="display:flex;gap:20px;width:100%;">${row}</div>
        </div>
        <div style="padding-bottom:100px;text-align:center;font-size:16px;color:${MUTED};">${escapeHtml(HANDLE)}</div>
      `
      )
    );
  }

  // 5) CTA
  frames.push(
    shell(
      W,
      `
      <div style="flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:80px 48px;">
        <div style="font-size:44px;font-weight:900;color:${TEXT};text-align:center;line-height:1.12;">Follow ${escapeHtml(AGENT_CONFIG.accountName)}</div>
        <div style="margin-top:16px;font-size:22px;color:${MUTED};text-align:center;line-height:1.4;max-width:920px;">${escapeHtml(AGENT_CONFIG.niche)}</div>
        <div style="margin-top:36px;padding:22px 48px;background:${ACCENT};color:white;font-size:28px;font-weight:800;border-radius:20px;">${escapeHtml(HANDLE)}</div>
        <div style="margin-top:40px;font-size:22px;color:${MUTED};text-align:center;">Save · Comment what to cover next</div>
      </div>
      <div style="height:4px;width:100%;background:linear-gradient(90deg,${ACCENT},${CORAL},${TEAL});"></div>
    `
    )
  );

  return frames;
}
