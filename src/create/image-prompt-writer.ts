import Anthropic from "@anthropic-ai/sdk";
import { loadEnv } from "../load-env";
import { AGENT_CONFIG, FEED_IMAGE_DENSITY } from "../config";
import {
  resolveCarouselFeedAspect,
  type GeminiImageAspect,
} from "../generate/ai-image-renderer";

loadEnv();

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

export interface InfographicImagePack {
  imagePrompt: string;
  caption: string;
  hashtags: string;
}

/** One frame in an Instagram carousel (swipe post); aspect from `GEMINI_CAROUSEL_ASPECT` (default 1:1). */
export interface CarouselSlidePrompt {
  /** problem | mechanism | solution | takeaway — for Claude’s planning only */
  role: string;
  /** Short human label, e.g. "The problem" */
  slideLabel: string;
  /** Full standalone Gemini prompt for this slide only */
  imagePrompt: string;
}

export interface CarouselImagePack {
  slides: CarouselSlidePrompt[];
  caption: string;
  hashtags: string;
}

const handle = AGENT_CONFIG.handle;

function resolveVisualTheme(): string {
  return process.env.VISUAL_THEME?.trim().toLowerCase() ?? "";
}

/**
 * Default feed look when `VISUAL_THEME` is unset: viral save-style bento (your reference carousels).
 * Set `VISUAL_THEME=light` for the older minimal white-card look. `blueprint_grid` = engineering poster.
 * `comparison_white_cards` = dense three-column white cards on light gray (routing / “A vs B vs C” explainers).
 */
function effectiveFeedVisualTheme(): string {
  const t = resolveVisualTheme();
  return t || "bento_editorial";
}

function isBentoEditorialTheme(t: string): boolean {
  return (
    t === "bento_editorial" ||
    t === "bento" ||
    t === "magazine" ||
    t === "reference" ||
    t === "viral_cheatsheet"
  );
}

function isBlueprintTheme(t: string): boolean {
  return t === "blueprint_grid" || t === "blueprint";
}

/** Dense “tech explainer” look: light gray canvas + three equal white columns (ChatGPT vs Gemini vs Claude style). */
function isComparisonWhiteCardsTheme(t: string): boolean {
  return (
    t === "comparison_white_cards" ||
    t === "comparison_columns" ||
    t === "triple_column_cards" ||
    t === "routing_architecture" ||
    t === "white_column_compare"
  );
}

function hideCarouselSlideBadge(): boolean {
  const v = process.env.CAROUSEL_HIDE_SLIDE_BADGE?.trim() ?? "";
  return v === "1" || v.toLowerCase() === "true";
}

/**
 * One frame = save-worthy cheat sheet: use almost every pixel for structure + type (not hero + whitespace).
 * Density bands: see `FEED_IMAGE_DENSITY` in config (cheatSheet ≈94–98%).
 */
