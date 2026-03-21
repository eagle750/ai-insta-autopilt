import puppeteer from "puppeteer";
import fs from "fs/promises";
import path from "path";

export async function renderToImage(html: string, outputPath?: string): Promise<Buffer> {
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
    ],
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1080, deviceScaleFactor: 1 });

    const fullHTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500&display=swap');
* { margin: 0; padding: 0; box-sizing: border-box; }
body { width: 1080px; height: 1080px; overflow: hidden; font-family: 'Inter', -apple-system, sans-serif; }
</style>
</head>
<body>${html}</body>
</html>`;

    // "networkidle0" often never resolves with Google Fonts (long-lived connections).
    await page.setContent(fullHTML, { waitUntil: "load", timeout: 60_000 });
    await new Promise((r) => setTimeout(r, 1200));

    const screenshot = await page.screenshot({
      type: "png",
      clip: { x: 0, y: 0, width: 1080, height: 1080 },
    });

    const buffer = Buffer.from(screenshot);

    if (outputPath) {
      await fs.mkdir(path.dirname(outputPath), { recursive: true });
      await fs.writeFile(outputPath, buffer);
    }

    return buffer;
  } finally {
    await browser.close();
  }
}

const REEL_W = 1080;
const REEL_H = 1920;
const REEL_FONT_WAIT_MS = 1200;

/**
 * Renders vertical reel HTML fragments (from `reelFrames`) to PNGs — one browser session.
 */
export async function renderReelFramesToDir(
  fragments: string[],
  outputDir: string,
  namePrefix = "reel-frame"
): Promise<void> {
  if (fragments.length === 0) return;

  await fs.mkdir(outputDir, { recursive: true });

  const browser = await puppeteer.launch({
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
    ],
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({
      width: REEL_W,
      height: REEL_H,
      deviceScaleFactor: 1,
    });

    for (let i = 0; i < fragments.length; i++) {
      const fullHTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
* { margin: 0; padding: 0; box-sizing: border-box; }
body { width: ${REEL_W}px; height: ${REEL_H}px; overflow: hidden; font-family: 'Inter', system-ui, sans-serif; background: #FAFAF8; }
</style>
</head>
<body>${fragments[i]}</body>
</html>`;

      await page.setContent(fullHTML, { waitUntil: "load", timeout: 60_000 });
      await new Promise((r) => setTimeout(r, REEL_FONT_WAIT_MS));

      const outPath = path.join(outputDir, `${namePrefix}-${i}.png`);
      const screenshot = await page.screenshot({
        type: "png",
        clip: { x: 0, y: 0, width: REEL_W, height: REEL_H },
      });
      await fs.writeFile(outPath, Buffer.from(screenshot));
    }

    await page.close();
  } finally {
    await browser.close();
  }
}

export async function previewDiagram(html: string): Promise<string> {
  const outputPath = path.join(process.cwd(), "preview", `preview-${Date.now()}.png`);
  await renderToImage(html, outputPath);
  // eslint-disable-next-line no-console
  console.log(`Preview saved: ${outputPath}`);
  return outputPath;
}
