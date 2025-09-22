import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Message } from '@shared/schema';

interface TranscriptDisplayProps {
  messages: Message[];
  isLiveTranscribing?: boolean;
}

export default function TranscriptDisplay({ messages, isLiveTranscribing = false }: TranscriptDisplayProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleDownloadTranscript = () => {
    const transcript = messages.map(msg => {
      const timestamp = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : 'Unknown';
      const sender = msg.type === 'user' ? 'User' : 'AI Agent';
      return `[${timestamp}] ${sender}: ${msg.content}`;
    }).join('\n');

    const blob = new Blob([transcript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kyc-session-transcript-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatTime = (timestamp: Date | null) => {
    if (!timestamp) return 'Unknown';
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="bg-card rounded-lg shadow-lg border border-border p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Conversation Transcript</h3>
        <Button 
          variant="ghost" 
          size="sm"
          onClick={handleDownloadTranscript}
          data-testid="button-download-transcript"
        >
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
          </svg>
          Export
        </Button>
      </div>
      
      <ScrollArea className="h-[400px]" data-testid="transcript-scroll-area">
        <div ref={scrollRef} className="space-y-3 pr-4">
          {messages.map((message) => (
            <div key={message.id} className="flex items-start space-x-2" data-testid={`message-${message.id}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                message.type === 'user' 
                  ? 'bg-blue-100' 
                  : 'bg-gradient-to-r from-primary to-accent'
              }`}>
                <span className={`text-xs font-semibold ${
                  message.type === 'user' 
                    ? 'text-blue-600' 
                    : 'text-primary-foreground'
                }`}>
                  {message.type === 'user' ? 'U' : 'AI'}
                </span>
              </div>
              <div className="flex-1">
                <div className="text-xs text-muted-foreground" data-testid={`timestamp-${message.id}`}>
                  {formatTime(message.timestamp)}
                  {message.isVoice && (
                    <span className="ml-2 inline-flex items-center">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
                      </svg>
                    </span>
                  )}
                </div>
                <p className="text-sm" data-testid={`content-${message.id}`}>{message.content}</p>
              </div>
            </div>
          ))}

          {/* Live transcription indicator */}
          {isLiveTranscribing && (
            <div className="flex items-center space-x-2 text-muted-foreground text-sm" data-testid="live-transcription-indicator">
              <div className="w-2 h-2 bg-green-500 rounded-full recording-pulse"></div>
              <span>Live transcription active</span>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
