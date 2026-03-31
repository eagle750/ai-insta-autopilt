/**
 * Human gate before any Instagram publish.
 *
 * Env:
 * - **Default: gate is ON** (nothing posts live from `npm start` until you review `output/pending-publish/`).
 * - Opt out of the gate (post immediately from `npm start`): `REQUIRE_PUBLISH_APPROVAL=0` | `false` | `no` | `off`.
 * - Explicitly force gate on: `REQUIRE_PUBLISH_APPROVAL=1` | `true` | `yes` (redundant with default).
 * - Writes `preview.html` + assets under `output/pending-publish/<id>/` and opens it in your default browser (macOS/Linux/Windows) so you see the real image/video.
 * - `SKIP_APPROVAL_PREVIEW_OPEN=1` — do not auto-open the browser (e.g. headless CI).
 * - Interactive TTY: type `PUBLISH` to upload and post, Enter to cancel.
 * - Non-TTY: deferred — run `npm run publish:pending` after reviewing files (open `preview.html` manually if needed).
 */
import { spawn } from "child_process";
import fs from "fs/promises";
import path from "path";
import * as readline from "readline/promises";
import { stdin as input, stdout as output } from "node:process";
import type { SlotPlan } from "../create/content-planner";
import { logger } from "../utils/logger";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildPreviewHtml(params: {
  assetFiles: string[];
  caption: string;
  firstComment: string;
}): string {
  const media = params.assetFiles
    .map((f) => {
      const safe = escapeHtml(f);
      const lower = f.toLowerCase();
      if (lower.endsWith(".mp4") || lower.endsWith(".webm")) {
        return `<section class="asset"><h2>${safe}</h2><video src="${safe}" controls playsinline></video></section>`;
      }
      return `<section class="asset"><h2>${safe}</h2><img src="${safe}" alt="preview" /></section>`;
    })
    .join("\n");

  const first =
    params.firstComment.trim().length > 0
      ? `<h2>First comment</h2><pre>${escapeHtml(params.firstComment)}</pre>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Pre-publish preview</title>
  <style>
    :root { color-scheme: light dark; }
    body { font-family: system-ui, sans-serif; max-width: 720px; margin: 0 auto; padding: 1.25rem; line-height: 1.45; }
    h1 { font-size: 1.15rem; margin-top: 0; }
    h2 { font-size: 0.8rem; font-weight: 600; color: #666; margin: 1rem 0 0.35rem; text-transform: uppercase; letter-spacing: 0.04em; }
    img, video { width: 100%; height: auto; display: block; border-radius: 10px; box-shadow: 0 2px 16px rgba(0,0,0,0.12); }
    pre { white-space: pre-wrap; word-break: break-word; background: rgba(127,127,127,0.12); padding: 0.75rem 1rem; border-radius: 8px; font-size: 0.9rem; }
    .hint { font-size: 0.85rem; opacity: 0.85; margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid rgba(127,127,127,0.25); }
  </style>
</head>
<body>
  <h1>Review this post before it goes live</h1>
  ${media}
  <h2>Caption</h2>
  <pre>${escapeHtml(params.caption)}</pre>
  ${first}
  <p class="hint">Files also on disk in this folder. In the terminal: type <strong>PUBLISH</strong> (all caps) to post, or press Enter to cancel.</p>
</body>
</html>
`;
}

function openPathInBrowser(filePath: string): void {
  const abs = path.resolve(filePath);
  const platform = process.platform;
  let cmd: string;
  let args: string[];
  if (platform === "darwin") {
    cmd = "open";
    args = [abs];
  } else if (platform === "win32") {
    cmd = "cmd";
    args = ["/c", "start", "", abs];
  } else {
    cmd = "xdg-open";
    args = [abs];
  }
  try {
    const child = spawn(cmd, args, {
      detached: true,
      stdio: "ignore",
    });
    child.unref();
  } catch (e) {
    logger.warn("[approval] Could not open preview in browser", {
      message: String((e as Error)?.message ?? e),
    });
  }
}

export type PublishGateResult = "proceed" | "deferred" | "abort";

export type PendingContentKind = "single_image" | "carousel" | "reel" | "story_only";

