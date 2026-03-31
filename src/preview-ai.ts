import "./load-env";
import { previewAIImage } from "./generate/ai-image-renderer";

async function preview(): Promise<void> {
  const prompt = `Create a professional tech infographic for Instagram (1080x1080 square), light mode.

Background: warm off-white #FAFAF8 to #F2F1ED subtle gradient.

Title in bold charcoal #1C1C1E: "HOW NETFLIX STREAMS TO 200M USERS"
Subtitle in muted gray: "The architecture behind buffer-free video"

System diagram with white rounded cards (soft shadow, 16px radius), thin borders #E5E4E0:
- "User Device" at top — indigo accent
- Arrow down "HTTPS request" — teal line, no neon glow
- "CDN Edge Server" in middle (slightly larger) — teal accent
- "Origin Server" — indigo
- "Content Database" — coral accent
- "Encoding Pipeline" and "Redis Cache" — connected with clean vector arrows

Bottom: 3 stat mini-cards with indigo/coral/teal numbers:
"15,000+ CDN servers" | "200M+ subscribers" | "<100ms latency"

Footer: "@tech_decoded_daily" small, muted indigo, bottom center.
Style: Figma-clean vector, no watermarks, no dark mode, no neon halos.`;

  await previewAIImage(prompt);
  // eslint-disable-next-line no-console
  console.log("Done! Check ./preview/ folder");
}

preview().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
