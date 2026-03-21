/**
 * Optional background music for Reels (ffmpeg). Use royalty-free / licensed tracks only.
 */
import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import path from "path";
import { spawn } from "child_process";

const execFileAsync = promisify(execFile);

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", args, {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let err = "";
    child.stderr?.on("data", (c: Buffer) => {
      err += c.toString();
    });
    child.on("error", (e) => reject(e));
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(err.trim() || `ffmpeg exited with code ${code}`));
    });
  });
}

/** Absolute path to music file, or undefined if not configured / missing. */
export async function resolveReelBackgroundMusicPath(): Promise<string | undefined> {
  const raw = process.env.REEL_BACKGROUND_MUSIC?.trim();
  if (!raw) return undefined;
  const abs = path.isAbsolute(raw) ? raw : path.resolve(process.cwd(), raw);
  try {
    await fs.access(abs);
    return abs;
  } catch {
    return undefined;
  }
}

/**
 * Linear mix level 0–1 (default 0.18). Env `REEL_MUSIC_VOLUME` e.g. `0.15` or `15` (percent).
 */
export function resolveReelMusicVolume(): number {
  const raw = process.env.REEL_MUSIC_VOLUME?.trim();
  if (!raw) return 0.18;
  let n = parseFloat(raw.replace(/%$/, ""));
  if (!Number.isFinite(n)) return 0.18;
  if (n > 1 && n <= 100) n = n / 100;
  return Math.min(0.45, Math.max(0.05, n));
}

async function probeDurationSec(videoPath: string): Promise<number> {
  try {
    const { stdout } = await execFileAsync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      videoPath,
    ]);
    const d = parseFloat(String(stdout).trim());
    return Number.isFinite(d) && d > 0 ? d : 0;
  } catch {
    return 0;
  }
}

/**
 * Muxes a looping music bed under the video (video keeps its codec copy).
 * Trims to video length; light fade-in and fade-out on the music bed.
 */
export async function mixBackgroundMusicIntoVideo(
  silentVideoPath: string,
  musicPath: string,
  outputPath: string,
  volume = resolveReelMusicVolume()
): Promise<void> {
  const dur = await probeDurationSec(silentVideoPath);
  const fadeOutDur = Math.min(1.25, Math.max(0.4, dur * 0.12));
  const fadeOutStart = dur > fadeOutDur + 0.3 ? dur - fadeOutDur : 0;

  const audioFilter =
    dur > 0 && fadeOutStart > 0
      ? `[1:a]volume=${volume},afade=t=in:st=0:d=0.7,afade=t=out:st=${fadeOutStart.toFixed(2)}:d=${fadeOutDur.toFixed(2)}[aout]`
      : `[1:a]volume=${volume},afade=t=in:st=0:d=0.7[aout]`;

  await runFfmpeg([
    "-y",
    "-i",
    silentVideoPath,
    "-stream_loop",
    "-1",
    "-i",
    musicPath,
    "-filter_complex",
    audioFilter,
    "-map",
    "0:v:0",
    "-map",
    "[aout]",
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-shortest",
    outputPath,
  ]);
}
