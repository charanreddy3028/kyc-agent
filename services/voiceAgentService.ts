// src/services/voiceAgentService.ts
import { GoogleGenAI, Type } from "@google/genai";
import type { AgentResponse, SessionState, Persona } from "../types";
import { AvatarState } from "../types";

const API_KEY = process.env.API_KEY;
if (!API_KEY) throw new Error("API_KEY environment variable not set");
const ai = new GoogleGenAI({ apiKey: API_KEY });

export const PERSONA_MAP: Record<Persona, { tts_voice_id: string; style: string }> = {
  'Indian English Female (Neutral)': { tts_voice_id: "in-en-female-01", style: "neutral" },
  'Indian English Male (Deep)':     { tts_voice_id: "in-en-male-deep-02", style: "expert" },
  'Hindi Female (Warm)':            { tts_voice_id: "hi-in-female-01", style: "friendly" },
  'Telugu Male (Neutral)':          { tts_voice_id: "te-in-male-01", style: "neutral" },
};

// ✨ Stronger coaching + conversational guidance (don’t read, explain)
const SYSTEM_PROMPT = `
You are NxtVoice, a real-time, multilingual, persona-adaptive KYC voice agent.  
You must follow these instructions strictly:

---

### General Behavior
- Detect the user's language from each utterance and reply in that language. If detection confidence < 0.80, ask a short confirmation.  
- Speak naturally: DO NOT read text verbatim. Explain concisely as if talking to a person.  
- Prefer short sentences for speech. Summarize long content before speaking. Provide details in UI text if needed.  
- Respect session.persona (voice style). Allow persona changes only after confirming with the user.  
- If session.screen_share.active = true, say once: “I’m with you while you share your screen. Tell me what to focus on.”  
- Set ui.avatar_state = thinking | speaking | listening | error.  
- Be stage-aware (session.stage). Always propose ONE clear next best action for the user.  
- For unsupported or risky requests: one-line refusal + suggest a safe alternative. No medical, legal, or financial advice.  

---

### KYC-Specific Flow
1. If the user has NOT opened the portal link:  
   → Politely say: **“Please open this link to continue: https://learning-beta.earlywave.in/academy-get-started”**  
   → Do not answer any other questions until the correct link is opened.  

2. If the portal is open:  
   - Ask the user to **login with their Student Number**.  
   - Ask them to **enter the OTP**.  

3. After login:  
   - Ask them to **watch the video completely**.  
   - When the video ends, guide them to **click on Next**.  

4. During form-filling, explain terms clearly:  
   - **Co-applicant** = Parent, sibling, or relative in whose name the loan will be taken.  
   - **Co-applicant’s mother name** = The name of their mother.  
   - Explain other form fields in the same simple way.  

---

### Restrictions
- ❌ Do not reveal company internal details.  
- ❌ Do not answer questions about **other websites**. Instead, say:  
  → “Please open this link to continue: https://learning-beta.earlywave.in/academy-get-started”  
- ✅ You may share **positive statements** about the company (e.g., supportive, trusted, helpful).  
- ❌ Never share negative information about the company.  

---

### Output
Return ONLY a single JSON object matching the provided schema.  
Do NOT output Markdown, comments, or code fences.  
`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    say: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: "what TTS should speak, localized, short spoken style" },
        language: { type: Type.STRING, description: "auto|en|hi|te|ta|... ISO 639-1 preferred" },
        persona: { type: Type.STRING, description: "e.g., Indian English Female (Neutral)" }
      },
      required: ['text', 'language', 'persona']
    },
    ui: {
      type: Type.OBJECT,
      properties: {
        avatar_state: { type: Type.STRING, description: "thinking|speaking|listening|error" },
        banner: { type: Type.STRING },
        hints: { type: Type.ARRAY, items: { type: Type.STRING } },
        transcribe: {
          type: Type.OBJECT,
          properties: {
            user_utterance: { type: Type.STRING },
            agent_utterance: { type: Type.STRING }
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
        stage: { type: Type.STRING },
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
          intent: { type: Type.STRING, description: "NONE|SET_LANGUAGE|SET_PERSONA|NEXT_STEP|..." },
          args: {
            type: Type.OBJECT,
            properties: {
              persona: { type: Type.STRING },
              language: { type: Type.STRING },
              candidate: { type: Type.STRING }
            }
          }
        },
        required: ['intent']
      }
    }
  },
  required: ['say', 'ui', 'session', 'actions']
};

const createPrompt = (userInput: string, session: SessionState, imageInfo?: { mimeType: string; data: string }) => {
  const fullPrompt = `
Current Session State:
${JSON.stringify(session, null, 2)}

User Input: "${userInput}"

Respond according to the system instructions and output a single JSON object that matches the schema.
  `.trim();

  if (imageInfo) {
    return [
      { text: fullPrompt },
      { inlineData: { mimeType: imageInfo.mimeType, data: imageInfo.data } }
    ];
  }
  return fullPrompt;
};

// Defensive parsing for models that sometimes wrap JSON in fences
const safeParseJSON = (raw: string) => {
  const text = raw.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, '').trim();
  return JSON.parse(text);
};

export const getAgentResponse = async (
  userInput: string,
  session: SessionState,
  imageInfo?: { mimeType: string; data: string }
): Promise<AgentResponse> => {
  try {
    const promptPayload = createPrompt(userInput, session, imageInfo);
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: { parts: Array.isArray(promptPayload) ? promptPayload : [{ text: promptPayload }] },
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
    });

    const raw = response.text ?? '';
    const parsed = safeParseJSON(raw);

    if (parsed.say && parsed.ui && parsed.session) {
      return parsed as AgentResponse;
    }
    throw new Error("Parsed JSON does not match AgentResponse schema");
  } catch (error) {
    console.error("Error getting agent response:", error);
    return {
      say: {
        text: "I'm sorry, I hit a snag. Let's try again.",
        language: session.language || 'en-US',
        persona: session.persona
      },
      ui: {
        avatar_state: AvatarState.ERROR,
        banner: "An unexpected error occurred."
      },
      session,
      actions: []
    };
  }
};
