// src/services/geminiService.ts
import { GoogleGenAI } from "@google/genai";
import type { ChatMessage } from "../types";

const API_KEY = process.env.API_KEY;
if (!API_KEY) throw new Error("API_KEY environment variable not set");
export const ai = new GoogleGenAI({ apiKey: API_KEY });

export const generateSummaryForHistory = async (messages: ChatMessage[]): Promise<string> => {
  if (messages.length <= 1) return "No significant interaction to summarize.";

  // Keep only user/agent lines; clamp length
  const history = messages
    .filter(m => m.text && m.text.trim())
    .slice(-60) // last 60 turns
    .map(m => `${m.author}: ${m.text}`)
    .join('\n')
    .slice(-8000); // defensive cutoff

  const prompt = `Summarize this KYC support session in 4-6 bullet points: user intent, what we did, status, and next action.\n\n${history}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return (response.text || 'Summary unavailable.').trim();
  } catch (error) {
    console.error("Error generating summary:", error);
    return "Could not generate summary due to an error.";
  }
};

export const parseDataUrl = (dataUrl: string): { mimeType: string; data: string } | null => {
  const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
};

