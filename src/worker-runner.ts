import http from "node:http";
import { spawn } from "node:child_process";

type Inputs = {
  posting_slot?: string;
  story_only?: string;
  carousel_slides?: string;
  force_topic?: string;
  carousel_brief_file?: string;
  reel_brief_file?: string;
  reel_renderer?: string;
};

function readJson(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (c) => {
      raw += String(c);
    });
    req.on("end", () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw) as Record<string, unknown>);
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

function asInputs(raw: Record<string, unknown>): Inputs {
  const inputsRaw = (raw.inputs && typeof raw.inputs === "object" ? raw.inputs : raw) as Record<
    string,
    unknown
  >;
  return {
    posting_slot: String(inputsRaw.posting_slot ?? ""),
    story_only: String(inputsRaw.story_only ?? ""),
    carousel_slides: String(inputsRaw.carousel_slides ?? ""),
    force_topic: String(inputsRaw.force_topic ?? ""),
    carousel_brief_file: String(inputsRaw.carousel_brief_file ?? ""),
    reel_brief_file: String(inputsRaw.reel_brief_file ?? ""),
    reel_renderer: String(inputsRaw.reel_renderer ?? ""),
  };
}

function authOk(req: http.IncomingMessage): boolean {
  const expected = process.env.WORKER_RUNNER_TOKEN?.trim();
  if (!expected) return true;
  const hdr = req.headers.authorization || "";
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : "";
  return token === expected;
}

function pickEnv(inputs: Inputs): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  if (inputs.posting_slot) env.POSTING_SLOT = inputs.posting_slot;
  if (inputs.story_only) env.STORY_ONLY = inputs.story_only;
  if (inputs.carousel_slides) env.GEMINI_CAROUSEL_SLIDES = inputs.carousel_slides;
  if (inputs.force_topic) env.FORCE_TOPIC = inputs.force_topic;
  if (inputs.carousel_brief_file) env.CAROUSEL_BRIEF_FILE = inputs.carousel_brief_file;
  if (inputs.reel_brief_file) env.REEL_BRIEF_FILE = inputs.reel_brief_file;
  if (inputs.reel_renderer) env.REEL_RENDERER = inputs.reel_renderer;
  return env;
}

const port = Number(process.env.PORT || 8787);
const server = http.createServer(async (req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }
  if (req.method !== "POST" || req.url !== "/run") {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: false, error: "Not found" }));
    return;
  }
  if (!authOk(req)) {
    res.writeHead(401, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: false, error: "Unauthorized" }));
    return;
  }

  try {
    const body = await readJson(req);
    const inputs = asInputs(body);
    const child = spawn("npx", ["tsx", "src/index.ts"], {
      cwd: process.cwd(),
      env: pickEnv(inputs),
      detached: true,
      stdio: "ignore",
    });
    child.unref();
    res.writeHead(202, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, pid: child.pid, inputs }));
  } catch (e) {
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: false, error: String((e as Error)?.message ?? e) }));
  }
});

server.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`[worker-runner] listening on :${port}`);
});