function fullPageCheatSheetRules(
  scope: "single" | "carousel_slide",
  carouselAspect?: GeminiImageAspect
): string {
  const pctLo = Math.round(FEED_IMAGE_DENSITY.cheatSheetMin * 100);
  const pctHi = Math.round(FEED_IMAGE_DENSITY.cheatSheetMax * 100);
  const frame =
    scope === "single"
      ? "This **one** image must **pack the entire canvas** like a printed reference poster — not a logo slide, not a hero with 60% empty paper."
      : carouselAspect === "9:16"
        ? "Each slide must **fill the 9:16 portrait frame** — **top-anchored** stacked bands; **no** tall empty pillar, **no** huge blank fifth at top or bottom."
        : "Each slide must **fill the square** — **not** a calm minimalist layout, **not** a tiny diagram floating in the middle.";
  const minZones = scope === "single" ? "6" : "5";
  return `MAXIMUM CANVAS DENSITY (mandatory — ${scope === "single" ? "single feed image" : "each carousel slide"}):
- ${frame}
- **Use almost all space:** target **≥${pctLo}–${pctHi}%** of the canvas covered by panels, ribbons, dividers, table cells, micro-chips, icons with labels, or typographic blocks. **Outer margin ≤3–5% of the frame per edge** (think ~32–54px at 1080px — **tight**). **Forbidden:** empty top or bottom **quarter**, “breathing room” aesthetics, **vertically centered** small card clusters surrounded by void, one small card on blank paper, decorative voids.
- **CRITICAL LAYOUT RULE:** **Do not vertically center** the main content. Anchor the **primary block to the top** (title strip) and **grow downward** with **small gaps** (≤~1–1.5% frame height between bands — like a tight poster). The main column/panel row must **extend downward** to sit just above the footer/handle — **equal-height columns** that **stretch** to consume that vertical space. If columns look short, **add** more bullet rows, keyword chips, micro-facts, or a right **keyword rail** — never leave a white band between cards and footer.
- **Zoned layout:** **at least ${minZones} distinct visual zones** (stacked horizontal bands and/or bento tiles). Each zone has its **own title bar or subhead**. Tall canvases: **stack bands top-to-bottom** — **no** vertical dead column; wide canvases: **fill side rails** with narrow keyword chips — never leave a bare margin strip.
- **Full-bleed rows:** major sections **span nearly full width** (minus tiny gutter). Nested: **two or three columns inside a band**, each column **equally dense**; **stretch** card bodies to the same bottom edge.
- **Utility stack:** **many** short lines (3–7 words) per zone — comparisons, checklists, mini-table, flow arrows, KPI pills. If a zone looks "airy," **add** sub-bullets, micro-facts, or a labeled diagram.
- **Hooks (pick ≥2):** without vs with, numbered workflow, 2–4 stat chips, mistakes strip, feature×tool matrix — all **tight**, not sparse.
- **Thumbnail test:** reads **crowded with value**, not empty.
- **Text must be horizontal** (normal reading orientation). **Forbidden:** sideways or 90°-rotated margin labels — they render as **mirrored/garbled** text in diffusion models.
- Still: **text containment** inside each cell — no overflow, no illegible micro-type.`;
}

/**
 * Reference: blueprint / technical planning poster — light grid, serif headline, orange + steel-blue accents, dark callout strips (on light canvas).
 */
function blueprintGridVisualRules(
  count: number,
  hideSlideBadge: boolean,
  opts?: { singleFeedImage?: boolean; carouselAspect?: GeminiImageAspect }
): string {
  const singleFeed = opts?.singleFeedImage ?? false;
  const isVertCarousel = !singleFeed && opts?.carouselAspect === "9:16";
  const beginLine = isVertCarousel
    ? `Begin each imagePrompt with: "Create a vertical 9:16 portrait Instagram tech infographic, premium export quality."`
    : `Begin each imagePrompt with: "Create a square 1:1 Instagram tech infographic, premium export quality."`;
  const footerCta = singleFeed
    ? `**Single-image post:** footer = small **${handle}** only — **do not** add "Swipe for more" or carousel hints.`
    : `small **orange rounded pill** with white text "Swipe for more →" when the brief asks for swipe CTA.`;
  return `- **VISUAL THEME: BLUEPRINT GRID** (${singleFeed ? "this image" : "every slide"} — same system):
  - ${beginLine}
  - **Background:** very light warm gray with a **subtle engineering grid** (faint lines, like graph paper) — stay **light mode** overall; the canvas is never a dark void.
  - **Typography:** **Main headline in an elegant bold serif** (Playfair / Georgia style). Subheads and body in **clean modern sans** (Inter-like). High contrast charcoal text on light surfaces.
  - **Accents:** **vibrant orange** for section labels, bullet dots, thin horizontal rules, and CTA pill borders. **Muted steel blue** for small **ALL-CAPS** eyebrow labels (e.g. category line under top margin).
  - **Layout:** structured **white rounded cards** in **two or three columns** where possible, soft shadows — **≥95% frame fill**; **stack bands** so vertical space is consumed; **no** large plain grid paper areas without labels.
  - **Callout band:** use a **dark charcoal rounded horizontal band** for one "PRO TIP" or key warning per slide where the brief implies it — **white sans text inside** that band only (not the whole slide).
  - **Footer CTA:** ${footerCta}
  - **Text containment:** inner padding in every card; no overflow; legible type — no microscopic labels.
  - **${handle}** once per slide, small, footer. ${
    hideSlideBadge
      ? "Do **not** render slide counters (no \"Slide 1/6\", no \"1/6\")."
      : `Optional tiny progress hint only if subtle — prefer omitting counters for this theme.`
  }
  - **Never** paint hash-hex color codes as visible characters. No fake logos of unrelated brands.
  - **Grids:** Any N×M grid must have **text in every cell** — no empty tiles or orphan dots. Size the grid to the item count.`;
}

