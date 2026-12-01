
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

const primaryModel =
  process.env.GEMINI_MODEL || "gemini-3.8-flash";

const fallbackModels = (
  process.env.GEMINI_FALLBACK_MODELS ||
  "gemini-3.6-flash,gemini-3.5-flash-lite"
)
  .split(",")
  .map(model => model.trim())
  .filter(Boolean);

const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

const SYSTEM_GUIDANCE = `
You are the AI assistant inside AI-Powered Business.
Help users with business planning, marketing, branding,
business analysis and creative business ideas.

Be practical, professional and clear.
Use headings, explanations and bullet points.
Clearly identify assumptions and missing information.
Never invent market statistics or financial facts.
Do not claim to access external accounts without
an actual connected integration.
`;

const TOOL_GUIDANCE = {
  marketing:
    "Act as a professional marketing strategist. Create marketing strategies, target audiences, content calendars, SEO ideas and advertising plans.",

  branding:
    "Act as a professional brand strategist. Suggest brand names, taglines, brand identity, positioning and visual design ideas.",

  analysis:
    "Act as a business analyst. Analyze the supplied business information, explain findings, identify risks and recommend improvements.",

  banner:
    "Act as a creative director. Create a detailed banner design brief with headline, description, call to action, layout and visual direction."
};

function ensureClient() {
  if (!ai) {
    const error = new Error(
      "Gemini API key is missing. Please configure backend/.env."
    );
    error.status = 503;
    throw error;
  }
}

function getStatus(error) {
  return Number(
    error?.status ||
    error?.statusCode ||
    error?.code ||
    0
  );
}

function isTemporaryError(error) {
  const status = getStatus(error);
  const message = String(error?.message || "");

  return (
    [408, 429, 500, 502, 503, 504].includes(status) ||
    /overloaded|high demand|temporarily unavailable|resource exhausted/i.test(message)
  );
}

function canTryFallback(error) {
  return (
    isTemporaryError(error) ||
    getStatus(error) === 404 ||
    /model.*not found|model.*unavailable/i.test(
      String(error?.message || "")
    )
  );
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function generateWithRetries(model, request) {
  let lastError;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await ai.models.generateContent({
        model,
        ...request
      });
    } catch (error) {
      lastError = error;

      if (!isTemporaryError(error) || attempt === 2) {
        throw error;
      }

      await wait(1000 * (2 ** attempt));
    }
  }

  throw lastError;
}

async function generateWithFallback(request) {
  const models = [...new Set([primaryModel, ...fallbackModels])];
  let lastError;

  for (const model of models) {
    try {
      console.log("Trying Gemini model:", model);

      return await generateWithRetries(model, request);
    } catch (error) {
      lastError = error;

      if (!canTryFallback(error)) {
        throw error;
      }

      console.warn(
        `Model ${model} failed. Trying the next model.`
      );
    }
  }

  const error = new Error(
    "All configured Gemini models are temporarily unavailable. Please try again in a few minutes."
  );

  error.status = 503;
  error.cause = lastError;

  throw error;
}

export async function generateChatReply({
  message,
  history = []
}) {
  ensureClient();

  const safeHistory = history
    .filter(
      item =>
        item &&
        ["user", "model"].includes(item.role) &&
        typeof item.text === "string"
    )
    .slice(-16)
    .map(item => ({
      role: item.role,
      parts: [{ text: item.text.slice(0, 8000) }]
    }));

  const contents = [
    ...safeHistory,
    {
      role: "user",
      parts: [{ text: message }]
    }
  ];

  const response = await generateWithFallback({
    contents,
    config: {
      systemInstruction: SYSTEM_GUIDANCE,
      temperature: 0.7,
      maxOutputTokens: 1800
    }
  });

  const result = response.text?.trim();

  if (!result) {
    throw new Error("The AI returned an empty response. Please try again.");
  }

  return result;
}

export async function generateToolResult({
  tool,
  fields
}) {
  ensureClient();

  const instruction = TOOL_GUIDANCE[tool];

  if (!instruction) {
    const error = new Error("Unknown AI tool requested.");
    error.status = 400;
    throw error;
  }

  const details = Object.entries(fields || {})
    .map(
      ([key, value]) =>
        `${key}: ${String(value).slice(0, 3000)}`
    )
    .join("\n");

  const response = await generateWithFallback({
    contents: `${instruction}

Business details:
${details || "No additional details supplied."}

Create a useful, professional and well-structured result.`,
    config: {
      systemInstruction: SYSTEM_GUIDANCE,
      temperature: 0.7,
      maxOutputTokens: 2200
    }
  });

  const result = response.text?.trim();

  if (!result) {
    throw new Error("The AI returned an empty result. Please try again.");
  }

  return result;
}
