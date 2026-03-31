import { dispatchWorkflow, normalizeDispatchPayload } from "./_lib/github-dispatch.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const inputs = normalizeDispatchPayload(body);
    await dispatchWorkflow(inputs);
    res.status(200).json({ ok: true, message: "Workflow dispatched", inputs });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err?.message || err) });
  }
}
