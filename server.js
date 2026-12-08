require("dotenv").config();

const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const authRoutes = require("./src/routes/auth");
const taskRoutes = require("./src/routes/tasks");

const app = express();
const PORT = process.env.PORT || 3000;

// Reuse the MongoDB connection across Vercel function invocations.
let mongoConnectionPromise = null;

async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured.");
  }

  if (!mongoConnectionPromise) {
    mongoConnectionPromise = mongoose
      .connect(process.env.MONGODB_URI)
      .then(() => {
        console.log("Connected to MongoDB");
      })
      .catch((error) => {
        mongoConnectionPromise = null;
        throw error;
      });
  }

  await mongoConnectionPromise;
}

app.disable("x-powered-by");

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "https://unpkg.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
      },
    },
  })
);

app.use(express.json({ limit: "20kb" }));
app.use(cookieParser());

// Serve frontend assets without requiring a database connection.
app.use(express.static(path.join(__dirname, "public")));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again later." },
});

// Connect to MongoDB before handling API or page requests.
// The promise is reused by warm serverless instances.
app.use(async (_req, res, next) => {
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      return res.status(500).json({
        message: "Server configuration error: JWT_SECRET is missing or too short.",
      });
    }

    await connectToDatabase();
    next();
  } catch (error) {
    console.error("Database/server initialization failed:", error.message);
    res.status(503).json({
      message: "The application is temporarily unavailable. Please try again shortly.",
    });
  }
});

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/tasks", taskRoutes);

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

app.use((req, res) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ message: "API route not found." });
  }

  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use((err, _req, res, _next) => {
  console.error(err);

  if (err.name === "ValidationError") {
    return res.status(400).json({ message: "Please check the submitted information." });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid resource identifier." });
  }

  res.status(err.status || 500).json({
    message: err.status ? err.message : "Something went wrong.",
  });
});

// Vercel imports this Express app as its serverless function handler.
module.exports = app;

// Keep local development working with: npm run dev
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`TaskFlow running at http://localhost:${PORT}`);
  });
}
