require("dotenv").config();
const express = require("express");
const connectDB = require("./connectDB");
const loggingMiddleware = require("./loggingMiddleware");
const shortCtrl = require("./controllers/shortCtrl");

const app = express();

// Middlewares
app.use(loggingMiddleware);
app.use(express.json());

// Routes
app.post("/shorturls", shortCtrl.createShort);
app.get("/shorturls/:shortcode", shortCtrl.stats);
app.get("/:shortcode", shortCtrl.redirect);

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Internal Server Error" });
});

// Start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () =>
    console.log(`Server running at http://localhost:${PORT}`)
  );
};

startServer();
