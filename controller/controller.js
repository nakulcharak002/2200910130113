const ShortUrl = require("../models/ShortUrl");
const Click = require("../models/Click");
const { randomCode } = require("../utils/shortcode");

const HOST = process.env.HOST || "http://localhost:5000";
const DEFAULT_MINUTES = 30;
const MAX_GENERATION_RETRIES = 5;

function isValidShortcode(s) {
  return /^[A-Za-z0-9]{4,32}$/.test(s);
}

exports.createShort = async (req, res) => {
  try {
    const { url, validity, shortcode } = req.body;
    if (!url) return res.status(400).json({ error: "url required" });

    try {
      new URL(url);
    } catch {
      return res.status(400).json({ error: "invalid url" });
    }

    const minutes = Number.isInteger(validity) ? validity : DEFAULT_MINUTES;
    if (minutes <= 0)
      return res
        .status(400)
        .json({ error: "validity must be positive integer" });

    let code = null;

    if (shortcode) {
      if (!isValidShortcode(shortcode))
        return res.status(400).json({ error: "invalid shortcode format" });
      const existing = await ShortUrl.findOne({ shortcode });
      if (existing)
        return res.status(409).json({ error: "shortcode already in use" });
      code = shortcode;
    } else {
      let retries = 0;
      while (retries < MAX_GENERATION_RETRIES) {
        const cand = randomCode(6);
        if (!(await ShortUrl.findOne({ shortcode: cand }))) {
          code = cand;
          break;
        }
        retries++;
      }
      if (!code)
        return res
          .status(500)
          .json({ error: "could not generate unique shortcode" });
    }

    const expiryAt = new Date(Date.now() + minutes * 60 * 1000);
    const doc = new ShortUrl({ shortcode: code, originalUrl: url, expiryAt });
    await doc.save();

    return res
      .status(201)
      .json({ shortLink: `${HOST}/${code}`, expiry: expiryAt.toISOString() });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "server error" });
  }
};

exports.redirect = async (req, res) => {
  try {
    const code = req.params.shortcode;
    const doc = await ShortUrl.findOne({ shortcode: code });
    if (!doc) return res.status(404).json({ error: "shortcode not found" });

    if (new Date() > doc.expiryAt)
      return res.status(410).json({ error: "link expired" });

    const click = new Click({
      shortcode: code,
      referrer: req.get("referer") || req.get("referrer") || null,
      userAgent: req.get("user-agent"),
      ip: req.ip,
    });

    doc.clicksCount = (doc.clicksCount || 0) + 1;
    Promise.all([doc.save(), click.save()]).catch((err) =>
      console.error("click save failed", err)
    );

    return res.redirect(302, doc.originalUrl);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "server error" });
  }
};

exports.stats = async (req, res) => {
  try {
    const code = req.params.shortcode;
    const doc = await ShortUrl.findOne({ shortcode: code });
    if (!doc) return res.status(404).json({ error: "shortcode not found" });

    const clicks = await Click.find({ shortcode: code })
      .sort({ timestamp: -1 })
      .limit(200)
      .lean();
    const formattedClicks = clicks.map((c) => ({
      timestamp: c.timestamp,
      referrer: c.referrer,
      country: c.country || "unknown",
    }));

    return res.json({
      originalUrl: doc.originalUrl,
      createdAt: doc.createdAt,
      expiryAt: doc.expiryAt,
      totalClicks: doc.clicksCount || 0,
      clicks: formattedClicks,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "server error" });
  }
};
