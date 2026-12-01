// Vercel serverless function: forwards BLOCKED payments to the Make webhook.
// Set these in Vercel > Project > Settings > Environment Variables:
//   MAKE_WEBHOOK_URL  (required)  your Make custom webhook address
//   NOTIFY_SECRET     (optional)  a random string; sent to Make as "token" so a Make filter can reject other callers

let hits = [];

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const hook = process.env.MAKE_WEBHOOK_URL;
  if (!hook) return res.status(500).json({ error: "Webhook is not configured" });

  const b = req.body && typeof req.body === "object" ? req.body : {};
  if (b.decision !== "block") {
    return res.status(400).json({ error: "Only blocked payments are forwarded" });
  }

  // Best-effort rate limit (per server instance): 20 requests per minute.
  const now = Date.now();
  hits = hits.filter((t) => now - t < 60000);
  if (hits.length >= 20) return res.status(429).json({ error: "Too many requests" });
  hits.push(now);

  const reasons = Array.isArray(b.reasons) ? b.reasons.slice(0, 5).map((x) => String(x).slice(0, 120)) : [];
  const payload = {
    case_id: String(b.case_id || "").slice(0, 32),
    time: String(b.time || new Date().toISOString()).slice(0, 40),
    channel: String(b.channel || "").slice(0, 40),
    amount_ngn: Number(b.amount_ngn) || 0,
    score: Number(b.score) || 0,
    decision: "block",
    action: String(b.action || "").slice(0, 30),
    reasons,
    reasons_text: reasons.join("; "),
    link: String(b.link || "").slice(0, 200),
    token: process.env.NOTIFY_SECRET || "",
  };

  try {
    const r = await fetch(hook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.status(r.ok ? 200 : 502).json({ ok: r.ok });
  } catch (e) {
    return res.status(502).json({ ok: false });
  }
};
