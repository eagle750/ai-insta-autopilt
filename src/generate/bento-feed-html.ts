/**
 * 1080×1080 terracotta editorial — matches viral IG “how to” / Claude cheat sheet references (real type).
 */
import puppeteer from "puppeteer";
import type { BentoPanel, SingleBentoInfographicPlan } from "../create/single-bento-plan";
import { AGENT_CONFIG } from "../config";

const W = 1080;
const H = 1080;

const TERRA = "#C7512F";
const TERRA_DARK = "#A63F24";
const CREAM = "#FCFAF6";
const INK = "#1A1A1A";
const MUTED = "#5C5856";

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHero(plan: SingleBentoInfographicPlan): string {
  const segs = plan.heroTitleSegments
    .map((s) => {
      const cls = s.accent ? "seg accent" : "seg";
      return `<span class="${cls}">${escapeHtml(s.text)}</span>`;
    })
    .join("");
  const subs = plan.heroSubtitleLines
    .map((l) => `<p class="hero-sub">${escapeHtml(l)}</p>`)
    .join("");
  const eyebrow = plan.heroEyebrow
    ? `<div class="eyebrow">${escapeHtml(plan.heroEyebrow)}</div>`
    : "";
  const tag = plan.heroTagline
    ? `<div class="hero-tag">${escapeHtml(plan.heroTagline)}</div>`
    : "";
  return `
  <header class="hero">
    <div class="hero-main">
      ${eyebrow}
      <h1>${segs}</h1>
      ${subs}
    </div>
    ${tag ? `<div class="hero-aside">${tag}</div>` : ""}
  </header>`;
}

function renderPanel(p: BentoPanel, bodyPx: number, titlePx: number): string {
  const step =
    p.stepNumber != null
      ? `<span class="step-badge" aria-hidden="true">${p.stepNumber}</span>`
      : "";
  const lis = p.lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("");

  switch (p.kind) {
    case "cta_bar":
      return `
    <section class="mod mod-cta">
      ${p.title ? `<div class="cta-title">${escapeHtml(p.title)}</div>` : ""}
      ${p.lines.map((l) => `<p class="cta-line">${escapeHtml(l)}</p>`).join("")}
    </section>`;
    case "code_block":
      return `
    <section class="mod mod-code">
      ${p.title ? `<div class="code-label">${escapeHtml(p.title)}</div>` : ""}
      <pre>${escapeHtml(p.lines.join("\n"))}</pre>
    </section>`;
    case "pro_tip":
      return `
    <section class="mod mod-tip">
      <div class="pill-label">Pro tip</div>
      <h2 style="font-size:${titlePx}px">${escapeHtml(p.title)}</h2>
      <ul style="font-size:${bodyPx}px">${lis}</ul>
    </section>`;
    case "common_mistake":
      return `
    <section class="mod mod-mistake">
      <div class="pill-label mistake">Common mistake</div>
      <h2 style="font-size:${titlePx}px">${escapeHtml(p.title)}</h2>
      <ul style="font-size:${bodyPx}px">${lis}</ul>
    </section>`;
    case "dark_card":
      return `
    <section class="mod mod-dark">
      <div class="mod-head">${step}<h2 style="font-size:${titlePx}px">${escapeHtml(p.title)}</h2></div>
      <ul style="font-size:${bodyPx}px">${lis}</ul>
    </section>`;
    case "blush_card":
      return `
    <section class="mod mod-blush">
      <div class="mod-head">${step}<h2 style="font-size:${titlePx}px">${escapeHtml(p.title)}</h2></div>
      <ul style="font-size:${bodyPx}px">${lis}</ul>
    </section>`;
    default:
      return `
    <section class="mod mod-standard">
      <div class="mod-head">${step}<h2 style="font-size:${titlePx}px">${escapeHtml(p.title)}</h2></div>
      <ul style="font-size:${bodyPx}px">${lis}</ul>
    </section>`;
  }
}

function buildInnerHtml(plan: SingleBentoInfographicPlan, handle: string): string {
  const n = plan.panels.length;
  const bodyPx = n > 7 ? 9.5 : n > 5 ? 10.5 : 11.5;
  const titlePx = n > 7 ? 10 : n > 5 ? 10.5 : 11.5;
  const panelsHtml = plan.panels.map((p) => renderPanel(p, bodyPx, titlePx)).join("");
  return `
<div class="board">
  ${renderHero(plan)}
  <main class="stack">${panelsHtml}</main>
  <footer class="foot">
    <span class="foot-msg">${escapeHtml(plan.footerLeft)}</span>
    <span class="foot-handle">${escapeHtml(handle)}</span>
  </footer>
</div>`;
}

