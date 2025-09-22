import { type Session, type InsertSession, type Message, type InsertMessage, type ContextCapture, type InsertContextCapture } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Session management
  createSession(session: InsertSession): Promise<Session>;
  getSession(id: string): Promise<Session | undefined>;
  updateSessionStatus(id: string, status: string): Promise<Session | undefined>;
  endSession(id: string): Promise<Session | undefined>;
  
  // Message management
  createMessage(message: InsertMessage): Promise<Message>;
  getSessionMessages(sessionId: string): Promise<Message[]>;
  
  // Context capture management
  createContextCapture(capture: InsertContextCapture): Promise<ContextCapture>;
  getSessionContextCaptures(sessionId: string): Promise<ContextCapture[]>;
}

export class MemStorage implements IStorage {
  private sessions: Map<string, Session>;
  private messages: Map<string, Message>;
  private contextCaptures: Map<string, ContextCapture>;

  constructor() {
    this.sessions = new Map();
    this.messages = new Map();
    this.contextCaptures = new Map();
  }

  async createSession(insertSession: InsertSession): Promise<Session> {
    const id = randomUUID();
    const session: Session = { 
      ...insertSession, 
      id, 
      createdAt: new Date(),
      endedAt: null,
      contextCaptures: [],
      status: insertSession.status || 'active',
      questionCount: insertSession.questionCount || '0',
    };
    this.sessions.set(id, session);
    return session;
  }

  async getSession(id: string): Promise<Session | undefined> {
    return this.sessions.get(id);
  }

  async updateSessionStatus(id: string, status: string): Promise<Session | undefined> {
    const session = this.sessions.get(id);
    if (session) {
      session.status = status;
      this.sessions.set(id, session);
      return session;
    }
    return undefined;
  }

  async endSession(id: string): Promise<Session | undefined> {
    const session = this.sessions.get(id);
    if (session) {
      session.status = "ended";
      session.endedAt = new Date();
      this.sessions.set(id, session);
      return session;
    }
    return undefined;
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = { 
      ...insertMessage, 
      id, 
      timestamp: new Date(),
      isVoice: insertMessage.isVoice ?? false,
    };
    this.messages.set(id, message);
    return message;
  }

  async getSessionMessages(sessionId: string): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(message => message.sessionId === sessionId)
      .sort((a, b) => {
        const timeA = a.timestamp?.getTime() || 0;
        const timeB = b.timestamp?.getTime() || 0;
        return timeA - timeB;
      });
  }

  async createContextCapture(insertCapture: InsertContextCapture): Promise<ContextCapture> {
    const id = randomUUID();
    const capture: ContextCapture = { 
      ...insertCapture, 
      id, 
      timestamp: new Date(),
      screenshot: insertCapture.screenshot || null,
    };
    this.contextCaptures.set(id, capture);
    return capture;
  }

  async getSessionContextCaptures(sessionId: string): Promise<ContextCapture[]> {
    return Array.from(this.contextCaptures.values())
      .filter(capture => capture.sessionId === sessionId)
      .sort((a, b) => {
        const timeA = a.timestamp?.getTime() || 0;
        const timeB = b.timestamp?.getTime() || 0;
        return timeA - timeB;
      });
  }
}

export const storage = new MemStorage();
