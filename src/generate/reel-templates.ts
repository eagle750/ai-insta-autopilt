/**
 * Vertical 1080×1920 HTML fragments for reel frames (Puppeteer → PNG → ffmpeg).
 */
import { AGENT_CONFIG } from "../config";

const W = 1080;
const H = 1920;
const HANDLE = AGENT_CONFIG.handle;

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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

const GEMINI_REEL_BASE = `Professional vertical Reel slide 9:16, premium IG tech-poster tier (crisp like top explainer accounts). Dark navy #0a0e27–#1a1a2e, neon cyan/purple/pink accents, thin vector UI, isometric or flat icons. Ultra-sharp sans-serif, every word spelled correctly, no JPEG noise or muddy glow on small text, Figma-export clarity.`;

/**
 * One Gemini prompt per frame, same order and count as `reelFrames(data)`.
 */
export function reelGeminiImagePrompts(data: ReelFramesInput): string[] {
  const slides = sliceReelSlides(data);
  const prompts: string[] = [];

  prompts.push(
    `${GEMINI_REEL_BASE}\n\nTITLE SLIDE: Large headline: "${data.title}". ${data.subtitle ? `Subtitle: "${data.subtitle}".` : ""} Small caps label "REEL" at top with a thin gradient accent bar. Footer line "Swipe for the breakdown" and handle ${HANDLE} clearly visible.`
  );

  slides.forEach((slide, i) => {
    prompts.push(
      `${GEMINI_REEL_BASE}\n\nCONTENT SLIDE ${i + 1} of ${slides.length}: One focal card or panel. Bold heading: "${slide.heading}". Supporting text: "${slide.body}". ${slide.color ? `Use a ${slide.color}-tinted card panel.` : "Use a soft tinted card (blue/purple/amber/green family)."} Include ${HANDLE} subtly in header or footer.`
    );
  });

  if (data.insight?.trim()) {
    prompts.push(
      `${GEMINI_REEL_BASE}\n\nKEY TAKEAWAY SLIDE: Label "KEY TAKEAWAY". Main message in large type: "${data.insight.trim()}". Soft gradient panel behind text. ${HANDLE} at bottom.`
    );
  }

  const statsRaw = (data.stats ?? []).slice(0, 3);
  if (statsRaw.length > 0) {
    const stats = [...statsRaw];
    while (stats.length < 3) stats.push({ value: "—", label: "—" });
    const lines = stats.map((s) => `"${s.value}" — ${s.label}`).join(" | ");
    prompts.push(
      `${GEMINI_REEL_BASE}\n\nSTATS SLIDE: Section title "BY THE NUMBERS" and "Why it matters". Three equal stat cards in a row: ${lines}. ${HANDLE} centered or footer.`
    );
  }

  prompts.push(
    `${GEMINI_REEL_BASE}\n\nCTA SLIDE: Big text "Follow for daily tech, decoded". Prominent pill or button with ${HANDLE}. Secondary line inviting comments on next topic. Thin gradient stripe along bottom edge.`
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
        <div style="font-size:12px;font-weight:700;letter-spacing:3px;color:${ACCENT};text-transform:uppercase;">REEL</div>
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
          <div style="font-size:11px;font-weight:700;letter-spacing:2px;color:${ACCENT};">${String(i + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}</div>
          <div style="font-size:14px;color:${MUTED};">${escapeHtml(HANDLE)}</div>
        </div>
        <div style="flex:1;display:flex;flex-direction:column;justify-content:center;padding:40px 56px;">
          <div style="background:${c.bg};border:3px solid ${c.border};border-radius:28px;padding:48px 44px;box-shadow:0 16px 48px rgba(28,28,30,0.08);">
            <div style="font-size:42px;font-weight:800;color:${c.text};line-height:1.15;">${escapeHtml(slide.heading)}</div>
            <div style="margin-top:28px;font-size:30px;color:${TEXT};line-height:1.45;opacity:0.92;">${escapeHtml(slide.body)}</div>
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
            <div style="font-size:36px;font-weight:700;color:${TEXT};line-height:1.4;">${escapeHtml(data.insight.trim())}</div>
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
      <div style="flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:80px 56px;">
        <div style="font-size:52px;font-weight:900;color:${TEXT};text-align:center;line-height:1.1;">Follow for daily tech, decoded</div>
        <div style="margin-top:40px;padding:24px 56px;background:${ACCENT};color:white;font-size:32px;font-weight:800;border-radius:20px;">${escapeHtml(HANDLE)}</div>
        <div style="margin-top:48px;font-size:24px;color:${MUTED};text-align:center;">Comment what we should cover next</div>
      </div>
      <div style="height:4px;width:100%;background:linear-gradient(90deg,${ACCENT},${CORAL},${TEAL});"></div>
    `
    )
  );

  return frames;
}
