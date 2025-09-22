
export type AppMode = 'LANDING' | 'TALK' | 'VIDEO' | 'SCREEN_SHARE';

export enum MessageAuthor {
  USER = 'USER',
  AGENT = 'AGENT',
}

// Deprecated, use SessionState.stage
export type KycMode = 'KYC' | 'SUPPORT';

export interface GroundingChunk {
    web: {
        uri?: string;
        title: string;
    }
}

export interface ChatMessage {
  author: MessageAuthor;
  text: string;
  image?: string; // base64 data URL
  groundingChunks?: GroundingChunk[];
}

// --- New Types for Voice Agent Super-Prompt ---

export type Persona = 
  | 'Indian English Female (Neutral)'
  | 'Indian English Male (Deep)'
  | 'Hindi Female (Warm)'
  | 'Telugu Male (Neutral)';

export enum AvatarState {
  THINKING = 'thinking',
  SPEAKING = 'speaking',
  LISTENING = 'listening',
  ERROR = 'error',
}

export type Stage = 'LEAD_CREATED' | 'KYC_STARTED' | 'DOCS_PENDING' | 'SANCTIONED' | 'DISBURSED' | 'CLOSED' | 'UNKNOWN';

export interface SessionState {
  screen_share: { active: boolean };
  muted: boolean;
  stage: Stage;
  language: string; // e.g., 'en-US', 'hi-IN'
  persona: Persona;
}

export interface SayPayload {
  text: string;
  language: string;
  persona: Persona;
}

export interface UiPayload {
  avatar_state: AvatarState;
  banner?: string;
  hints?: string[];
  transcribe?: {
    user_utterance: string;
    agent_utterance: string;
  };
}

export interface ActionPayload {
  intent: 'NONE' | 'SET_LANGUAGE' | 'SET_PERSONA' | 'TOGGLE_MUTE' | 'START_SCREEN_GUIDE' | 'PRE_GUIDE' | 'OPEN_SECURE_PANEL';
  args?: { [key: string]: any };
}

export interface AgentResponse {
  say: SayPayload;
  ui: UiPayload;
  session: SessionState;
  actions: ActionPayload[];
}
