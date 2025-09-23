
## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

Nxtwave Smart KYC Assistant 🎙️

Nxtwave Smart KYC Assistant is a real-time, multilingual, persona-adaptive KYC (Know Your Customer) voice agent.
It guides users step-by-step through KYC verification flows using conversational AI, voice synthesis, and speech recognition.

Built with React, WebRTC, Web Speech API, and Gemini API, it provides an immersive smart-agent experience for video KYC workflows.

✨ Features

Conversational AI Agent

Powered by Google Gemini 2.5 Flash for reasoning and response generation.

Session-aware: adapts responses based on stage and persona.

Smart grounding: explains KYC terms (e.g., Co-applicant, OTP) without oversharing company details.

Multilingual Speech

Detects the user’s language dynamically.

Responds in the same language with Text-to-Speech (TTS).

Supported: English, Hindi, Spanish, French, German, Japanese.

Experimental: Telugu (falls back to robotic default in browsers without native voice).

Speech Recognition (ASR)

Uses Web Speech Recognition API for real-time transcription.

Supports interim results (live typing effect) + final results (auto-submission).

Auto-restarts in conversation mode (hands-free).

Text-to-Speech (TTS)

Uses speechSynthesis.getVoices() to select natural Google voices where available.

Persona-adaptive: neutral, deep, warm tones.

Barge-in support: cancels speech if the user interrupts.

Media Support

Video streaming & screen sharing via WebRTC hooks.

Frame capture → sends snapshots for contextual reasoning.

UI Features

Chat bubbles with user/agent messages.

Live transcription preview.

Persona and language switchers.

Conversation mode toggle (hands-free).

Session summary modal (auto-generated at end of session).

🛠️ Tech Stack

Frontend Framework: React (with hooks)

Real-time Media: WebRTC

Speech Recognition: Web Speech API (webkitSpeechRecognition)

Text-to-Speech: Web Speech API (speechSynthesis)

LLM Backend: Gemini 2.5 Flash (@google/genai)

Build Tool: Vite

Styling: TailwindCSS + shadcn/ui

TypeScript: Strongly typed for session state, personas, and agent responses

📂 Project Structure
src/
 ├─ components/
 │   ├─ ChatView.tsx        # Core chat + mic UI
 │   ├─ LandingPage.tsx     # Start screen
 │   ├─ FloatingWindow.tsx  # Video/Screen share window
 │   └─ SessionSummaryModal.tsx
 │
 ├─ hooks/
 │   ├─ useSpeechRecognition.ts  # Real-time ASR
 │   ├─ useTextToSpeech.ts       # Persona-aware TTS
 │   └─ useWebRTC.ts             # Media stream handling
 │
 ├─ services/
 │   ├─ voiceAgentService.ts     # Calls Gemini API
 │   └─ geminiService.ts         # Session summary generator
 │
 ├─ types/                       # Strongly typed session & messages
 │
 └─ App.tsx                      # App state & orchestration

🚀 Getting Started
Prerequisites

Node.js 18+

A Google Gemini API key → Get one here

Installation
git clone https://github.com/your-org/nxtvoice-kyc.git
cd nxtvoice-kyc
npm install

Environment Setup

Create .env.local:

VITE_GEMINI_API_KEY=your_api_key_here

Run Development
npm run dev


Then open:
👉 http://localhost:5173/

⚙️ Configuration
Persona Voices (useTextToSpeech.ts)

Define personas and fallback voices:

const PERSONA_VOICE_MAP = {
  "Indian English Female (Neutral)": { lang: ["en-US", "en-IN"], nameFragment: /Google US English|UK English/i },
  "Hindi Female (Warm)": { lang: ["hi-IN"], nameFragment: /हिन्दी|Google हिन्दी/i },
  "Telugu Male (Neutral)": { lang: ["te-IN"], nameFragment: /Telugu/i }, // fallback = robotic
};

🔍 Troubleshooting
1. Voice sounds robotic

Cause: Browser fallback to default voice.
Fix: Ensure speechSynthesis.getVoices() lists a natural Google voice for the target language. If not, use Google Cloud TTS API.

2. Telugu not natural

Cause: Chrome doesn’t expose te-IN in speechSynthesis.
Fix: Use external TTS API (Google Cloud, Azure, or Amazon Polly).

3. “Quota exceeded” error

Cause: Gemini API free tier allows 10 requests/minute.
Fix:

Add exponential backoff (retryDelay from API error).

Upgrade to a paid plan.

4. Microphone denied

Fix:

Ensure browser permissions are allowed.

If using HTTPS → must allow mic & camera explicitly.

🔒 Safety Rules

No legal/medical/financial advice.

Agent only guides within the KYC flow.

If user asks about unrelated websites → agent says: “Please open the official KYC portal link.”

Agent can highlight company positives, but never negatives.

📌 Roadmap

 External TTS API integration for Telugu & regional voices.

 Custom avatar animations (lip-sync).

 Offline fallback mode.

 Enhanced error recovery for noisy environments.

📜 License

MIT License © 2025 YourOrg