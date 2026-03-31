/**
 * Structured layout for Puppeteer-rendered feed singles — terracotta editorial theme (IG reference style).
 */
import Anthropic from "@anthropic-ai/sdk";
import { loadEnv } from "../load-env";
import { sanitizeInstagramUserText } from "../instagram-guardrails";

loadEnv();

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

/** Panel visual kind — match viral “how to” carousels (terracotta, dark cards, CTA strip, etc.). */
export type BentoPanelKind =
  | "standard"
  | "dark_card"
  | "blush_card"
  | "cta_bar"
  | "pro_tip"
  | "common_mistake"
  | "code_block";

export interface BentoTitleSegment {
  text: string;
  accent: boolean;
}

export interface BentoPanel {
  title: string;
  lines: string[];
  kind: BentoPanelKind;
  /** Optional step badge (orange circle) like “1” “2” */
  stepNumber?: number | null;
}

export interface SingleBentoInfographicPlan {
  heroEyebrow: string;
  /** Build the main headline from segments: accent=true → terracotta serif (reference style). */
  heroTitleSegments: BentoTitleSegment[];
  heroSubtitleLines: string[];
  /** Small line top-right or under title (reference subtitles). */
  heroTagline: string;
  panels: BentoPanel[];
  footerLeft: string;
  caption: string;
  hashtags: string;
}

function extractJson(text: string): string {
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first === -1 || last === -1) return text.trim();
  return text.slice(first, last + 1);
}

const KINDS: BentoPanelKind[] = [
  "standard",
  "dark_card",
  "blush_card",
  "cta_bar",
  "pro_tip",
  "common_mistake",
  "code_block",
];

function parseKind(v: unknown): BentoPanelKind {
  const s = String(v ?? "standard").toLowerCase().replace(/-/g, "_");
  return KINDS.includes(s as BentoPanelKind) ? (s as BentoPanelKind) : "standard";
}

/**
 * One Claude call: brief → JSON for terracotta editorial HTML renderer.
 */
export async function planSingleBentoFromContext(
  topic: string,
  context: string
): Promise<SingleBentoInfographicPlan> {
  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `You convert a MANDATORY SINGLE INFOGRAPHIC BRIEF into structured JSON for an HTML renderer.

VISUAL TARGET (match high-end Instagram “how to” / cheat sheet carousels):
- Cream paper background, **terracotta / burnt orange** (#C7502E–#D37556) for emphasis — NOT rainbow pastel blocks.
- **Serif main headline** with **key words in terracotta** (like “How to **start using** **Claude Code**”).
- **White + dark charcoal + pale blush** cards in a grid feel; **full-width terracotta bar** for one punchy quote or mantra if the brief has it.
- Optional **numbered steps**: orange circle with white number before section title.
- **PRO TIP** panel: soft sage/mint tint. **COMMON MISTAKE** panel: soft peach tint.
- **code_block** kind: short CLAUDE.md or command lines in a **dark charcoal** block (monospace), only if brief implies code.
- **cta_bar**: 1–2 short lines, white text on terracotta — big lesson or “you’re the PM…” style line.

RULES:
1) **heroTitleSegments**: array of { "text", "accent" }. Concatenation = full title. Set accent true for phrases to highlight in terracotta (product names, action phrases).
2) **heroTagline**: one short supporting line (serif or sans small), can be empty.
3) **panels**: each brief section → { title, lines[], kind, stepNumber? }. Use **standard** for most (white card, terracotta left rule). Vary **dark_card**, **blush_card** for contrast in first rows if it fits. End with **pro_tip** and **common_mistake** if brief has pitfalls/tips; else infer one short tip + one mistake from content.
4) **lines**: each string is one bullet, ≤10 words, verbatim from brief when possible.
5) **caption** / **hashtags** from SUGGESTED_CAPTION and SUGGESTED_HASHTAGS (plain text).
6) **footerLeft** from BOTTOM STRIP.

Topic: ${topic.slice(0, 200)}

Context:
---
${context.slice(0, 24000)}
---

Output ONLY valid JSON:
{
  "heroEyebrow": "",
  "heroTitleSegments": [ { "text": "", "accent": false } ],
  "heroSubtitleLines": [""],
  "heroTagline": "",
  "panels": [
    { "title": "", "lines": [""], "kind": "standard", "stepNumber": null }
  ],
  "footerLeft": "",
  "caption": "",
  "hashtags": "#a #b"
}`,
      },
    ],
  });

  const text = response.content[0]?.type === "text" ? response.content[0].text : "";
  const cleaned = extractJson(text).replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  const raw = JSON.parse(cleaned) as Record<string, unknown>;

  const segmentsRaw = Array.isArray(raw.heroTitleSegments) ? raw.heroTitleSegments : [];
  let heroTitleSegments: BentoTitleSegment[] = segmentsRaw.map((s) => {
    const o = s as Record<string, unknown>;
    return {
      text: String(o.text ?? ""),
      accent: Boolean(o.accent),
    };
  });
  if (heroTitleSegments.length === 0) {
    const fallback = String(raw.heroTitle ?? topic ?? "Guide").trim();
    heroTitleSegments = [{ text: fallback, accent: false }];
  }

  const panelsRaw = Array.isArray(raw.panels) ? raw.panels : [];
  const panels: BentoPanel[] = panelsRaw.map((p) => {
    const o = p as Record<string, unknown>;
    const lines = Array.isArray(o.lines) ? o.lines.map((x) => String(x).trim()).filter(Boolean) : [];
    const step = o.stepNumber;
    const stepNumber =
      typeof step === "number" && step >= 1 && step <= 9
        ? step
        : typeof step === "string" && /^\d$/.test(step)
          ? Number(step)
          : undefined;
    return {
      title: String(o.title ?? "Section").trim(),
      lines: lines.length ? lines : ["—"],
      kind: parseKind(o.kind),
      stepNumber,
    };
  });

  if (panels.length === 0) {
    panels.push({
      title: "Overview",
      lines: [String(heroTitleSegments.map((s) => s.text).join("") || topic).slice(0, 220)],
      kind: "standard",
    });
  }

  const subtitleLines = Array.isArray(raw.heroSubtitleLines)
    ? raw.heroSubtitleLines.map((x) => String(x).trim()).filter(Boolean)
    : [];

  return {
    heroEyebrow: String(raw.heroEyebrow ?? "").trim(),
    heroTitleSegments,
    heroSubtitleLines: subtitleLines,
    heroTagline: String(raw.heroTagline ?? "").trim(),
    panels,
    footerLeft: String(raw.footerLeft ?? "Save this post.").trim(),
    caption: sanitizeInstagramUserText(String(raw.caption ?? "").trim(), "bentoPlan.caption"),
    hashtags: sanitizeInstagramUserText(String(raw.hashtags ?? "").trim(), "bentoPlan.hashtags"),
  };
}
