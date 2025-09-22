import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface TextChatProps {
  onMessage?: (text: string, isVoice: boolean) => void;
}

export default function TextChat({ onMessage }: TextChatProps) {
  const [message, setMessage] = useState('');

  const handleSendMessage = () => {
    if (message.trim() && onMessage) {
      onMessage(message.trim(), false);
      setMessage('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  return (
    <div className="bg-card rounded-lg shadow-lg border border-border p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">Text Chat</h3>
      
      <div className="space-y-3 mb-4">
        <div className="flex items-start space-x-3">
          <div className="w-8 h-8 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-primary-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
            </svg>
          </div>
          <div className="bg-muted px-4 py-2 rounded-lg flex-1">
            <p className="text-sm" data-testid="text-welcome-message">
              Hello! I'm your KYC guidance assistant. I can see your screen and help you fill out the form correctly. What would you like help with?
            </p>
          </div>
        </div>
      </div>

      <div className="flex space-x-2">
        <Input
          type="text"
          placeholder="Type your question here..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          className="flex-1"
          data-testid="input-chat-message"
        />
        <Button 
          onClick={handleSendMessage}
          disabled={!message.trim()}
          data-testid="button-send-message"
        >
          Send
        </Button>
      </div>
    </div>
  );
}
