
import path from "node:path";
import { fileURLToPath } from "node:url";
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import aiRoutes from "./routes/aiRoutes.js";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Get the current backend directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Locate frontend production build folder
const frontendPath = path.resolve(__dirname, "../dist");

// Allowed origins for local development
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175"
];

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    }
  })
);

// Parse JSON requests
app.use(express.json({ limit: "1mb" }));

// AI API rate limiter
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: "Too many AI requests. Please wait a minute and try again."
  }
});

// Backend health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "AI-Powered Business API",
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY)
  });
});

// AI routes
app.use("/api/ai", aiLimiter, aiRoutes);

// Serve React frontend
app.use(express.static(frontendPath));

// Handle React frontend routes
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({
      error: "API endpoint not found"
    });
  }

  res.sendFile(path.join(frontendPath, "index.html"));
});

// Error handler
app.use((error, req, res, next) => {
  console.error("API error:", error.message);

  if (error.status) {
    return res.status(error.status).json({
      error: error.message
    });
  }

  const message = error.message || "";

  if (/API key|permission|unauthorized|forbidden/i.test(message)) {
    return res.status(401).json({
      error: "Gemini authentication failed. Check your API key."
    });
  }

  if (/quota|rate limit|resource exhausted/i.test(message)) {
    return res.status(429).json({
      error: "Gemini usage limit reached. Check your AI Studio quota."
    });
  }

  if (/not found|model/i.test(message)) {
    return res.status(502).json({
      error: "The selected Gemini model is unavailable."
    });
  }

  res.status(500).json({
    error: "Something went wrong while generating the AI response. Please try again."
  });
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`AI-Powered Business running on port ${PORT}`);
  console.log(`Frontend directory: ${frontendPath}`);

  if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY is not configured.");
  }
});

