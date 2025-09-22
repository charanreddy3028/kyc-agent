import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useWebSocket } from '@/hooks/use-websocket';
import ScreenShare from '@/components/screen-share';
import VoiceControls from '@/components/voice-controls';
import TextChat from '@/components/text-chat';
import TranscriptDisplay from '@/components/transcript-display';
import SessionControls from '@/components/session-controls';
import type { Session, Message } from '@shared/schema';

export default function SessionPage() {
  const { id: sessionId } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [contextCaptureCount, setContextCaptureCount] = useState(0);

  // Fetch session data
  const { data: session, isLoading } = useQuery<Session>({
    queryKey: [`/api/sessions/${sessionId}`],
    enabled: !!sessionId,
  });

  // Fetch messages
  const { data: sessionMessages } = useQuery<Message[]>({
    queryKey: [`/api/sessions/${sessionId}/messages`],
    enabled: !!sessionId,
  });

  // WebSocket connection
  const { isConnected, lastMessage, sendMessage } = useWebSocket(sessionId || null);

  useEffect(() => {
    if (sessionMessages) {
      setMessages(sessionMessages);
    }
  }, [sessionMessages]);

  useEffect(() => {
    if (lastMessage) {
      switch (lastMessage.type) {
        case 'new_message':
          setMessages(prev => [...prev, lastMessage.message]);
          break;
        case 'context_captured':
          setContextCaptureCount(prev => prev + 1);
          toast({
            title: "Context Captured",
            description: "Screen context has been captured for better assistance",
          });
          break;
        case 'session_escalated':
          toast({
            title: "Session Escalated",
            description: lastMessage.message,
          });
          break;
        case 'error':
          toast({
            title: "Error",
            description: lastMessage.message,
            variant: "destructive"
          });
          break;
      }
    }
  }, [lastMessage, toast]);

  const handleMessage = (content: string, isVoice: boolean) => {
    sendMessage({
      type: 'user_message',
      content,
      isVoice
    });
  };

  const handleScreenshot = (screenshot: string) => {
    sendMessage({
      type: 'context_capture',
      screenshot,
      triggerReason: 'user_question'
    });
  };

  const handleEscalate = () => {
    sendMessage({
      type: 'escalate_to_pre'
    });
  };

  const handleEndSession = async () => {
    if (confirm('Are you sure you want to end this session?')) {
      try {
        await fetch(`/api/sessions/${sessionId}/end`, { method: 'POST' });
        toast({
          title: "Session Ended",
          description: "Your session has been ended successfully",
        });
        setLocation('/');
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to end session",
          variant: "destructive"
        });
      }
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading session...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">Session Not Found</h1>
          <p className="text-muted-foreground mb-4">The session you're looking for doesn't exist.</p>
          <button 
            onClick={() => setLocation('/')}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90"
          >
            Return Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header Navigation */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-r from-primary to-accent rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-primary-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                  </svg>
                </div>
                <h1 className="text-xl font-semibold text-foreground">KYC Agent</h1>
              </div>
              <div className="hidden md:flex items-center space-x-2 text-sm text-muted-foreground">
                <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></span>
                <span data-testid="text-session-status">
                  {isConnected ? 'Session Active' : 'Connecting...'}
                </span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="hidden md:flex items-center space-x-2 text-sm">
                <span className="text-muted-foreground">Session ID:</span>
                <span className="font-mono text-primary" data-testid="text-session-id">
                  {session.id.slice(0, 8)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-8rem)]">
          
          {/* Screen Share & Video Area */}
          <div className="lg:col-span-2">
            <ScreenShare onScreenshot={handleScreenshot} />
          </div>

          {/* Right Sidebar - Controls & Transcript */}
          <div className="space-y-6">
            <VoiceControls onTranscription={handleMessage} />
            <TextChat onMessage={handleMessage} />
            <TranscriptDisplay 
              messages={messages} 
              isLiveTranscribing={false}
            />
            <SessionControls 
              session={session}
              onEscalate={handleEscalate}
              onEndSession={handleEndSession}
            />
          </div>
        </div>
      </div>

      {/* Bottom Status Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-muted-foreground">AI Agent:</span>
                <span className="font-medium" data-testid="text-agent-status">
                  Online & Ready
                </span>
              </div>
              
              <div className="flex items-center space-x-2">
                <svg className="w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <span className="text-muted-foreground">Context Captures:</span>
                <span className="font-medium" data-testid="text-context-count">
                  {contextCaptureCount}
                </span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <span className="text-muted-foreground">Connection:</span>
                <span className={`font-medium ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
                  {isConnected ? 'Excellent' : 'Disconnected'}
                </span>
              </div>
              
              <div className="flex items-center space-x-2">
                <span className="text-muted-foreground">Learner:</span>
                <span className="font-medium" data-testid="text-learner-name">
                  {session.learnerName}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
