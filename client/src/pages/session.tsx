import { useState, useEffect, useRef } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useWebSocket } from '@/hooks/use-websocket';
import { useScreenShare } from '@/hooks/use-screen-share';
import { useVoiceRecording } from '@/hooks/use-voice-recording';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Session, Message } from '@shared/schema';

export default function SessionPage() {
  const { id: sessionId } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isAiTyping, setIsAiTyping] = useState(false);

  // Hooks
  const { isSharing, startScreenShare, stopScreenShare, captureScreenshot } = useScreenShare();
  const { isRecording, toggleRecording, setOnTranscriptionComplete } = useVoiceRecording();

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
          if (lastMessage.message.type === 'agent') {
            setIsAiTyping(false);
          }
          break;
        case 'context_captured':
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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAiTyping]);

  // Set up voice recording callback
  setOnTranscriptionComplete((transcription: string) => {
    handleSendMessage(transcription, true);
  });

  const handleSendMessage = (content: string, isVoice: boolean = false) => {
    if (!content.trim()) return;

    setIsAiTyping(true);
    
    // Capture screenshot before sending message for context
    if (isSharing) {
      captureScreenshot().then(screenshot => {
        if (screenshot) {
          sendMessage({
            type: 'context_capture',
            screenshot,
            triggerReason: 'user_question'
          });
        }
      });
    }

    sendMessage({
      type: 'user_message',
      content: content.trim(),
      isVoice
    });

    if (!isVoice) {
      setCurrentMessage('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(currentMessage);
    }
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

  const formatTime = (timestamp: Date | null) => {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading session...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">Session Not Found</h1>
          <p className="text-muted-foreground mb-4">The session you're looking for doesn't exist.</p>
          <Button onClick={() => setLocation('/')}>
            Return Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-r from-primary to-accent rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-primary-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
            </div>
            <h1 className="text-xl font-semibold text-foreground">KYC Agent</h1>
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></span>
              <span>Session {session.id.slice(0, 8)}</span>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {/* Screen Share Toggle */}
            <Button
              variant={isSharing ? "default" : "outline"}
              size="sm"
              onClick={() => isSharing ? stopScreenShare() : startScreenShare()}
              data-testid="button-toggle-screen-share"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
              </svg>
              {isSharing ? 'Stop Sharing' : 'Share Screen'}
            </Button>
            
            <Button variant="outline" size="sm" onClick={handleEscalate} data-testid="button-escalate-to-pre">
              Escalate to PRE
            </Button>
            
            <Button variant="ghost" size="sm" onClick={handleEndSession} data-testid="button-end-session">
              End Session
            </Button>
          </div>
        </div>
      </header>

      {/* Main Chat Area */}
      <div className="flex-1 flex">
        <div className="max-w-4xl mx-auto w-full flex flex-col h-full">
          
          {/* Messages Area */}
          <ScrollArea className="flex-1 px-4 py-6">
            <div className="space-y-6 max-w-3xl mx-auto">
              
              {/* Welcome Message */}
              {messages.length === 0 && (
                <div className="flex justify-center">
                  <div className="bg-muted/50 rounded-lg p-6 text-center max-w-md">
                    <div className="w-12 h-12 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-6 h-6 text-primary-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
                      </svg>
                    </div>
                    <h3 className="font-semibold mb-2">Welcome to KYC Agent</h3>
                    <p className="text-sm text-muted-foreground">
                      I'm here to help you complete your KYC form. {isSharing ? "I can see your screen and" : "You can share your screen so I can"} provide personalized guidance.
                    </p>
                  </div>
                </div>
              )}

              {/* Messages */}
              {messages.map((message) => (
                <div key={message.id} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`flex items-start space-x-3 max-w-2xl ${message.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                    
                    {/* Avatar */}
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      message.type === 'user' 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-gradient-to-r from-primary to-accent text-primary-foreground'
                    }`}>
                      <span className="text-sm font-semibold">
                        {message.type === 'user' ? session.learnerName.charAt(0).toUpperCase() : 'AI'}
                      </span>
                    </div>

                    {/* Message Content */}
                    <div className={`flex flex-col ${message.type === 'user' ? 'items-end' : 'items-start'}`}>
                      <div className={`rounded-2xl px-4 py-3 max-w-full ${
                        message.type === 'user' 
                          ? 'bg-primary text-primary-foreground' 
                          : 'bg-muted border border-border'
                      }`}>
                        <p className="text-sm whitespace-pre-wrap" data-testid={`message-content-${message.id}`}>
                          {message.content}
                        </p>
                        {message.isVoice && (
                          <div className="mt-2 flex items-center space-x-1 opacity-70">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
                            </svg>
                            <span className="text-xs">Voice message</span>
                          </div>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground mt-1" data-testid={`message-time-${message.id}`}>
                        {formatTime(message.timestamp)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* AI Typing Indicator */}
              {isAiTyping && (
                <div className="flex justify-start">
                  <div className="flex items-start space-x-3 max-w-2xl">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-primary to-accent text-primary-foreground flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-semibold">AI</span>
                    </div>
                    <div className="bg-muted border border-border rounded-2xl px-4 py-3">
                      <div className="flex items-center space-x-1">
                        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse"></div>
                        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Input Area */}
          <div className="border-t border-border bg-card/50 backdrop-blur-sm">
            <div className="max-w-3xl mx-auto p-4">
              <div className="flex items-end space-x-3">
                
                {/* Voice Recording Button */}
                <Button
                  variant={isRecording ? "default" : "outline"}
                  size="icon"
                  onClick={toggleRecording}
                  className={`flex-shrink-0 ${isRecording ? 'recording-pulse' : ''}`}
                  data-testid="button-voice-recording"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
                  </svg>
                </Button>

                {/* Text Input */}
                <div className="flex-1 relative">
                  <Input
                    value={currentMessage}
                    onChange={(e) => setCurrentMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder={isRecording ? "Recording..." : "Ask me anything about your KYC form..."}
                    className="pr-12 resize-none min-h-[44px]"
                    disabled={isRecording}
                    data-testid="input-chat-message"
                  />
                  
                  {/* Send Button */}
                  <Button
                    size="icon"
                    onClick={() => handleSendMessage(currentMessage)}
                    disabled={!currentMessage.trim() || isRecording}
                    className="absolute right-1 top-1 h-8 w-8"
                    data-testid="button-send-message"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
                    </svg>
                  </Button>
                </div>
              </div>
              
              {/* Status Indicators */}
              <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
                <div className="flex items-center space-x-4">
                  {isRecording && (
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-red-500 rounded-full recording-pulse"></div>
                      <span>Recording...</span>
                    </div>
                  )}
                  {isSharing && (
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>Screen sharing active</span>
                    </div>
                  )}
                </div>
                
                <div className="flex items-center space-x-2">
                  <span className={isConnected ? 'text-green-600' : 'text-red-600'}>
                    {isConnected ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}