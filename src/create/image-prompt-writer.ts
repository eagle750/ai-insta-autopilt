import Anthropic from "@anthropic-ai/sdk";
import { loadEnv } from "../load-env";
import { AGENT_CONFIG, type FeedTheme } from "../config";

loadEnv();

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

export interface InfographicImagePack {
  imagePrompt: string;
  caption: string;
  hashtags: string;
}

/** One square frame in an Instagram carousel (swipe post). */
export interface CarouselSlidePrompt {
  /** problem | mechanism | solution | takeaway — for Claude’s planning only */
  role: string;
  /** Short human label, e.g. "The problem" */
  slideLabel: string;
  /** Full standalone Gemini prompt for this 1:1 slide only */
  imagePrompt: string;
}

export interface CarouselImagePack {
  slides: CarouselSlidePrompt[];
  caption: string;
  hashtags: string;
}

const handle = AGENT_CONFIG.handle;

function singleImageSystemPrompt(theme: FeedTheme): string {
  const sharedJson = `Output ONLY valid JSON with these fields:
{
  "imagePrompt": "detailed image generation prompt",
  "caption": "engaging Instagram caption with line breaks",
  "hashtags": "#relevant #hashtags as one string"
}`;

  if (theme === "light") {
    return `You are an expert Instagram content creator for a tech education account (${handle}). You write image prompts for **light-mode** tech infographics: editorial, airy, high-end newsletter / Notion / Figma marketing quality — NOT dark neon.

${sharedJson}

IMAGE PROMPT RULES (LIGHT THEME):
- Start with: "Create a professional tech infographic for Instagram (square 1:1), light mode, premium export quality."
- **NO top category pill or tag** — do **not** include labels like "TECH NEWS", "BREAKING", "DEV TIPS", or "INSTAGRAM POST". Start the layout with the **main title** only (optionally a subtitle directly under it). No colored chip above the headline.
- **Background:** warm off-white / paper #FAFAF8 to #F2F1ED subtle gradient, or very soft cool gray #F7F8FA — clean and bright, no dark bands.
- **Surfaces:** white or very light gray cards with soft diffuse shadow (not harsh), 12–20px rounded corners, thin hairline borders #E5E4E0 optional.
- **Text containment (critical):** Every character must sit **inside** its card with **at least 36–48px inner padding** on all sides. **No overflow** into adjacent columns or off the canvas. Use **short bullets** (3–6 words each, max two lines per bullet); if using 3 columns, **reduce body font size** so lines wrap cleanly inside each card. In the imagePrompt, spell out explicit line breaks for long phrases (e.g. show bullets as 2 short lines). Never let text cross panel boundaries.
- **Typography:** charcoal headings #1C1C1E, body #3C3C43, muted labels #6B6B70 — **all text razor-sharp**, no glow. Bold sans for titles.
- **Accents (brand-like, not neon):** indigo #5B4FD4, coral #E8604C, teal #1A9E7A — use as fills, left borders, small icons, or thin accent bars — **not** neon outer glow.
- **Layout:** strong title + subtitle, then 2–4 equal-width columns OR flowchart — cards must have equal width with clear gutters between them so text cannot visually bleed across.
- **Quality:** Figma-export crisp vectors, **no JPEG noise**, **perfect spelling** on every label (proofread "framework", "abstraction", etc.); list exact strings that must appear on-canvas.
- Include "${handle}" once in footer, small and muted indigo or gray. No extra headline or caption text cut off at the bottom edge.
- Forbid: dark mode, neon halos, muddy gradients, stock photo clutter, illegible microcopy, category pills at top, text touching or crossing card edges.`;
  }

  return `You are an expert Instagram content creator for a tech education account (${handle}). You write image prompts that match **top-tier crisp tech infographics** (neon on dark navy, multi-panel layouts, poster-quality typography — like premium "explainer" posts, NOT soft AI paintings).

${sharedJson}

IMAGE PROMPT RULES (DARK THEME):
- Start with: "Create a professional tech infographic for Instagram (square 1:1), premium export quality."
- **Layout tier:** Prefer a **multi-panel vertical story** when the topic is a process or anatomy: (1) optional small pill at top OR go straight to title, (2) huge glowing title + subtitle, (3) **2–4 equal vertical columns** labeled STEP 1 / STEP 2… each with: icon + short title + **2 short lines max** per bullet (≤6 words per line), (4) optional **bottom horizontal strip** "ecosystem" tying humans / cloud / product. For architecture topics, use a **clean flowchart** with the same crisp neon boxes and thin arrows — never muddy or painterly.
- **Text containment:** All copy must stay **inside** each neon box with **≥32px padding**; no text bleeding into neighboring panels; shorten bullets or shrink type if needed.
- **Visual quality:** "Ultra-sharp vector UI / Figma export aesthetic: thin consistent stroke weights, flat or isometric icons, smooth neon rim lights, **no JPEG artifacts**, **no blurry small text**, **no misspelled words anywhere** — proofread every label."
- Dark background: deep navy #0a0e27 → #1a1a2e gradient. Accents: neon cyan #00d4ff, purple #7c3aed, pink/magenta highlights, electric green #00ff88, orange #ff6b35.
- Typography: bold condensed sans for titles; clean regular sans for body; **all text high contrast**; avoid glow behind body copy.
- Include "${handle}" once (footer or corner), subtle.
- List **exact strings** that must appear on-canvas (headings, step titles, labels) so the image model has no freedom to garble spelling.
- Explicitly forbid: motion blur, depth-of-field on text, watercolor, stock photo textures, illegible microcopy.`;
}

