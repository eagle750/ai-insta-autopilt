/** Shared avatar + setting for multi-segment Veo reels. */

export const AVATAR_BIBLE = `HOST (same character every segment): Stylized 3D-animated young teen boy, about 14 — navy hoodie, khaki pants, curly dark hair, warm brown skin, expressive eyes. Friendly tech-explainer. Keep face shape, hair, and outfit identical across segments.`;

export const SETTING_BIBLE = `SETTING (same room every segment): Sunlit bedroom-lab — desk, glowing laptop, cables, mini rack with LEDs, bookshelves, plant, large window with soft city skyline, posters, lamp, rug; golden-hour light, depth, filmic — never a flat void.`;

/** Short clips — avoid readable paragraphs on screen (models garble text). */
export const VISUAL_RULES = `Vertical 9:16, Pixar-quality 3D CG (not anime). One continuous shot. Prefer shapes/icons over sentences on screen; no subtitles or watermarks.`;

/** Long / educational clips — force real diagrams, not talking heads. */
export const VISUAL_RULES_LONGFORM = `Vertical 9:16, Pixar-quality 3D CG (not anime). One continuous shot — no hard cuts inside the clip.

MANDATORY: The **laptop screen and/or a floating holographic panel** must show **clear abstract motion graphics** that teach the idea: nodes, arrows, grids of glowing dots (embedding space), document icons, search beams, similarity arcs, funnels. **Never** a blank glowing rectangle. **Never** describe only the host waving — at least half the shot’s storytelling is **the graphic animating**.

NO READABLE TEXT: no sentences or tiny labels (they render as garbage). Use **color, shape, motion, and icon silhouettes** only.

HOST: Points at, traces, or tracks **specific elements** on that graphic while it moves.`;

export const DEFAULT_NEGATIVE_PROMPT = `empty void, flat backdrop, stick figure, robot, extra limbs, deformed face, blurry, duplicate characters, subtitles, watermark`;

export const DEFAULT_NEGATIVE_PROMPT_LONGFORM = `blank laptop screen, empty monitor, glowing rectangle with no diagram, talking head only, character gesturing at nothing, static UI, empty void, stick figure, robot, extra limbs, deformed face, muddy blur, paragraphs of readable text, subtitles, watermark`;

/**
 * Single curated segment: RAG / embeddings / vector similarity (one continuous 6s beat).
 * Override entirely with env ONE_SEGMENT_PROMPT if needed.
 */
export function defaultOneSegmentRagPrompt(): string {
  return `Vertical 9:16, one continuous Pixar-style 3D shot, no cuts.

CHARACTER: The same young teen tech host (navy hoodie, khaki pants, curly dark hair, warm brown skin) sits at his desk in a detailed sunlit bedroom-lab: cables, mini server rack with LEDs, bookshelves, plant, window with soft city skyline, golden-hour light and depth.

FOCUS: **Most of the frame shows his laptop screen AND a semi-transparent holographic layer floating just above the keyboard** — both must be filled with motion graphics, not empty glow.

ON-SCREEN STORY (abstract shapes only — **no readable words**):
1) Left side: a **vertical stack of simple document icons** (rectangles with folded corner silhouette).
2) Each icon **dissolves into a stream of golden particles** that arc toward the center.
3) Center: particles settle into a **3D point cloud** — dozens of soft glowing dots in teal and amber floating in a subtle grid, representing **embedding space**.
4) One **larger pulsing dot** (cool blue) enters from the bottom — the **query**.
5) **Three nearby dots light up** with connecting arcs to the query dot, suggesting **nearest-neighbor / semantic similarity** — not keyword match.
6) Subtle **motion blur** on the arcs; dots gently drift; the graphic feels alive the whole clip.

HOST ACTION: He **tracks the particle flight with his finger**, then **points at the pulsing query dot**, then **circles the three lit neighbors** on the hologram with an open palm — eyes on the graphic, not random waving.

CAMERA: Slow push-in so the laptop + hologram grow slightly larger mid-clip; shallow depth of field keeps the diagram crisp.

FORBID: subtitles, captions, watermarks, paragraphs of text, blank screen, generic hand-waving with no diagram.`;
}
