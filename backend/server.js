
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import aiRoutes from "./routes/aiRoutes.js";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175"
];

app.use(helmet());

app.use(cors({
  origin: allowedOrigins
}));

app.use(express.json({ limit: "1mb" }));

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: "Too many AI requests. Please wait a minute and try again."
  }
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "AI-Powered Business API",
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY)
  });
});

app.use("/api/ai", aiLimiter, aiRoutes);

app.use((error, _req, res, _next) => {
  console.error("API error:", error.message);

  if (error.status) {
    return res.status(error.status).json({
      error: error.message
    });
  }

  const message = error.message || "";

  if (/API key|permission|unauthorized|forbidden/i.test(message)) {
    return res.status(401).json({
      error: "Gemini authentication failed. Check your API key in backend/.env."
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

app.listen(PORT, () => {
  console.log(`AI-Powered Business API running at http://localhost:${PORT}`);

  if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY is not configured.");
  }
});
