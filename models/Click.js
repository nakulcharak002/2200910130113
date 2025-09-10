const mongoose = require("mongoose");

const ClickSchema = new mongoose.Schema({
  shortcode: { type: String, index: true },
  timestamp: { type: Date, default: Date.now },
  referrer: String,
  userAgent: String,
  ip: String,
  country: String,
});

module.exports = mongoose.model("Click", ClickSchema);
