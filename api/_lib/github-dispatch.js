const DEFAULT_WORKFLOW = "instagram-agent.yml";
const DEFAULT_REF = "main";

function parseRepo(repoRaw) {
  const [owner, repo] = String(repoRaw || "").split("/");
  if (!owner || !repo) {
    throw new Error("GITHUB_REPO must be in owner/repo format");
  }
  return { owner, repo };
}

export async function dispatchWorkflow(inputs) {
  const token = process.env.GITHUB_WORKFLOW_TOKEN;
  const repoRaw = process.env.GITHUB_REPO;
  const workflow = process.env.GITHUB_WORKFLOW_FILE || DEFAULT_WORKFLOW;
  const ref = process.env.GITHUB_WORKFLOW_REF || DEFAULT_REF;
  if (!token) throw new Error("Missing GITHUB_WORKFLOW_TOKEN");
  const { owner, repo } = parseRepo(repoRaw);

  const url = `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${encodeURIComponent(workflow)}/dispatches`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "ai-insta-autopilot-ui",
    },
    body: JSON.stringify({
      ref,
      inputs,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub dispatch failed (${res.status}): ${text}`);
  }
  return { ok: true };
}

async function dispatchWorker(inputs) {
  const url = process.env.WORKER_WEBHOOK_URL;
  if (!url) throw new Error("Missing WORKER_WEBHOOK_URL");
  const token = process.env.WORKER_WEBHOOK_TOKEN || "";
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      "User-Agent": "ai-insta-autopilot-ui",
    },
    body: JSON.stringify({ inputs, source: "vercel-ui" }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Worker dispatch failed (${res.status}): ${text}`);
  }
  return { ok: true };
}

export function normalizeDispatchPayload(raw = {}) {
  const postType = String(raw.postType || "carousel");
  const slotMap = { single: "0", carousel: "1", reel: "2", story: "0" };
  const posting_slot = slotMap[postType] || "1";

  const slides = Number(raw.carouselSlides || 0);
  const carousel_slides = Number.isFinite(slides) && slides >= 1 && slides <= 8 ? String(slides) : "";

  return {
    posting_slot,
    story_only: postType === "story" ? "true" : "false",
    carousel_slides,
    force_topic: String(raw.forceTopic || ""),
    carousel_brief_file: String(raw.carouselBriefFile || ""),
    reel_brief_file: String(raw.reelBriefFile || ""),
    reel_renderer: String(raw.reelRenderer || ""),
  };
}

export async function dispatchRun(raw = {}) {
  const inputs = normalizeDispatchPayload(raw);
  if (process.env.WORKER_WEBHOOK_URL?.trim()) {
    await dispatchWorker(inputs);
    return { mode: "worker", inputs };
  }
  await dispatchWorkflow(inputs);
  return { mode: "github", inputs };
}
