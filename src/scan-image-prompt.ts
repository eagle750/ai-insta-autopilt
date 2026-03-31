#!/usr/bin/env npx tsx
/**
 * CLI: scan a text file (or stdin) for image-prompt QC issues — no API calls.
 * Usage: npx tsx src/scan-image-prompt.ts path/to/prompt.txt
 */
import fs from "fs/promises";
import path from "path";
import { analyzeImagePrompt } from "./create/image-prompt-qc";

async function main(): Promise<void> {
  const file = process.argv[2]?.trim();
  let raw = "";
  if (file) {
    raw = await fs.readFile(path.resolve(process.cwd(), file), "utf8");
  } else {
    raw = await new Promise<string>((resolve, reject) => {
      const chunks: Buffer[] = [];
      process.stdin.on("data", (c) => chunks.push(c));
      process.stdin.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      process.stdin.on("error", reject);
    });
  }
  const issues = analyzeImagePrompt(raw);
  // eslint-disable-next-line no-console
  console.log(JSON.stringify({ issueCount: issues.length, issues }, null, 2));
  process.exit(issues.some((i) => i.severity === "high") ? 2 : 0);
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