export async function generateImagePrompt(
  topic: string,
  context: string,
  theme: FeedTheme = "dark"
): Promise<InfographicImagePack> {
  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2200,
    system: singleImageSystemPrompt(theme),
    messages: [
      {
        role: "user",
        content: `Create an Instagram infographic about this trending tech topic (theme: ${theme}):

Topic: ${topic}
Context: ${context}

Output ONLY the JSON.`,
      },
    ],
  });

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  return JSON.parse(cleaned) as InfographicImagePack;
}

/**
 * Multi-slide carousel: problem → (optional) what happened / diagram → solution or takeaway.
 * Each `imagePrompt` must work alone as one square; same visual language across slides.
 */
export async function generateCarouselImagePack(
  topic: string,
  context: string,
  slideCount: number
): Promise<CarouselImagePack> {
  const count = Math.min(8, Math.max(2, slideCount));

  const narrativeHint =
    count === 2
      ? "Slide 1 = THE PROBLEM (pain, stakes, what breaks). Slide 2 = THE FIX or diagrammatic resolution (flowchart / before-after / architecture that solves it)."
      : count === 3
        ? "Slide 1 = THE PROBLEM. Slide 2 = WHAT HAPPENED / WHY IT BREAKS (pure diagram: sequence, flowchart, layers — minimal new text, focus on arrows and boxes). Slide 3 = SOLUTION or KEY TAKEAWAY (how to fix it, best practice, or summary panel)."
        : `Exactly ${count} slides: open with problem, middle slide(s) are mechanism/diagram/deep-dive, final slide is solution or strong CTA takeaway.`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    system: `You are an expert Instagram tech educator (${handle}). You design **multi-slide carousel** image prompts (swipe → next frame).

Output ONLY valid JSON:
{
  "slides": [
    { "role": "problem|mechanism|solution|takeaway", "slideLabel": "short label", "imagePrompt": "full prompt for THIS slide only" }
  ],
  "caption": "Works as the carousel caption; mention swiping through slides; line breaks OK",
  "hashtags": "#tags as one string"
}

RULES:
- Provide exactly ${count} slides in order.
- Each imagePrompt is a **complete** prompt for ONE square 1:1 Instagram image (do not assume other slides are visible).
- **Same visual system** on every slide: dark navy #0a0e27–#1a1a2e, neon cyan/purple/pink accents, ultra-sharp vector UI, ${handle} small in a corner, **small badge "Slide X/${count}"** top-left or bottom.
- List **exact strings** that must appear on that slide (spell perfectly). No soft painterly look; Figma-export crispness.
- Slide 1 hooks with the problem headline. Middle slides are diagram-heavy. Last slide lands the lesson or fix.
- ${narrativeHint}`,
    messages: [
      {
        role: "user",
        content: `Plan a ${count}-slide tech carousel for Instagram.

Topic: ${topic}
Context: ${context}

Output ONLY the JSON.`,
      },
    ],
  });

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  const parsed = JSON.parse(cleaned) as CarouselImagePack;

  if (!Array.isArray(parsed.slides) || parsed.slides.length !== count) {
    throw new Error(
      `Carousel pack: expected ${count} slides, got ${parsed.slides?.length ?? 0}`
    );
  }

  for (let i = 0; i < parsed.slides.length; i++) {
    const s = parsed.slides[i];
    if (!s?.imagePrompt?.trim()) {
      throw new Error(`Carousel slide ${i + 1} missing imagePrompt`);
    }
  }

  return parsed;
}
