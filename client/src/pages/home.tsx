import { useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

export default function Home() {
  const [, setLocation] = useLocation();
  const [learnerName, setLearnerName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();

  const createSession = async () => {
    if (!learnerName.trim()) {
      toast({
        title: "Name Required",
        description: "Please enter your name to start a session",
        variant: "destructive"
      });
      return;
    }

    setIsCreating(true);
    try {
      const response = await apiRequest('POST', '/api/sessions', {
        learnerId: `learner_${Date.now()}`,
        learnerName: learnerName.trim(),
        status: 'active'
      });

      const session = await response.json();
      setLocation(`/session/${session.id}`);
    } catch (error) {
      console.error('Failed to create session:', error);
      toast({
        title: "Connection Error",
        description: "Failed to create session. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsCreating(false);
    }
  };

  const joinExistingSession = () => {
    const sessionId = prompt('Enter Session ID:');
    if (sessionId) {
      setLocation(`/session/${sessionId}`);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-full max-w-md mx-auto px-6">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-r from-primary to-accent rounded-2xl flex items-center justify-center shadow-lg">
              <svg className="w-8 h-8 text-primary-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">KYC Agent</h1>
          <p className="text-muted-foreground text-lg">
            AI-powered guidance for your KYC completion
          </p>
        </div>

        {/* Main Form */}
        <div className="space-y-6">
          
          {/* Name Input */}
          <div className="space-y-2">
            <label htmlFor="learner-name" className="text-sm font-medium text-foreground">
              Your Name
            </label>
            <Input
              id="learner-name"
              type="text"
              placeholder="Enter your full name"
              value={learnerName}
              onChange={(e) => setLearnerName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && createSession()}
              className="h-12 text-base"
              data-testid="input-learner-name"
              autoFocus
            />
          </div>

          {/* Start Session Button */}
          <Button 
            className="w-full h-12 text-base font-medium"
            onClick={createSession}
            disabled={isCreating || !learnerName.trim()}
            data-testid="button-create-session"
          >
            {isCreating ? (
              <>
                <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2"></div>
                Creating Session...
              </>
            ) : (
              'Start KYC Guidance Session'
            )}
          </Button>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-background text-muted-foreground">or</span>
            </div>
          </div>

          {/* Join Existing Session */}
          <Button 
            variant="outline"
            className="w-full h-12 text-base"
            onClick={joinExistingSession}
            data-testid="button-join-session"
          >
            Join Existing Session
          </Button>
        </div>

        {/* Features */}
        <div className="mt-12 space-y-4">
          <h3 className="text-sm font-semibold text-foreground text-center">
            What you'll get:
          </h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center space-x-3 p-3 rounded-lg bg-muted/30">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
                </svg>
              </div>
              <span className="text-muted-foreground">Screen sharing</span>
            </div>
            
            <div className="flex items-center space-x-3 p-3 rounded-lg bg-muted/30">
              <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
                </svg>
              </div>
              <span className="text-muted-foreground">Voice & text chat</span>
            </div>
            
            <div className="flex items-center space-x-3 p-3 rounded-lg bg-muted/30">
              <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
                </svg>
              </div>
              <span className="text-muted-foreground">AI guidance</span>
            </div>
            
            <div className="flex items-center space-x-3 p-3 rounded-lg bg-muted/30">
              <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <svg className="w-4 h-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z"></path>
                </svg>
              </div>
              <span className="text-muted-foreground">Expert escalation</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center">
          <p className="text-xs text-muted-foreground">
            Secure • Private • GDPR Compliant
          </p>
        </div>
      </div>
    </div>
  );
}