export interface PendingManifestV1 {
  version: 1;
  contentKind: PendingContentKind;
  createdAt: string;
  slotIndex: number;
  planned: SlotPlan;
  caption: string;
  firstComment: string;
  /** Filenames relative to manifest directory */
  assetFiles: string[];
  /** Whether index wanted story after feed (deferred executor skips story still — see logs). */
  wantedStorySidecar: boolean;
}

export function publishApprovalRequired(): boolean {
  const v = process.env.REQUIRE_PUBLISH_APPROVAL?.trim().toLowerCase();
  if (v === "0" || v === "false" || v === "no" || v === "off") {
    return false;
  }
  if (v === "1" || v === "true" || v === "yes" || v === "on") {
    return true;
  }
  /** Unset or unknown → require preview + confirm (safe default). */
  return true;
}

export async function runPublishApprovalGate(params: {
  contentKind: PendingContentKind;
  slotIndex: number;
  planned: SlotPlan;
  caption: string;
  firstComment?: string;
  assets: { filename: string; buffer: Buffer }[];
  wantedStorySidecar: boolean;
}): Promise<PublishGateResult> {
  if (!publishApprovalRequired()) {
    return "proceed";
  }

  const root = path.join(process.cwd(), "output", "pending-publish");
  await fs.mkdir(root, { recursive: true });
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const dir = path.join(root, id);
  await fs.mkdir(dir, { recursive: true });

  const assetFiles: string[] = [];
  for (const a of params.assets) {
    const safe = path.basename(a.filename);
    await fs.writeFile(path.join(dir, safe), a.buffer);
    assetFiles.push(safe);
  }

  const manifest: PendingManifestV1 = {
    version: 1,
    contentKind: params.contentKind,
    createdAt: new Date().toISOString(),
    slotIndex: params.slotIndex,
    planned: params.planned,
    caption: params.caption,
    firstComment: params.firstComment?.trim() ?? "",
    assetFiles,
    wantedStorySidecar: params.wantedStorySidecar,
  };
  await fs.writeFile(path.join(dir, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
  await fs.writeFile(path.join(dir, "caption.txt"), params.caption, "utf8");

  const firstComment = params.firstComment?.trim() ?? "";
  const previewHtml = buildPreviewHtml({
    assetFiles,
    caption: params.caption,
    firstComment,
  });
  const previewHtmlPath = path.join(dir, "preview.html");
  await fs.writeFile(previewHtmlPath, previewHtml, "utf8");

  const latestPointer = path.join(root, "LATEST");
  await fs.writeFile(latestPointer, dir, "utf8");

  const absDir = path.resolve(dir);
  const absPreviewHtml = path.resolve(previewHtmlPath);
  logger.info("[approval] Preview saved for review", {
    directory: absDir,
    previewHtml: absPreviewHtml,
    assets: assetFiles,
    captionChars: params.caption.length,
  });

  const skipOpen = process.env.SKIP_APPROVAL_PREVIEW_OPEN?.trim() === "1";
  if (!skipOpen) {
    openPathInBrowser(absPreviewHtml);
    logger.info("[approval] Opened preview in your default browser", { file: absPreviewHtml });
  }

  // eslint-disable-next-line no-console
  console.log(
    `\n[approval] Visual preview: ${absPreviewHtml}\n` +
      (skipOpen ? "[approval] Browser auto-open skipped (SKIP_APPROVAL_PREVIEW_OPEN=1)\n" : "")
  );

  if (process.stdin.isTTY && process.stdout.isTTY) {
    const rl = readline.createInterface({ input, output });
    try {
      const ans = (await rl.question("After reviewing the image in your browser — type PUBLISH to post, or Enter to cancel: ")).trim();
      if (ans === "PUBLISH") {
        logger.info("[approval] Confirmed — proceeding to R2 + Instagram");
        return "proceed";
      }
      logger.info("[approval] Cancelled — nothing posted (preview kept on disk)");
      return "abort";
    } finally {
      rl.close();
    }
  }

  logger.warn(
    "[approval] Non-interactive session — publish deferred. Open preview.html in the bundle folder, then run: npm run publish:pending",
    { hint: "Story sidecar (POST_INSTAGRAM_STORY) is not run by publish:pending; use interactive approval or post story manually." }
  );
  return "deferred";
}