export function buildBentoFeedDocument(plan: SingleBentoInfographicPlan): string {
  const handle = AGENT_CONFIG.handle;
  const inner = buildInnerHtml(plan, handle);
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&family=JetBrains+Mono:wght@400;500&family=Playfair+Display:ital,wght@0,700;0,800;1,700&display=swap" rel="stylesheet"/>
<style>
:root {
  --cream: ${CREAM};
  --terra: ${TERRA};
  --terra-dk: ${TERRA_DARK};
  --ink: ${INK};
  --muted: ${MUTED};
}
* { margin:0; padding:0; box-sizing:border-box; }
body {
  width:${W}px; height:${H}px;
  overflow:hidden;
  background: var(--cream);
  font-family: 'Inter', system-ui, sans-serif;
  color: var(--ink);
}
.board {
  width:100%; height:100%;
  padding: 12px 14px 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.hero {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex: 0 0 auto;
  padding-bottom: 6px;
  border-bottom: 2px solid var(--ink);
}
.hero-main { flex: 1; min-width: 0; }
.hero-aside {
  flex: 0 0 38%;
  text-align: right;
  padding-top: 2px;
}
.hero-tag {
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.35;
  color: var(--muted);
  font-style: italic;
}
.eyebrow {
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--terra);
  margin-bottom: 3px;
}
.hero h1 {
  font-family: 'Playfair Display', Georgia, serif;
  font-weight: 800;
  font-size: 31px;
  line-height: 1.08;
  letter-spacing: -0.02em;
  color: var(--ink);
}
.hero h1 .seg.accent { color: var(--terra); }
.hero-sub {
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.35;
  margin-top: 3px;
  color: var(--muted);
  max-width: 95%;
}
.stack {
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mod {
  flex: 1 1 0;
  min-height: 0;
  border-radius: 10px;
  padding: 6px 10px 6px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 2px 6px rgba(0,0,0,0.06);
}
.mod-standard {
  background: #fff;
  border: 1px solid #e8e4dc;
  border-left: 4px solid var(--terra);
}
.mod-dark {
  background: var(--ink);
  color: #f7f7f5;
  border: 1px solid var(--ink);
}
.mod-dark h2 { color: #fff; }
.mod-dark ul { color: #e8e4dc; }
.mod-blush {
  background: #F7E6E4;
  border: 1px solid #e8d4d0;
  border-left: 4px solid var(--terra);
}
.mod-cta {
  flex: 0 0 auto;
  background: linear-gradient(180deg, var(--terra) 0%, var(--terra-dk) 100%);
  color: #fff;
  text-align: center;
  justify-content: center;
  padding: 8px 12px;
  border: none;
  box-shadow: 0 2px 8px rgba(199,81,47,0.35);
}
.mod-cta .cta-title {
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  opacity: 0.9;
  margin-bottom: 2px;
}
.mod-cta .cta-line {
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.3;
}
.mod-code {
  flex: 0 0 auto;
  background: #2d2d2d;
  color: #f0eae4;
  border: 1px solid #1a1a1a;
  font-family: 'JetBrains Mono', monospace;
}
.code-label {
  font-family: 'Inter', sans-serif;
  font-size: 8px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--terra);
  margin-bottom: 3px;
}
.mod-code pre {
  font-size: 8.5px;
  line-height: 1.4;
  white-space: pre-wrap;
  word-break: break-word;
}
.mod-tip {
  background: #dceee6;
  border: 1px solid #b8d4c4;
}
.mod-mistake {
  background: #fcece8;
  border: 1px solid #e8ccc4;
}
.pill-label {
  font-size: 7.5px;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #1e6b4e;
  margin-bottom: 2px;
}
.pill-label.mistake { color: var(--terra-dk); }
.mod-head {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
  margin-bottom: 3px;
}
.step-badge {
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--terra);
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}
.mod h2 {
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  line-height: 1.15;
  color: var(--ink);
  flex: 1;
}
.mod-dark .step-badge { background: var(--terra); }
.mod ul {
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  padding-left: 14px;
  margin: 0;
  line-height: 1.32;
  font-weight: 600;
  color: #252220;
}
.mod-dark ul { color: #e0dcd6; }
.mod li { margin-bottom: 1px; }
.foot {
  flex: 0 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: var(--ink);
  color: #f2f0ec;
  margin: 2px -2px 0;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 9.5px;
  font-weight: 700;
}
.foot-msg { max-width: 74%; line-height: 1.25; opacity: 0.95; }
.foot-handle { color: #c9c5c0; font-weight: 800; }
</style></head><body>${inner}</body></html>`;
}

export async function renderBentoFeedPng(plan: SingleBentoInfographicPlan): Promise<Buffer> {
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
    ],
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
    const doc = buildBentoFeedDocument(plan);
    await page.setContent(doc, { waitUntil: "load", timeout: 60_000 });
    await new Promise((r) => setTimeout(r, 1600));
    const screenshot = await page.screenshot({
      type: "png",
      clip: { x: 0, y: 0, width: W, height: H },
    });
    return Buffer.from(screenshot);
  } finally {
    await browser.close();
  }
}
