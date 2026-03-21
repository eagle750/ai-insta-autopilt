import "./load-env";
import { previewAIImage } from "./generate/ai-image-renderer";

async function preview(): Promise<void> {
  const prompt = `Create a professional tech infographic for Instagram (1080x1080 square).

Dark theme background (#0a0e27 to #1a1a2e gradient).

Title at top in bold white: "HOW NETFLIX STREAMS TO 200M USERS"
Subtitle: "The architecture behind buffer-free video"

Show a system architecture diagram with these components as styled boxes with icons:
- "User Device" (blue box, phone/laptop icon) at top
- Arrow down labeled "HTTPS request"
- "CDN Edge Server" (green box, globe icon) in middle — this is the key component, make it larger
- Arrow from CDN to "Origin Server" (purple box, server icon)
- "Content Database" (amber/orange box, database icon) connected to origin
- "Encoding Pipeline" (red box, gear icon) feeding into CDN
- "Redis Cache" (pink box, lightning icon) connected to Origin Server

Use neon cyan (#00d4ff) for arrows and connection lines.
Each box should have the component name in bold and a short 3-5 word description below.
Add glowing effects on the arrows to show data flow.

Bottom section: 3 stats in rounded cards:
"15,000+ CDN servers" | "200M+ subscribers" | "<100ms latency"

Footer: "@tech_decoded_daily" in small text at bottom right.
Style: clean vector, modern tech aesthetic, no watermarks, dark mode.`;

  await previewAIImage(prompt);
  // eslint-disable-next-line no-console
  console.log("Done! Check ./preview/ folder");
}

preview().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
