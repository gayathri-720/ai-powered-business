import { Router } from "express";
import { generateChatReply, generateToolResult } from "../services/geminiService.js";

const router = Router();

router.post("/chat", async (req, res, next) => {
  try {
    const { message, history = [] } = req.body || {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Please enter a message." });
    }
    if (message.length > 8000) {
      return res.status(400).json({ error: "Message is too long. Please keep it under 8,000 characters." });
    }
    if (!Array.isArray(history)) {
      return res.status(400).json({ error: "Chat history must be an array." });
    }

    const reply = await generateChatReply({ message: message.trim(), history });
    res.json({ reply });
  } catch (error) {
    next(error);
  }
});

router.post("/tool", async (req, res, next) => {
  try {
    const { tool, fields = {} } = req.body || {};
    const allowed = ["marketing", "branding", "analysis", "banner"];

    if (!allowed.includes(tool)) {
      return res.status(400).json({ error: "Please choose a valid AI tool." });
    }
    if (!fields || typeof fields !== "object" || Array.isArray(fields)) {
      return res.status(400).json({ error: "Tool details must be an object." });
    }

    const reply = await generateToolResult({ tool, fields });
    res.json({ reply });
  } catch (error) {
    next(error);
  }
});

export default router;