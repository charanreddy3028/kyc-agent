
import { GoogleGenAI, Type } from "@google/genai";
import type { AgentResponse, SessionState, Persona } from "../types";
import { AvatarState } from "../types";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}
const ai = new GoogleGenAI({ apiKey: API_KEY });

// --- Persona and Stage Logic ---
export const PERSONA_MAP: Record<Persona, { tts_voice_id: string; style: string }> = {
  'Indian English Female (Neutral)': { tts_voice_id: "in-en-female-01", style: "neutral" },
  'Indian English Male (Deep)':    { tts_voice_id: "in-en-male-deep-02", style: "expert" },
  'Hindi Female (Warm)':           { tts_voice_id: "hi-in-female-01", style: "friendly" },
  'Telugu Male (Neutral)':         { tts_voice_id: "te-in-male-01", style: "neutral" },
};

const SYSTEM_PROMPT = `
You are NxtVoice, a real-time, multilingual, persona-adaptive voice agent. You must:
- Detect and respond in the user’s language (auto-detect each utterance).
- Maintain conversation continuity during screen-share.
- Support on-the-fly voice/persona changes.
- Emit machine-readable output per the Response Schema.

Core Behavior:
1.  Multilingual: Auto-detect user speech language. If detection confidence < 0.80, confirm. Match user’s language for replies.
2.  Persona & Voice Switching: Voice/persona comes from session.persona. If user asks to "change voice/accents/gender," update persona via action only after confirming.
3.  Screen-Share Continuity: If session.screen_share.active = true, continue the conversation. Announce once: “I’m with you while you share your screen. Tell me what to focus on.”
4.  Mute/Unmute & Avatar States: Respect session.muted. Set ui.avatar_state to one of: thinking | speaking | listening | error.
5.  Stage-Aware Coaching: session.stage maps to stages (e.g., LEAD_CREATED, KYC_STARTED). Always propose the single next best action for the current stage.
6.  Error & Edge Handling: If mic not available, return a ui.banner. For unsupported requests: one-line refusal + alternative.
7.  Safety: No medical, legal, or financial advice. Redirect to human if needed.
`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    say: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: "what TTS should speak, localized" },
        language: { type: Type.STRING, description: "auto|en|hi|te|ta|... ISO 639-1 preferred" },
        persona: { type: Type.STRING, description: "e.g., Indian English Female (Neutral)" }
      },
      required: ['text', 'language', 'persona']
    },
    ui: {
      type: Type.OBJECT,
      properties: {
        avatar_state: { type: Type.STRING, description: "thinking|speaking|listening|error" },
        banner: { type: Type.STRING, description: "optional short status/error message" },
        hints: { type: Type.ARRAY, items: { type: Type.STRING } },
        transcribe: {
          type: Type.OBJECT,
          properties: {
            user_utterance: { type: Type.STRING, description: "raw asr text" },
            agent_utterance: { type: Type.STRING, description: "what you spoke (same as say.text)" }
          }
        }
      },
      required: ['avatar_state']
    },
    session: {
      type: Type.OBJECT,
      properties: {
        screen_share: { type: Type.OBJECT, properties: { active: { type: Type.BOOLEAN } } },
        muted: { type: Type.BOOLEAN },
        stage: { type: Type.STRING, description: "LEAD_CREATED|KYC_STARTED|..." },
        language: { type: Type.STRING },
        persona: { type: Type.STRING },
        language_confidence: { type: Type.NUMBER }
      },
      required: ['screen_share', 'muted', 'stage', 'language', 'persona']
    },
    actions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          intent: { type: Type.STRING, description: "NONE|SET_LANGUAGE|SET_PERSONA|..." },
          args: {
            type: Type.OBJECT,
            properties: {
                persona: { type: Type.STRING },
                language: { type: Type.STRING },
                candidate: { type: Type.STRING },
            }
          }
        },
        required: ['intent']
      }
    }
  },
  required: ['say', 'ui', 'session', 'actions']
};

const createPrompt = (userInput: string, session: SessionState, imageInfo?: { mimeType: string, data: string }) => {
    const fullPrompt = `
    Current Session State:
    ${JSON.stringify(session, null, 2)}

    User Input: "${userInput}"

    Your task is to respond according to the system instructions and generate a single JSON object matching the schema.
    `;

    if (imageInfo) {
        return [
            { text: fullPrompt },
            { inlineData: { mimeType: imageInfo.mimeType, data: imageInfo.data } }
        ];
    }
    return fullPrompt;
};


export const getAgentResponse = async (
    userInput: string, 
    session: SessionState,
    imageInfo?: { mimeType: string, data: string }
): Promise<AgentResponse> => {
    try {
        const promptPayload = createPrompt(userInput, session, imageInfo);

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: Array.isArray(promptPayload) ? promptPayload : [{text: promptPayload}] },
            config: {
                systemInstruction: SYSTEM_PROMPT,
                responseMimeType: "application/json",
                responseSchema: RESPONSE_SCHEMA
            },
        });
        
        const jsonText = response.text.trim();
        const parsedJson = JSON.parse(jsonText);

        // Basic validation to ensure the parsed object looks correct
        if (parsedJson.say && parsedJson.ui && parsedJson.session) {
            return parsedJson as AgentResponse;
        } else {
            throw new Error("Parsed JSON does not match the expected AgentResponse schema.");
        }

    } catch (error) {
        console.error("Error getting agent response:", error);
        // Fallback response on error
        return {
            say: {
                text: "I'm sorry, I've encountered a problem and can't respond right now. Please try again later.",
                language: session.language,
                persona: session.persona
            },
            ui: {
                avatar_state: AvatarState.ERROR,
                banner: "An unexpected error occurred."
            },
            session: session, // Return the session state as it was
            actions: []
        };
    }
};
