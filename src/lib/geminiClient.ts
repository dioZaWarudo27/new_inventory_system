const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

type AskGeminiArgs = {
  prompt: string;
  context: string;
  activeCategory?: string;
  signal?: AbortSignal;
};

const DEFAULT_MODEL = "gemini-1.5-flash";

export async function askGemini({ prompt, context, activeCategory, signal }: AskGeminiArgs): Promise<string> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Gemini API key is not configured. Set VITE_GEMINI_API_KEY in your environment.");
  }

  const model = import.meta.env.VITE_GEMINI_MODEL || DEFAULT_MODEL;
  const trimmedPrompt = prompt.trim();
  if (!trimmedPrompt) {
    throw new Error("Prompt is empty.");
  }

  const sanitizedContext = context.trim() || "No inventory data was provided.";
  const focusLine = activeCategory
    ? `Focus on the "${activeCategory}" category if it is relevant.`
    : "There is no specific category focus for this question.";

  const instruction = [
    "You are an inventory assistant for a retail business.",
    focusLine,
    "Use ONLY the inventory data provided below to answer the user's question.",
    "If the answer is not in the data, say you do not have enough information.",
    "Be concise and factual. Include quantities or values when helpful.",
  ].join(" \n");

  const promptText = [
    instruction,
    "Inventory Data:",
    sanitizedContext,
    "Question:",
    trimmedPrompt,
  ].join("\n\n");

  const endpoint = `${GEMINI_BASE_URL}/${model}:generateContent?key=${apiKey}`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: promptText }],
        },
      ],
      generationConfig: {
        temperature: 0.3,
        topP: 0.8,
        topK: 32,
      },
    }),
    signal,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errorBody}`);
  }

  const data = await response.json();
  const candidate = data?.candidates?.[0];

  if (!candidate) {
    throw new Error("Gemini returned no candidates.");
  }

  const textParts: Array<{ text?: string }> = candidate.content?.parts || [];
  const output = textParts.map((part) => part.text || "").join("").trim();

  if (!output) {
    throw new Error("Gemini returned an empty response.");
  }

  return output;
}
