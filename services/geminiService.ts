
import { GoogleGenAI } from "@google/genai";
import type { ChatMessage } from "../types";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

export const ai = new GoogleGenAI({ apiKey: API_KEY });

export const parseDataUrl = (dataUrl: string): { mimeType: string, data: string } | null => {
    const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
    if (!match) return null;
    return { mimeType: match[1], data: match[2] };
};

export const generateSummaryForHistory = async (messages: ChatMessage[]): Promise<string> => {
    if (messages.length <= 1) return "No significant interaction to summarize.";
    
    const conversationHistory = messages
        .map(msg => `${msg.author}: ${msg.text}`)
        .join('\n');
    
    const prompt = `Please provide a concise summary of the following user support session. Highlight the user's main issue and the resolution or final advice given.\n\n---\n\n${conversationHistory}`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error generating summary:", error);
        return "Could not generate summary due to an error.";
    }
};
