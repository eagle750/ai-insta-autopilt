import { dispatchWorkflow, normalizeDispatchPayload } from "./_lib/github-dispatch.js";

export default async function handler(req, res) {
  try {
    const token = req.query?.token || req.headers["x-cron-token"];
    if (!process.env.CRON_SECRET || token !== process.env.CRON_SECRET) {
      res.status(401).json({ ok: false, error: "Unauthorized" });
      return;
    }
    const inputs = normalizeDispatchPayload({
      postType: req.query?.postType,
      carouselSlides: req.query?.carouselSlides,
      forceTopic: req.query?.forceTopic,
      carouselBriefFile: req.query?.carouselBriefFile,
      reelBriefFile: req.query?.reelBriefFile,
      reelRenderer: req.query?.reelRenderer,
    });
    await dispatchWorkflow(inputs);
    res.status(200).json({ ok: true, message: "Scheduled dispatch completed", inputs });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err?.message || err) });
  }
}
