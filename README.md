# AI-Powered Business — Stage 2

Stage 2 adds real Gemini text generation to the Stage 1 React dashboard using a Node.js + Express backend.

## Requirements
- Node.js 20 or newer (Node.js 22 LTS is recommended)
- npm
- A Gemini API key from Google AI Studio

## Setup

1. Extract the ZIP.
2. Open the `ai-powered-business-stage2` folder in VS Code.
3. Open a terminal in this folder and run:

   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env`.
5. Open `.env` and replace `replace_with_your_private_key` with your Gemini API key:

   ```env
   GEMINI_API_KEY=your_actual_key_here
   GEMINI_MODEL=gemini-3.8-flash
   PORT=5000
   CLIENT_ORIGIN=http://localhost:5173
   ```

6. Start both frontend and backend:

   ```bash
   npm run dev
   ```

7. Open `http://localhost:5173`.

## What works

- Real Gemini chat through `POST /api/ai/chat`
- Chat context from recent messages in the current browser session
- Marketing plan generation
- Brand direction generation
- Banner creative brief generation
- Business analysis from user-provided details
- Backend health status at `GET /api/health`
- Basic security middleware, JSON size limit, CORS restriction and API rate limiting

## API endpoints

### POST /api/ai/chat
```json
{
  "message": "Create a marketing plan for my bakery",
  "history": [
    { "role": "user", "text": "I run a bakery" },
    { "role": "model", "text": "What would you like to promote?" }
  ]
}
```

### POST /api/ai/tool
```json
{
  "tool": "marketing",
  "fields": {
    "product": "New bakery",
    "audience": "Local families",
    "goal": "Increase weekend orders"
  }
}
```

Valid tool values: `marketing`, `branding`, `banner`, `analysis`.

## Security notes

- Never put `GEMINI_API_KEY` in React code or any `VITE_` environment variable.
- `.env` is excluded by `.gitignore`. Do not commit it or share screenshots containing the key.
- Rotate/revoke the key in Google AI Studio if it is exposed.
- The rate limiter is a basic development safeguard, not full production abuse protection. Before public deployment, add user authentication, per-user quotas, persistent storage, HTTPS, stricter validation and production monitoring.
- The Gemini free tier has model-specific quotas and terms that can change. Check current usage and data-use terms in Google AI Studio.
- The app does not yet connect Gmail, Canva, Drive or Sheets. Those need separate OAuth/API integrations and explicit user authorization.
- Business Analysis only analyzes details the user provides. It does not fetch live competitor or market data.

## Troubleshooting

- `GEMINI_API_KEY is missing`: confirm the file is named `.env` and is in the project root, next to `package.json`. Restart `npm run dev` after editing it.
- `Gemini authentication failed`: check that the key is copied correctly and the Gemini API is enabled for that key.
- `Gemini usage limit reached`: review your AI Studio quota and wait for the limit to reset or choose an eligible paid plan.
- Model unavailable: change `GEMINI_MODEL` to a model currently available to your API key.
- Port in use: change `PORT` in `.env` and update the Vite proxy target in `vite.config.js` to match.