/**
 * Reference: viral LinkedIn / IG cheatsheets — colored bento blocks, serif hero, optional comparison table header row.
 * Avoid generic “AI gradient” purple sludge.
 */
function bentoEditorialMagazineRules(
  count: number,
  hideSlideBadge: boolean,
  opts?: { singleFeedImage?: boolean; carouselAspect?: GeminiImageAspect }
): string {
  const singleFeed = opts?.singleFeedImage ?? false;
  const isVertCarousel = !singleFeed && opts?.carouselAspect === "9:16";
  const beginLine = isVertCarousel
    ? `Begin each imagePrompt with: "Create a vertical 9:16 portrait Instagram tech infographic, premium export quality, editorial magazine bento layout."`
    : `Begin each imagePrompt with: "Create a square 1:1 Instagram tech infographic, premium export quality, editorial magazine bento layout."`;
  const slideWord = singleFeed ? "this image" : "every slide";
  const trimWord = isVertCarousel ? "frame" : "square";
  return `- **VISUAL THEME: BENTO EDITORIAL MAGAZINE** (${slideWord} — match **high-retention save posts**, not generic AI wallpaper):
  - ${beginLine}
  - **Canvas:** warm **cream or eggshell paper** — inviting and print-like, **not** cold gray void. Optional **thin charcoal keyline** around the whole ${trimWord} like a poster trim.
  - **Typography:** **Main headline: large bold SERIF** (Playfair / Fraunces / editorial high-contrast serif). **Section titles:** strong sans in ALL CAPS or title case on a **tinted title bar**. **Body:** clean geometric sans, black or near-black on light panels.
  - **Color (non-negotiable variety):** **Each major section = a different clearly distinct soft saturated panel** — rotate through **sage green, butter yellow, soft lavender, peach coral, powder blue, terracotta / rust strip**. Neighboring panels must **not** merge into one muddy color. **Forbidden:** all-white layout, indigo-purple **gradient mush**, neon cyan, dark glass UI, “startup hero” abstract blobs.
  - **Layout:** **stacked full-width bento bands** and/or **2×2 / 3×2 colored tiles** filling **≥95%** of the frame. For feature matrices: **dark navy or deep violet table header row**, **zebra** white / pale gray body rows, thin rules — **SaaS comparison sheet** clarity.
  - **Details:** small circular bullet dots, KPI mini-boxes (big number + label), thin dividers between bands; **no** stock photos, **no** people, **no** fake logos.
  - **${handle}** once, small, bottom on neutral cream strip or corner.
  - ${hideSlideBadge ? `Do **not** render slide counters.` : `Optional muted "Slide X/${count}" only if needed.`}
  - **Never** paint hex codes as visible characters. **Grids/tables:** text in **every** cell.
  - **Still** obey short on-canvas lines (≤7 words) where the prompt lists bullets — image models garble long lines.`;
}

/**
 * Reference: high-density three-column “routing / vs” posters — white cards on light gray, accent-colored column titles only (not full-bleed multicolor bento).
 */
