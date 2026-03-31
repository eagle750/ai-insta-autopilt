/**
 * Local-only: short AI video (Veo) — **tech topic + fixed “avatar” host**.
 * Does NOT upload to R2 or Instagram.
 *
 * Usage:
 *   npm run sample:ai-video
 *   npm run video:avatar-tech
 *
 * Env (see also assets/avatar/README.md):
 *   GEMINI_API_KEY
 *   SAMPLE_VIDEO_TOPIC / VIDEO_TOPIC  — tech subject (default below)
 *   SAMPLE_VIDEO_PROMPT — if set, overrides the whole prompt (advanced)
 *   SAMPLE_VIDEO_DURATION — target length in seconds (default 5). Without AVATAR_IMAGE_PATH, passed to Veo as durationSeconds when supported.
 *   AVATAR_IMAGE_PATH — optional PNG/JPEG/WebP; Veo may generate 8s → we trim to SAMPLE_VIDEO_DURATION with ffmpeg.
 *   GEMINI_VIDEO_MODEL — default veo-3.1-generate-preview
 *   SAMPLE_VIDEO_NEGATIVE_PROMPT, SAMPLE_VIDEO_OUT, SAMPLE_VIDEO_PERSON_GEN
 */
import "./load-env";
import fs from "fs/promises";
import path from "path";
import { spawn } from "child_process";
import { GoogleGenAI } from "@google/genai";
import type { Image } from "@google/genai";
import { finalizeVideoWithSilentAac } from "./long-video/veo-segment";

const DEFAULT_MODEL = "veo-3.1-generate-preview";

/** Locked “channel avatar” — keep wording stable so generations feel like the same host. */
const AVATAR_BIBLE = `HOST (same character every video): Stylized 3D-animated young teen boy, about 14 — navy hoodie, khaki pants, curly dark hair, warm brown skin, expressive eyes and clear eyebrows. Friendly tech-explainer energy, not corporate. This is our fixed channel avatar; keep his face shape, hair, and outfit consistent with any prior reference image if provided.`;

const SETTING_BIBLE = `SETTING: A full, detailed room — sunlit bedroom-lab with depth: wooden desk, glowing laptop, cables, a small rack with blinking LEDs, bookshelves with tech books and a plant, big window with soft city skyline and clouds, posters (circuits / space), desk lamp, rug — golden-hour light, dust motes, filmic NOT flat backdrop.`;

const DEFAULT_TECH_TOPIC =
  "In one beat: what a load balancer does when traffic spikes — share the work across servers.";

const DEFAULT_NEGATIVE_PROMPT = `empty void, flat color backdrop, plain white room, stick figure, robot mascot, extra limbs, deformed face, blurry, low resolution, duplicate characters, on-screen text, subtitles, watermark, logo`;

const POLL_MS = 10_000;
const MAX_POLLS = 90;

function buildAvatarTechPrompt(topic: string, targetSeconds: number): string {
  return `Vertical 9:16 cinematic 3D animation, Pixar-quality CG (not anime, not 2D).

${AVATAR_BIBLE}

${SETTING_BIBLE}

TOPIC FOR THIS CLIP (tech, accurate, general audience):
${topic}

DURATION & PACING: About **${targetSeconds} seconds** total — one tight idea only. Hook immediately: the avatar faces camera, explains this single concept with **one clear gesture** (e.g. hands spreading apart for “split traffic” or pointing at the laptop). No scene changes, no montage, no second location.

CAMERA: Subtle slow push-in; shallow depth of field on background.

AUDIO: Optional soft room tone; no loud music.

FORBID: on-screen text, subtitles, captions, watermarks, UI overlays, title cards.`;
}

/** User’s target clip length (seconds). */
function parseTargetDuration(): number {
  const raw = process.env.SAMPLE_VIDEO_DURATION?.trim() || "5";
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 4 || n > 8) return 5;
  return Math.round(n);
}

/**
 * Veo only accepts certain clip lengths (varies by model); 5s often fails with 400.
 * We pick the smallest allowed length >= target, else 8, then ffmpeg-trim down.
 */
function pickVeoDurationSeconds(target: number): number {
  const allowed = [4, 6, 8];
  for (const a of allowed) {
    if (a >= target) return a;
  }
  return 8;
}

async function loadOptionalAvatarImage(): Promise<Image | undefined> {
  const rel = process.env.AVATAR_IMAGE_PATH?.trim();
  if (!rel) return undefined;
  const abs = path.resolve(process.cwd(), rel);
  const buf = await fs.readFile(abs);
  const ext = path.extname(abs).toLowerCase();
  const mime =
    ext === ".png"
      ? "image/png"
      : ext === ".webp"
        ? "image/webp"
        : ext === ".jpg" || ext === ".jpeg"
          ? "image/jpeg"
          : "image/png";
  return {
    imageBytes: buf.toString("base64"),
    mimeType: mime,
  };
}

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", args, { stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr?.on("data", (c: Buffer) => {
      err += c.toString();
    });
    child.on("error", (e) => reject(e));
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(err.trim() || `ffmpeg exited ${code}`));
    });
  });
}

