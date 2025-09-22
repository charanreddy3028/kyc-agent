import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import type { Session } from '@shared/schema';

interface SessionControlsProps {
  session: Session | null;
  onEscalate?: () => void;
  onEndSession?: () => void;
}

export default function SessionControls({ session, onEscalate, onEndSession }: SessionControlsProps) {
  const [duration, setDuration] = useState(0);
  const [questionCount, setQuestionCount] = useState(0);
  const [contextCaptures, setContextCaptures] = useState(0);

  useEffect(() => {
    if (!session?.createdAt) return;

    const interval = setInterval(() => {
      const startTime = session.createdAt ? new Date(session.createdAt).getTime() : Date.now();
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      setDuration(elapsed);
    }, 1000);

    return () => clearInterval(interval);
  }, [session?.createdAt]);

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-card rounded-lg shadow-lg border border-border p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">Session Controls</h3>
      
      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Session Duration:</span>
          <span className="font-medium" data-testid="text-session-duration">
            {formatDuration(duration)}
          </span>
        </div>
        
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Questions Asked:</span>
          <span className="font-medium" data-testid="text-question-count">
            {questionCount}
          </span>
        </div>
        
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Context Captures:</span>
          <span className="font-medium" data-testid="text-context-captures">
            {contextCaptures}
          </span>
        </div>
        
        <hr className="border-border my-4" />
        
        <Button 
          className="w-full bg-yellow-500 text-white hover:bg-yellow-600"
          onClick={onEscalate}
          data-testid="button-escalate-to-pre"
        >
          Escalate to PRE Specialist
        </Button>
        
        <Button 
          variant="destructive"
          className="w-full"
          onClick={onEndSession}
          data-testid="button-end-session"
        >
          End Session
        </Button>
      </div>
    </div>
  );
}