function comparisonWhiteCardsVisualRules(
  count: number,
  hideSlideBadge: boolean,
  opts?: { singleFeedImage?: boolean; carouselAspect?: GeminiImageAspect }
): string {
  const singleFeed = opts?.singleFeedImage ?? false;
  const isVertCarousel = !singleFeed && opts?.carouselAspect === "9:16";
  const beginLine = isVertCarousel
    ? `Begin each imagePrompt with: "Create a vertical 9:16 portrait Instagram tech infographic, premium export quality, dense three-column white-card layout."`
    : `Begin each imagePrompt with: "Create a square 1:1 Instagram tech infographic, premium export quality, dense three-column white-card layout."`;
  const slideWord = singleFeed ? "this image" : "every slide";
  const cardBlockFill = isVertCarousel
    ? "**≥88%** of the portrait height below the hero for the main white-card / pill block (cards **stretch** to equal height)"
    : "**≥88%** of the frame below the hero for the main card block (cards **stretch** to equal height)";
  return `- **VISUAL THEME: COMPARISON WHITE COLUMNS** (${slideWord} — match **dense save-style** “A vs B vs C” / request-routing explainers):
  - ${beginLine}
  - **Background:** very light **cool gray → white** gradient (#F3F4F6 → #FAFBFD) — bright, **not** warm cream, **not** a dark void.
  - **Hero (top, tiny):** **one main title** (bold sans, charcoal) + optional **one** subtitle line. **Hero + gap below ≤ ~12% of frame height** — the rest is **content**, not margin.
  - **Primary layout (default when content has 2–4 parallel tracks):** **three equal-width columns** of **white rounded cards** (16–20px radius), **soft drop shadow**, **narrow gutters** (~1.5–2% frame width). **FORBIDDEN:** a short row of cards **floating in the vertical center** with empty paper above and below. **Required:** cards are **top-aligned under the title**, **equal height**, bottom edges **aligned**, and the card block occupies (${cardBlockFill}). **Pack** each column with enough lines that **no card shows a large empty white area at the bottom** — add bullets, chips, or a one-line “tip” row if needed.
  - **Column identity:** each column has a **compact** **bold header** (topic name) in a **distinct accent** — **header band height = tight to text** (forbid a tall colored box with one line and empty space below inside it). Colors: **deep indigo/navy**, **salmon/coral**, **teal** — header only; **card fill stays white**. Extra keywords: **horizontal** micro-pills stacked **vertically** — **forbid** **vertical-rotated** or **sideways** text on the left/right edge (models garble it). If the brief has only two ideas, use **two wide columns + a third rail** of **small horizontal** chips, not one blank column.
  - **Inside each column:** **numbered subsections** "1." "2." "3." (and "4." if needed) — **number + subhead in that column’s accent**; **at least 3–6 short bullet lines** total per column unless the brief is shorter — **tight** line spacing. **No** huge empty gaps between subsections.
  - **Typography:** **clean sans-serif throughout** (Inter / SF style). **Sharp** hierarchy: title > column header > numbered subhead > bullets.
  - **Alternative when 3 columns don’t fit the brief:** **stacked full-width white bands / pills** (dense vertical stack, **small** gaps between rows) — same white-card language — **≥96%** frame fill.
  - **${handle}** once, **small**, centered in the **footer** margin (muted blue-gray). ${
    hideSlideBadge
      ? `Do **not** render slide counters.`
      : `Optional tiny "Slide X/${count}" in footer corner if needed.`
  }
  - **Never** paint hex codes as visible text. **Forbidden:** minimalist single floating card on empty background, multicolor **full-tile** bento blocks as the main look, category pills above the title, illegible micro-type.`;
}

