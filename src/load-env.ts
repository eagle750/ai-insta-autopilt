import dotenv from "dotenv";
import path from "path";

/**
 * Env vars that may be set on the shell **before** Node starts (e.g. `POSTING_SLOT=2 npm start`)
 * and must not be overwritten by `.env.agent`.
 */
const PRESERVE_FROM_SHELL = [
  "POSTING_SLOT",
  "REEL_RENDERER",
  /** One-off feed briefs / renderer overrides (`CAROUSEL_BRIEF_FILE=... npm start`) */
  "CAROUSEL_BRIEF_FILE",
  "SINGLE_FEED_RENDERER",
  "VISUAL_THEME",
  "FORCE_TOPIC",
] as const;

export function loadEnv(): void {
  const preserved: Record<string, string | undefined> = {};
  for (const key of PRESERVE_FROM_SHELL) {
    preserved[key] = process.env[key];
  }
  dotenv.config({
    path: path.resolve(process.cwd(), ".env.agent"),
    override: true,
  });
  for (const key of PRESERVE_FROM_SHELL) {
    const v = preserved[key];
    if (v !== undefined && v !== "") {
      process.env[key] = v;
    }
  }
}

loadEnv();
