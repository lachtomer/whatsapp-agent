import { GoogleGenAI } from "@google/genai";
import { getGeminiModel, getRequiredEnv, getSystemPrompt } from "./env";
import type { ChatTurn } from "./memory";

let cachedAI: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (cachedAI) return cachedAI;
  cachedAI = new GoogleGenAI({ apiKey: getRequiredEnv("GEMINI_API_KEY") });
  return cachedAI;
}

export async function generateAgentReply(history: ChatTurn[]): Promise<string> {
  const ai = getGeminiClient();
  const model = getGeminiModel();
  const systemInstruction = getSystemPrompt();

  const contents = history.map((turn) => ({
    role: turn.role,
    parts: [{ text: turn.content }],
  }));

  const response = await ai.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction,
    },
  });

  const reply = response.text?.trim();
  if (!reply) {
    return "לא הצלחתי לנסח תשובה כרגע. אפשר לנסות שוב?";
  }

  return reply;
}
