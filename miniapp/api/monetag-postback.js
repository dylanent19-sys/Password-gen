const crypto = require("node:crypto");

const EXPECTED_ZONE_ID = "12536443";

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

module.exports = function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).send("Method not allowed");
  }

  const configuredSecret = process.env.MONETAG_POSTBACK_SECRET;
  if (!configuredSecret) {
    console.error("Monetag postback is not configured: missing MONETAG_POSTBACK_SECRET");
    return res.status(503).send("Postback not configured");
  }

  const query = req.query || {};
  if (!safeEqual(query.secret, configuredSecret)) {
    console.warn("Rejected Monetag postback: invalid secret");
    return res.status(401).send("Unauthorized");
  }

  if (String(query.zone_id || "") !== EXPECTED_ZONE_ID) {
    console.warn("Rejected Monetag postback: unexpected zone", {
      zone_id: String(query.zone_id || "")
    });
    return res.status(400).send("Unexpected zone");
  }

  // Keep the log useful for delivery checks without recording the secret.
  console.log("Monetag postback received", {
    zone_id: EXPECTED_ZONE_ID,
    event_type: String(query.event_type || ""),
    reward_event_type: String(query.reward_event_type || ""),
    ymid: String(query.ymid || ""),
    estimated_price: String(query.estimated_price || ""),
    telegram_user_id: String(query.telegram_user_id || "")
  });

  return res.status(204).end();
};