async function trimWithVeoAudio(
  inputPath: string,
  outputPath: string,
  seconds: number
): Promise<void> {
  await runFfmpeg([
    "-y",
    "-i",
    inputPath,
    "-t",
    String(seconds),
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    outputPath,
  ]);
}

async function main(): Promise<void> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set (use .env.agent)");
  }

  const model = process.env.GEMINI_VIDEO_MODEL?.trim() || DEFAULT_MODEL;
  const targetSec = parseTargetDuration();
  const topic =
    process.env.SAMPLE_VIDEO_TOPIC?.trim() ||
    process.env.VIDEO_TOPIC?.trim() ||
    DEFAULT_TECH_TOPIC;

  const fullOverride = process.env.SAMPLE_VIDEO_PROMPT?.trim();
  const prompt = fullOverride || buildAvatarTechPrompt(topic, targetSec);

  const negativePrompt =
    process.env.SAMPLE_VIDEO_NEGATIVE_PROMPT?.trim() || DEFAULT_NEGATIVE_PROMPT;

  const outRel =
    process.env.SAMPLE_VIDEO_OUT?.trim() ||
    path.join("output", "sample-ai-video.mp4");
  const outPath = path.resolve(process.cwd(), outRel);

  await fs.mkdir(path.dirname(outPath), { recursive: true });

  const avatarImage = await loadOptionalAvatarImage();
  const veoDurationSeconds = avatarImage
    ? Math.max(pickVeoDurationSeconds(targetSec), 8)
    : pickVeoDurationSeconds(targetSec);
  const ai = new GoogleGenAI({ apiKey });

  // eslint-disable-next-line no-console
  console.log(`Model: ${model}`);
  // eslint-disable-next-line no-console
  console.log(`Topic: ${fullOverride ? "(SAMPLE_VIDEO_PROMPT override)" : topic}`);
  // eslint-disable-next-line no-console
  // eslint-disable-next-line no-console
  console.log(
    `Duration: Veo=${veoDurationSeconds}s → final=${targetSec}s (ffmpeg: silent AAC unless VEO_GENERATE_AUDIO=1)`
  );
  if (avatarImage) {
    // eslint-disable-next-line no-console
    console.log("Using AVATAR_IMAGE_PATH reference + text bible.");
  }
  // eslint-disable-next-line no-console
  console.log("Starting Veo generateVideos…");

  const wantVeoAudio = ["1", "true", "yes"].includes(
    process.env.VEO_GENERATE_AUDIO?.trim().toLowerCase() ?? ""
  );

  let operation = await ai.models.generateVideos({
    model,
    prompt,
    ...(avatarImage ? { image: avatarImage } : {}),
    config: {
      aspectRatio: "9:16",
      numberOfVideos: 1,
      durationSeconds: veoDurationSeconds,
      resolution: "720p",
      negativePrompt,
      ...(process.env.SAMPLE_VIDEO_PERSON_GEN?.trim()
        ? { personGeneration: process.env.SAMPLE_VIDEO_PERSON_GEN.trim() }
        : {}),
    },
  });

  let polls = 0;
  while (!operation.done) {
    if (polls++ >= MAX_POLLS) {
      throw new Error(
        `Timed out after ${MAX_POLLS} polls (~${(MAX_POLLS * POLL_MS) / 60_000} min).`
      );
    }
    // eslint-disable-next-line no-console
    console.log(`Waiting… (${polls}/${MAX_POLLS})`);
    await new Promise((r) => setTimeout(r, POLL_MS));
    operation = await ai.operations.getVideosOperation({ operation });
  }

  if (operation.error) {
    throw new Error(`Video generation failed: ${JSON.stringify(operation.error)}`);
  }

  const video = operation.response?.generatedVideos?.[0]?.video;
  if (!video) {
    const rai = operation.response?.raiMediaFilteredReasons;
    throw new Error(
      `No video in response.${rai?.length ? ` RAI: ${JSON.stringify(rai)}` : ""}`
    );
  }

  const tempDl = `${outPath}.veo-download.tmp.mp4`;
  await ai.files.download({ file: video, downloadPath: tempDl });

  try {
    if (wantVeoAudio) {
      // eslint-disable-next-line no-console
      console.log(`Encoding ${veoDurationSeconds}s → ${targetSec}s (keeping Veo audio)…`);
      await trimWithVeoAudio(tempDl, outPath, targetSec);
    } else {
      // eslint-disable-next-line no-console
      console.log(`Muxing silent AAC, length ${targetSec}s (set VEO_GENERATE_AUDIO=1 for Veo sound)…`);
      await finalizeVideoWithSilentAac(tempDl, outPath, targetSec);
    }
  } finally {
    await fs.unlink(tempDl).catch(() => {});
  }

  // eslint-disable-next-line no-console
  console.log("\nSaved (local only, not published):");
  // eslint-disable-next-line no-console
  console.log(outPath);
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