function minimalCarouselLightRules(
  count: number,
  hideSlideBadge: boolean,
  aspect: GeminiImageAspect
): string {
  const shape =
    aspect === "9:16" ? "vertical 9:16 portrait" : "square 1:1";
  return `- **Same LIGHT visual system on every slide** (minimal white cards — set VISUAL_THEME=bento_editorial for colored bento):
  - Begin each imagePrompt with: "Create a professional tech infographic for Instagram (${shape}), light mode, premium export quality."
  - **No floating cluster:** **Do not** vertically center the main panels — **top-align** under the headline; **tight** vertical spacing between bands; **≤3–5%** outer margin.
  - **Background:** warm off-white / paper subtle gradient, or very soft cool gray — bright, clean; **forbid** dark navy, black, or full-bleed neon voids.
  - **Cards:** white (or very light gray) with **soft diffuse drop shadow** (subtle elevation), **16–20px rounded corners**, optional hairline border.
  - **Typography:** charcoal titles, body gray, muted labels — razor-sharp sans, **no glow** on text.
  - **Accents (not neon):** indigo, coral, teal — column headers, left borders, icons, thin bars only. **Do not** write hash-plus-hex as visible on-canvas text (use color names in instructions only).
  - **NO top category pill** or chip ("TECH NEWS", etc.). Lead with the slide’s real headline / diagram title only.
  - **Text containment:** ≥36–48px inner padding in every card; short bullets; equal column widths with clear gutters — no overflow into neighbors.
  - **${handle}** once per slide, small, footer or corner, muted indigo or gray. ${
        hideSlideBadge
          ? "Do **not** render any slide-number text (no \"Slide X/Y\", no \"1/7\", no counters)."
          : `Small discrete badge **"Slide X/${count}"** (muted), not a loud neon sticker.`
      }
  - **Forbid:** dark mode panels, neon cyan/purple/pink on navy, outer glow halos, painterly noise, illegible microcopy, **minimalist sparse layouts**, oversized empty margins.`;
}

/** Claude system block for carousel slide prompts — aligned with `singleImageSystemPrompt()`. Default = bento editorial; optional VISUAL_THEME. */
function carouselImageSystemPrompt(count: number): string {
  const hideSlideBadge = hideCarouselSlideBadge();
  const carouselAspect = resolveCarouselFeedAspect();
  const theme = effectiveFeedVisualTheme();
  const shapeRule =
    carouselAspect === "9:16"
      ? "ONE **9:16 portrait** Instagram image (tall frame; do not assume other slides are visible)"
      : "ONE **square 1:1** Instagram image (do not assume other slides are visible)";
  const lightVisual = isBlueprintTheme(theme)
    ? blueprintGridVisualRules(count, hideSlideBadge, { carouselAspect })
    : isComparisonWhiteCardsTheme(theme)
      ? comparisonWhiteCardsVisualRules(count, hideSlideBadge, { carouselAspect })
      : isBentoEditorialTheme(theme)
        ? bentoEditorialMagazineRules(count, hideSlideBadge, { carouselAspect })
        : minimalCarouselLightRules(count, hideSlideBadge, carouselAspect);

  return `You are an expert Instagram tech educator (${handle}). You design **multi-slide carousel** image prompts (swipe → next frame).

Output ONLY valid JSON:
{
  "slides": [
    { "role": "problem|mechanism|solution|takeaway", "slideLabel": "short label", "imagePrompt": "full prompt for THIS slide only" }
  ],
  "caption": "Works as the carousel caption; mention swiping through slides; line breaks OK",
  "hashtags": "#tags as one string"
}

INSTAGRAM COPY (JSON fields only):
- "caption" and "hashtags" must be **plain text** for the Instagram API — no Markdown (no **bold**, no *italic*, no __). Newlines in caption are OK.

RULES:
- Provide exactly ${count} slides in order.
- Each imagePrompt is a **complete** prompt for ${shapeRule}.
${lightVisual}
${fullPageCheatSheetRules("carousel_slide", carouselAspect)}
- **Grid / matrix layouts:** If you use a table or N×M grid of boxes, **every cell must contain a full text label** — no empty boxes, no lone bullet dots, no placeholder cells. Match grid size to the number of items (e.g. 2×3 = exactly six labeled cells).
- List **exact strings** that must appear on that slide (spell perfectly). Figma-export crispness; no soft AI painting.`;
}

