async function request(path, body) {
  const response = await fetch(`/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Request failed. Please try again.");
  }
  return data;
}

export function sendChatMessage(message, history) {
  return request("/ai/chat", { message, history });
}

export function runBusinessTool(tool, fields) {
  return request("/ai/tool", { tool, fields });
}

export async function checkBackend() {
  const response = await fetch("/api/health");
  if (!response.ok) throw new Error("Backend is unavailable.");
  return response.json();
}