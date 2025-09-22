import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertSessionSchema, insertMessageSchema, insertContextCaptureSchema } from "@shared/schema";
import { randomUUID } from "crypto";
import { getKYCAssistance } from "./ai-service";

export async function registerRoutes(app: Express): Promise<Server> {
  // Create session endpoint
  app.post("/api/sessions", async (req, res) => {
    try {
      const sessionData = insertSessionSchema.parse(req.body);
      const session = await storage.createSession(sessionData);
      res.json(session);
    } catch (error) {
      res.status(400).json({ error: "Invalid session data" });
    }
  });

  // Get session endpoint
  app.get("/api/sessions/:id", async (req, res) => {
    try {
      const session = await storage.getSession(req.params.id);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      res.json(session);
    } catch (error) {
      res.status(500).json({ error: "Failed to get session" });
    }
  });

  // Get session messages
  app.get("/api/sessions/:id/messages", async (req, res) => {
    try {
      const messages = await storage.getSessionMessages(req.params.id);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: "Failed to get messages" });
    }
  });

  // Update session status
  app.patch("/api/sessions/:id/status", async (req, res) => {
    try {
      const { status } = req.body;
      const session = await storage.updateSessionStatus(req.params.id, status);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      res.json(session);
    } catch (error) {
      res.status(500).json({ error: "Failed to update session" });
    }
  });

  // End session
  app.post("/api/sessions/:id/end", async (req, res) => {
    try {
      const session = await storage.endSession(req.params.id);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      res.json(session);
    } catch (error) {
      res.status(500).json({ error: "Failed to end session" });
    }
  });

  // Create context capture
  app.post("/api/sessions/:id/context-capture", async (req, res) => {
    try {
      const captureData = insertContextCaptureSchema.parse({
        ...req.body,
        sessionId: req.params.id,
      });
      const capture = await storage.createContextCapture(captureData);
      res.json(capture);
    } catch (error) {
      res.status(400).json({ error: "Invalid context capture data" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time communication
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  const activeConnections = new Map<string, WebSocket>();
  const sessionConnections = new Map<string, Set<string>>();

  wss.on('connection', (ws: WebSocket) => {
    let sessionId: string | null = null;
    let connectionId = randomUUID();

    ws.on('message', async (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        
        switch (message.type) {
          case 'join_session':
            sessionId = message.sessionId;
            
            if (!sessionId || typeof sessionId !== 'string') {
              ws.send(JSON.stringify({
                type: 'error',
                message: 'Invalid session ID'
              }));
              ws.close();
              return;
            }
            
            // Verify session exists
            const session = await storage.getSession(sessionId);
            if (!session) {
              ws.send(JSON.stringify({
                type: 'error',
                message: 'Session not found'
              }));
              ws.close();
              return;
            }
            
            // Add connection to maps
            activeConnections.set(connectionId, ws);
            
            if (!sessionConnections.has(sessionId)) {
              sessionConnections.set(sessionId, new Set());
            }
            sessionConnections.get(sessionId)!.add(connectionId);
            
            // Send session joined confirmation
            ws.send(JSON.stringify({
              type: 'session_joined',
              sessionId: sessionId,
              connectionId: connectionId
            }));
            break;

          case 'user_message':
            if (sessionId && typeof sessionId === 'string') {
              // Store message in database
              const messageData = insertMessageSchema.parse({
                sessionId: sessionId,
                type: 'user',
                content: message.content,
                isVoice: message.isVoice || false,
              });
              
              const storedMessage = await storage.createMessage(messageData);
              
              // Broadcast to all connections in this session
              broadcastToSession(sessionId, {
                type: 'new_message',
                message: storedMessage
              });

              // Get AI assistance response
              setTimeout(async () => {
                if (sessionId && typeof sessionId === 'string') {
                  try {
                    // Get the latest screenshot for context
                    const contextCaptures = await storage.getSessionContextCaptures(sessionId);
                    const latestScreenshot = contextCaptures.length > 0 ? contextCaptures[contextCaptures.length - 1].screenshot : undefined;
                    
                    // Get session info for context
                    const currentSession = await storage.getSession(sessionId);
                    
                    // Get AI response
                    const aiAssistance = await getKYCAssistance({
                      userQuestion: message.content,
                      screenshot: latestScreenshot || undefined,
                      sessionContext: `Session for ${currentSession?.learnerName || 'user'}`,
                      isVoiceMessage: message.isVoice || false
                    });
                    
                    const aiResponse = insertMessageSchema.parse({
                      sessionId: sessionId,
                      type: 'agent',
                      content: aiAssistance.message,
                      isVoice: false,
                    });
                    
                    const aiMessage = await storage.createMessage(aiResponse);
                    
                    broadcastToSession(sessionId, {
                      type: 'new_message',
                      message: aiMessage,
                      suggestions: aiAssistance.suggestions,
                      fieldValidation: aiAssistance.fieldValidation
                    });
                    
                  } catch (error) {
                    console.error('AI service error:', error);
                    
                    // Fallback response
                    const fallbackResponse = insertMessageSchema.parse({
                      sessionId: sessionId,
                      type: 'agent',
                      content: `I understand your question about "${message.content}". I'm experiencing some technical difficulties, but I'm here to help with your KYC form. Please try asking again, or consider escalating to a PRE specialist if you need immediate assistance.`,
                      isVoice: false,
                    });
                    
                    const fallbackMessage = await storage.createMessage(fallbackResponse);
                    
                    broadcastToSession(sessionId, {
                      type: 'new_message',
                      message: fallbackMessage
                    });
                  }
                }
              }, 1000);
            }
            break;

          case 'context_capture':
            if (sessionId && typeof sessionId === 'string') {
              const captureData = insertContextCaptureSchema.parse({
                sessionId: sessionId,
                screenshot: message.screenshot,
                triggerReason: message.triggerReason || 'user_question',
              });
              
              await storage.createContextCapture(captureData);
              
              broadcastToSession(sessionId, {
                type: 'context_captured',
                timestamp: new Date().toISOString()
              });
            }
            break;

          case 'escalate_to_pre':
            if (sessionId && typeof sessionId === 'string') {
              await storage.updateSessionStatus(sessionId, 'escalated');
              
              broadcastToSession(sessionId, {
                type: 'session_escalated',
                message: 'Session has been escalated to a PRE specialist. They will join shortly with full context.'
              });
            }
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Failed to process message'
        }));
      }
    });

    ws.on('close', () => {
      activeConnections.delete(connectionId);
      
      // Remove from session connections
      if (sessionId && sessionConnections.has(sessionId)) {
        sessionConnections.get(sessionId)!.delete(connectionId);
        if (sessionConnections.get(sessionId)!.size === 0) {
          sessionConnections.delete(sessionId);
        }
      }
    });

    // Function to broadcast message to all connections in a session
    function broadcastToSession(targetSessionId: string, data: any) {
      const message = JSON.stringify(data);
      const sessionConnectionIds = sessionConnections.get(targetSessionId);
      
      if (sessionConnectionIds) {
        sessionConnectionIds.forEach(connectionId => {
          const connection = activeConnections.get(connectionId);
          if (connection && connection.readyState === WebSocket.OPEN) {
            connection.send(message);
          }
        });
      }
    }
  });

  return httpServer;
}
