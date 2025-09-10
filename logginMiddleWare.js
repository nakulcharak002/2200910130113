const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

const logFile = process.env.LOG_FILE || path.join(__dirname, "service.log");

function writeLog(obj) {
  const line = JSON.stringify(obj) + "\n";
  fs.appendFile(logFile, line, (err) => {
    if (err) console.error("Log write failed", err);
  });
}

module.exports = function loggingMiddleware(req, res, next) {
  const reqId = uuidv4();
  req._reqId = reqId;
  const start = Date.now();

  const baseLog = {
    reqId,
    method: req.method,
    path: req.originalUrl,
    headers: {
      host: req.headers.host,
      "user-agent": req.headers["user-agent"] || null,
      referer: req.headers.referer || req.headers.referrer || null,
    },
    ts: new Date().toISOString(),
  };

  writeLog({ type: "request", ...baseLog });

  res.on("finish", () => {
    const duration = Date.now() - start;
    writeLog({
      type: "response",
      reqId,
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs: duration,
      ts: new Date().toISOString(),
    });
  });

  next();
};