function singleImageLightThemeRules(): string {
  return `IMAGE PROMPT RULES (LIGHT THEME):
- Start with: "Create a professional tech infographic for Instagram (square 1:1), light mode, premium export quality."
- **NO top category pill or tag** — do **not** include labels like "TECH NEWS", "BREAKING", "DEV TIPS", or "INSTAGRAM POST". Start the layout with the **main title** only (optionally a subtitle directly under it). No colored chip above the headline.
- **Background:** warm off-white / paper #FAFAF8 to #F2F1ED subtle gradient, or very soft cool gray #F7F8FA — clean and bright, no dark bands.
- **Surfaces:** white or very light gray cards with soft diffuse shadow (not harsh), 12–20px rounded corners, thin hairline borders #E5E4E0 optional. Use **distinct panel tints** (soft green, yellow, lilac, coral, sky blue, etc.) **across zones** so sections read like a **bento board**, not one flat white card.
- **Text containment (critical):** Every character must sit **inside** its card with **at least 36–48px inner padding** on all sides. **No overflow** into adjacent columns or off the canvas. Use **short bullets** (3–6 words each, max two lines per bullet); if using 3 columns, **reduce body font size** so lines wrap cleanly inside each card. In the imagePrompt, spell out explicit line breaks for long phrases (e.g. show bullets as 2 short lines). Never let text cross panel boundaries.
- **Typography:** charcoal headings #1C1C1E, body #3C3C43, muted labels #6B6B70 — **all text razor-sharp**, no glow. Bold sans for titles.
- **Accents (brand-like, not neon):** indigo, coral, teal — use as fills, left borders, small icons, or thin accent bars — **not** neon outer glow. **Never** put "#" + hex digits in any on-image string (models may render them as nonsense text).
- **Layout:** strong title + subtitle (**compact hero ≤~18% of frame height**), then **stacked full-width bands** and **multi-zone bento** — consume **full width and full height**. Optional **right rail** of 4–8 keyword chips. **Not** a single narrow column with empty sides.
- **Quality:** Figma-export crisp vectors, **no JPEG noise**, **perfect spelling** on every label (proofread "framework", "abstraction", etc.); list exact strings that must appear on-canvas.
- Include "${handle}" once in footer, small and muted indigo or gray. No extra headline or caption text cut off at the bottom edge.
- Forbid: dark mode, neon halos, muddy gradients, stock photo clutter, illegible microcopy, category pills at top, text touching or crossing card edges.`;
}

function singleImageSystemPrompt(): string {
  const sharedJson = `Output ONLY valid JSON with these fields:
{
  "imagePrompt": "detailed image generation prompt",
  "caption": "engaging Instagram caption with line breaks",
  "hashtags": "#relevant #hashtags as one string"
}`;

  const theme = effectiveFeedVisualTheme();
  const hideBadge = hideCarouselSlideBadge();
  const visualBlock = isBlueprintTheme(theme)
    ? blueprintGridVisualRules(1, hideBadge, { singleFeedImage: true })
    : isComparisonWhiteCardsTheme(theme)
      ? comparisonWhiteCardsVisualRules(1, hideBadge, { singleFeedImage: true })
      : isBentoEditorialTheme(theme)
        ? bentoEditorialMagazineRules(1, hideBadge, { singleFeedImage: true })
        : singleImageLightThemeRules();

  return `You are an expert Instagram content creator for a tech education account (${handle}). You write image prompts for **light-mode** tech infographics: **full-page, save-worthy cheat sheets** — high-end Figma / editorial poster quality — **never** dark neon or navy canvas.

${sharedJson}

INSTAGRAM COPY (JSON fields only):
- "caption" and "hashtags" must be **plain text** for Instagram — no Markdown (no **bold**, no *italic*, no __).

${visualBlock}
${fullPageCheatSheetRules("single")}
- **Grid / matrix:** Any table or N×M cell grid must have **text in every cell** — no empty cells. Size the grid to the item count.
- **imagePrompt must demand full-frame packing** in prose (e.g. "six stacked bands", "right rail keyword chips", "no blank quadrants") so the pixel model cannot default to sparse layout.
- **imagePrompt length:** Be **explicit**: name every section title, row header, and key bullet. **Critical:** any text that will be painted on the image must use **short lines** (≤7 words per line) — image models garble long sentences. End the imagePrompt with a **VERBATIM_COPY_LIST_FOR_RENDERER** section: numbered list in quotes of every exact on-canvas string (headlines + bullets), like the copy-review step — include it in your JSON output so Gemini can copy spellings.`;
}

