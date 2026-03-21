/** What this posting slot publishes (set per slot in `postingSlots`). */
export type FeedFormat = "single" | "carousel" | "reel";

/** Gemini single-image look (`carousel` / `reel` stay dark neon unless you extend prompts). */
export type FeedTheme = "dark" | "light";

/** Planner / JSON contract — derived from `FeedFormat`. */
export type ContentType = "infographic" | "reel_script";

export interface PostingSlot {
  index: number;
  time: string;
  format: FeedFormat;
  /**
   * When `format === "carousel"`, number of swipe images (default: `carouselDefaults.slides`).
   * Ignored for `single` and `reel`.
   */
  carouselSlides?: number;
  /**
   * For `format === "single"` + Gemini: `light` = warm off-white editorial cards; `dark` = neon-on-navy.
   * Defaults to `feedDefaults.theme` when omitted.
   */
  theme?: FeedTheme;
}

/** Map slot format → topic-planner slot type */
export function plannerContentType(format: FeedFormat): ContentType {
  return format === "reel" ? "reel_script" : "infographic";
}

/** Neutrals + tints for single-image infographics */
export const INFOGRAPHIC_UI = {
  background: "#FFFFFF",
  backgroundAlt: "#F8F9FA",
  text: "#2D3436",
  muted: "#636E72",
  boxTints: ["#EEF0FF", "#FFF0F0", "#F0FFF4", "#FFF8E1"] as const,
} as const;

export const AGENT_CONFIG = {
  accountName: "Tech Decoded Daily",
  handle: process.env.ACCOUNT_HANDLE ?? "@tech_decoded_daily",
  niche: process.env.ACCOUNT_NICHE ?? "tech tips, AI tools, dev life",
  targetAudience:
    "developers, tech enthusiasts, CS students in India",

  postingTimes: ["09:00", "13:00", "19:00"] as const,
  timezone: process.env.POSTING_TIMEZONE ?? "Asia/Kolkata",

  /**
   * Per-slot schedule: pick `single` (one image), `carousel` (swipe post), or `reel` (video).
   * Cron times must match .github/workflows if you use Actions.
   */
  postingSlots: [
    { index: 0, time: "09:00", format: "single" as const, theme: "light" as const },
    { index: 1, time: "13:00", format: "carousel" as const, carouselSlides: 3 },
    { index: 2, time: "19:00", format: "reel" as const },
  ] satisfies PostingSlot[],

  /** Default Gemini palette for feed singles when a slot omits `theme`. */
  feedDefaults: {
    theme: "dark" as FeedTheme,
  },

  /** Default swipe length when a slot is `carousel` and `carouselSlides` is omitted. */
  carouselDefaults: {
    slides: 3,
  },

  /** Rough mix (feed = single + carousel); adjust to match postingSlots. */
  dailyContentPlan: {
    infographics: 2,
    reelScripts: 1,
  },

  categories: [
    {
      name: "coding_tips",
      weight: 25,
      template: "5 [topic] tips every developer needs",
    },
    {
      name: "tool_review",
      weight: 20,
      template: "This AI tool does [X] in 10 seconds",
    },
    {
      name: "tech_news",
      weight: 15,
      template: "[News] explained in 30 seconds",
    },
    {
      name: "ai_architecture",
      weight: 15,
      template: "How [product]'s AI stack works: [layer] decoded",
    },
    {
      name: "comparison",
      weight: 15,
      template: "Stop using [X], use [Y] instead",
    },
    {
      name: "career",
      weight: 10,
      template: "[Career tip] that nobody tells you",
    },
    {
      name: "meme_educational",
      weight: 10,
      template: "Junior vs Senior: [topic]",
    },
  ],

  infographic: {
    imageWidth: 1080,
    imageHeight: 1080,
    fonts: {
      heading: "Inter",
      body: "Inter",
      code: "JetBrains Mono",
    },
    typography: {
      title: { family: "Inter", weight: 800, size: 36 },
      body: { family: "Inter", weight: 500, size: 19 },
      small: { family: "Inter", weight: 500, size: 14 },
    },
  },

  hashtags: {
    core: [
      "#programming",
      "#coding",
      "#developer",
      "#tech",
      "#softwareengineering",
    ],
    niche: ["#webdev", "#javascript", "#python", "#ai", "#machinelearning"],
    growth: [
      "#learntocode",
      "#codingtips",
      "#devlife",
      "#techcommunity",
      "#100daysofcode",
    ],
    maxPerPost: 25,
  },

  sources: {
    reddit: ["programming", "webdev", "technology", "MachineLearning", "artificial"],
    hackerNewsMinScore: 100,
    productHuntCategories: ["artificial-intelligence", "developer-tools"],
  },
};

/**
 * How many Gemini frames for this run (1 = single image, 2–8 = carousel).
 * Env `GEMINI_CAROUSEL_SLIDES` overrides when set (1–8).
 */
export function resolveCarouselSlides(slot: PostingSlot): number {
  if (slot.format !== "carousel") return 1;
  const envRaw = process.env.GEMINI_CAROUSEL_SLIDES?.trim();
  if (envRaw) {
    const n = parseInt(envRaw, 10);
    if (Number.isFinite(n) && n >= 1 && n <= 8) return n;
  }
  return slot.carouselSlides ?? AGENT_CONFIG.carouselDefaults.slides;
}

/** Theme for Gemini single-image posts only (see `PostingSlot.theme`). */
export function resolveFeedTheme(slot: PostingSlot): FeedTheme {
  return slot.theme ?? AGENT_CONFIG.feedDefaults.theme;
}
