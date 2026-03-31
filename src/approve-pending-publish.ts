#!/usr/bin/env npx tsx
/**
 * Finish a deferred publish after you review `preview.html` in the bundle.
 * Reads output/pending-publish/LATEST or a directory path (see argv below).
 *
 * Confirmation (must pass one):
 * - Interactive TTY: you are prompted — type `PUBLISH` to post, Enter to cancel.
 * - Non-interactive: `CONFIRM_PENDING_PUBLISH=1` or append `--yes` / `-y` to the command.
 */
import "./load-env";
import * as readline from "readline/promises";
import { stdin as input, stdout as output } from "node:process";
import {
  executePendingPublish,
  resolveLatestPendingDir,
} from "./publish/execute-pending-publish";
import { logger } from "./utils/logger";

function argvWithoutFlags(): string[] {
  return process.argv.slice(2).filter((a) => a !== "--yes" && a !== "-y");
}

function skipPendingPublishConfirm(): boolean {
  return (
    process.env.CONFIRM_PENDING_PUBLISH?.trim() === "1" ||
    process.env.CONFIRM_PENDING_PUBLISH?.trim().toLowerCase() === "true" ||
    process.argv.includes("--yes") ||
    process.argv.includes("-y")
  );
}

async function confirmPendingPublish(): Promise<boolean> {
  if (skipPendingPublishConfirm()) {
    return true;
  }
  if (process.stdin.isTTY && process.stdout.isTTY) {
    const rl = readline.createInterface({ input, output });
    try {
      const ans = (
        await rl.question(
          "Post this bundle to Instagram? Type PUBLISH to confirm, or press Enter to cancel: "
        )
      ).trim();
      return ans === "PUBLISH";
    } finally {
      rl.close();
    }
  }
  logger.error(
    "Refusing to publish without confirmation (non-interactive). After reviewing preview.html, run one of:\n" +
      "  CONFIRM_PENDING_PUBLISH=1 npm run publish:pending\n" +
      "  npm run publish:pending -- --yes\n" +
      "Or run `npm run publish:pending` in a real terminal and type PUBLISH when prompted."
  );
  process.exit(1);
}

async function main(): Promise<void> {
  const args = argvWithoutFlags();
  const arg = args[0]?.trim();
  const dir = arg ? arg : await resolveLatestPendingDir();
  logger.info("Pending publish target", { directory: dir });
  if (!(await confirmPendingPublish())) {
    logger.info("Publish cancelled — nothing posted to Instagram");
    return;
  }
  logger.info("Executing pending publish", { directory: dir });
  await executePendingPublish(dir);
  // eslint-disable-next-line no-console
  console.log("Published OK from pending bundle:", dir);
}

main().catch((err) => {
  logger.error("publish:pending failed", { message: String(err?.message ?? err) });
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
