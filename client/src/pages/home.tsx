import { useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
        title: "Error",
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
      toast({
        title: "Session Created",
        description: `Session ${session.id} has been created successfully`,
      });
      
      setLocation(`/session/${session.id}`);
    } catch (error) {
      console.error('Failed to create session:', error);
      toast({
        title: "Error",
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <Card className="shadow-lg">
          <CardHeader className="text-center">
            <div className="flex items-center justify-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-gradient-to-r from-primary to-accent rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-primary-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-foreground">KYC Agent</h1>
            </div>
            <CardTitle className="text-lg">AI-Powered KYC Guidance</CardTitle>
            <p className="text-muted-foreground text-sm">
              Get real-time assistance with your KYC form completion
            </p>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">Start New Session</h3>
              <div className="space-y-3">
                <Input
                  type="text"
                  placeholder="Enter your name"
                  value={learnerName}
                  onChange={(e) => setLearnerName(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && createSession()}
                  data-testid="input-learner-name"
                />
                <Button 
                  className="w-full"
                  onClick={createSession}
                  disabled={isCreating || !learnerName.trim()}
                  data-testid="button-create-session"
                >
                  {isCreating ? 'Creating...' : 'Start KYC Guidance Session'}
                </Button>
              </div>
            </div>

            <div className="text-center">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-3 bg-card text-muted-foreground">or</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-foreground">Join Existing Session</h3>
              <Button 
                variant="outline"
                className="w-full"
                onClick={joinExistingSession}
                data-testid="button-join-session"
              >
                Join with Session ID
              </Button>
            </div>

            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <h4 className="font-medium text-foreground text-sm">What you'll get:</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li className="flex items-center space-x-2">
                  <div className="w-1 h-1 bg-primary rounded-full"></div>
                  <span>Real-time screen sharing assistance</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div className="w-1 h-1 bg-primary rounded-full"></div>
                  <span>Voice and text interaction</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div className="w-1 h-1 bg-primary rounded-full"></div>
                  <span>AI-powered form guidance</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div className="w-1 h-1 bg-primary rounded-full"></div>
                  <span>PRE escalation when needed</span>
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