export async function generateImagePrompt(
  topic: string,
  context: string
): Promise<InfographicImagePack> {
  const singleBriefMode = context.includes("MANDATORY SINGLE INFOGRAPHIC BRIEF");
  const briefInstructions = singleBriefMode
    ? `

BRIEF MODE (one square image):
- Context includes MANDATORY SINGLE INFOGRAPHIC BRIEF. The imagePrompt must implement every eyebrow, headline, panel title, and bullet from the brief as exact on-canvas copy (verbatim spelling). **Break every bullet into short lines** (≤7 words) in the instructions — never ask the image model to paint a long paragraph.
- Give **each panel a visually distinct title** (no two panels whose titles could be read as one sentence when placed near each other).
- End imagePrompt with **VERBATIM_COPY_LIST_FOR_RENDERER:** then a numbered quoted list of every string that must appear on the graphic.
- Set JSON "caption" from the brief block SUGGESTED_CAPTION (trim, keep line breaks). Set "hashtags" from SUGGESTED_HASHTAGS as one string. Plain text only — no Markdown in caption or hashtags.`
    : "";

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 3600,
    system: singleImageSystemPrompt(),
    messages: [
      {
        role: "user",
        content: `Create an Instagram infographic about this trending tech topic (light editorial theme only):

Topic: ${topic}
Context: ${context}
${briefInstructions}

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
 * Each `imagePrompt` must work alone as one frame (1:1 or 9:16 per `GEMINI_CAROUSEL_ASPECT`); same visual language across slides.
 */
export async function generateCarouselImagePack(
  topic: string,
  context: string,
  slideCount: number
): Promise<CarouselImagePack> {
  const count = Math.min(8, Math.max(2, slideCount));

  const zoomIn4 =
    "**OVERVIEW → DETAIL CAROUSEL (mandatory arc):** Slide 1 = **FULL MAP** — one dense bird's-eye system or user-journey diagram that **fills the entire square** (edge-to-edge: boxes, arrows, micro-labels; poster density, minimal empty margin). Slides 2–3 = **DETAIL PANELS** — each deepens a **different region** of the same story (e.g. edge/client → API/gateway → data/storage); **same colors, icons, and line weights** as slide 1; use a **small magnifying-glass or inset** as a visual cue if helpful — **do not** put the literal word \"ZOOM\" in the main headline unless the brief says so. Slide 4 = **TAKEAWAY** — full-bleed recap, key lesson, or save/share CTA — still visually rich, not a sparse slide.";

  const zoomIn5 =
    "**OVERVIEW → DETAIL CAROUSEL (mandatory arc):** Slide 1 = **FULL MAP** — dense bird's-eye diagram **filling the entire square**. Slides 2–4 = **three detail slides** — each expands **one major region** from slide 1 in order; identical visual system as slide 1; **headline = clear section title only** (e.g. \"How it works\") — no \"ZOOM:\" prefix. Slide 5 = **TAKEAWAY / CTA** — full-bleed summary — **high detail**, multiple bullets and panels, **not empty**.";

  const narrativeHint =
    count === 4
      ? zoomIn4
      : count === 5
        ? zoomIn5
        : count === 2
          ? "Slide 1 = THE PROBLEM (pain, stakes, what breaks). Slide 2 = THE FIX or diagrammatic resolution (flowchart / before-after / architecture that solves it)."
          : count === 3
            ? "Slide 1 = THE PROBLEM. Slide 2 = WHAT HAPPENED / WHY IT BREAKS (pure diagram: sequence, flowchart, layers — minimal new text, focus on arrows and boxes). Slide 3 = SOLUTION or KEY TAKEAWAY (how to fix it, best practice, or summary panel)."
            : `Exactly ${count} slides: open with problem, middle slide(s) are mechanism/diagram/deep-dive, final slide is solution or strong CTA takeaway.`;

  const baseSystem = carouselImageSystemPrompt(count);
  const hasMandatoryBrief = context.includes("MANDATORY CAROUSEL BRIEF");
  const d = FEED_IMAGE_DENSITY;
  const densityRule = hasMandatoryBrief
    ? `- **Mandatory-brief slides:** Follow the brief’s **one section = one slide**. **One primary headline** per slide (no duplicate stacked title systems / ghosted watermarks). Fill the frame: **≥${Math.round(d.mandatoryBriefMin * 100)}–${Math.round(d.mandatoryBriefMax * 100)}%** structured content — **stacked horizontal bands**, **2-column bento**, **chip rows**, **keyword side rail**, **mini diagram + labels** — **forbid** large bare cream bands (top or bottom). Short lines only (≤8 words). Still readable type.\n`
    : `- **Readable density:** **~${Math.round(d.carouselLooseMin * 100)}–${Math.round(d.carouselLooseMax * 100)}%** of the canvas structured content (panels, bands, diagrams, chips). **No** empty halves, **no** one tiny icon on blank paper — **do not** stack conflicting headline systems on one slide.\n`;

  const slideRoleRule = hasMandatoryBrief
    ? `- **Brief-locked:** Context contains MANDATORY CAROUSEL BRIEF with sections **SLIDE 1/${count}** … **SLIDE ${count}/${count}** (or equivalent N). Carousel slide index i (1-based) MUST implement ONLY the matching **SLIDE i/** section. Do not substitute a different story or topic. Every headline, step label, and key bullet from that section must appear on the matching image. slideLabel should match the brief (short).
- **Grids / multi-card slides (mandatory when brief uses 2×2, 2×3, or paired columns):** In imagePrompt, list **each** cell with **position** (top-left, row 2 col 3, …) and **exact header bar text** for **every** card that must have a header — **all** sibling cards use the **same** structure (if one has a colored title band, **all** have one; **no** card with only floating bullets). **No duplicate** card pair (same header + same body) unless the brief says so. **No** layout wider than the frame (no clipped third column). End with **VERBATIM_COPY_LIST_FOR_RENDERER** covering **every** on-canvas string including **each** header.\n`
    : count === 4 || count === 5
      ? "- **Slide roles (zoom arc):** Slide 1 = dense overview map only; middle slides = magnified regions of that same map; final slide = takeaway or save-this CTA — still full-bleed.\n"
      : "- Slide 1 hooks with the problem headline. Middle slides are diagram-heavy. Last slide lands the lesson or fix.\n";

  const narrativeFinal = hasMandatoryBrief
    ? "**BRIEF MODE:** Follow the brief section-by-section. Preserve every headline, bullet, UI mockup, and footer line from the brief. Use correct English spelling everywhere. Do not add visible \"ZOOM:\" unless the brief text itself includes that exact word."
    : narrativeHint;

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    system: `${baseSystem}
${densityRule}${slideRoleRule}- ${narrativeFinal}`,
    messages: [
      {
        role: "user",
        content: `Plan a ${count}-slide tech carousel for Instagram.

Topic: ${topic}
Context: ${context}

${hasMandatoryBrief ? `The Context includes MANDATORY CAROUSEL BRIEF. Set JSON "caption" from SUGGESTED_CAPTION (trim, keep line breaks). Set "hashtags" from SUGGESTED_HASHTAGS as one string.\n\n` : ""}Output ONLY the JSON.`,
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
