import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { useScreenShare } from '@/hooks/use-screen-share';

interface ScreenShareProps {
  onScreenshot?: (screenshot: string) => void;
}

export default function ScreenShare({ onScreenshot }: ScreenShareProps) {
  const { isSharing, shareMode, startScreenShare, stopScreenShare, captureScreenshot, stream } = useScreenShare();
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const handleStartShare = async (mode: 'screen' | 'window') => {
    try {
      await startScreenShare(mode);
    } catch (error) {
      console.error('Failed to start screen share:', error);
    }
  };

  const handleCaptureScreenshot = async () => {
    const screenshot = await captureScreenshot();
    if (screenshot && onScreenshot) {
      onScreenshot(screenshot);
    }
  };

  return (
    <div className="bg-card rounded-lg shadow-lg border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Screen Share</h2>
          {isSharing && (
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <span className="w-2 h-2 bg-green-500 rounded-full screen-share-indicator"></span>
                <span>Sharing Active</span>
              </div>
              <Button 
                variant="destructive" 
                size="sm"
                onClick={stopScreenShare}
                data-testid="button-stop-screen-share"
              >
                Stop Sharing
              </Button>
            </div>
          )}
        </div>
      </div>
      
      <div className="relative bg-gray-900 h-[400px] lg:h-[500px] flex items-center justify-center">
        {isSharing && stream ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              muted
              className="w-full h-full object-contain"
              data-testid="video-screen-share"
            />
            
            {/* Screen share controls overlay */}
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/80 backdrop-blur-sm rounded-lg px-4 py-2 flex items-center space-x-3">
              <button 
                className="p-2 text-white hover:text-primary transition-colors"
                onClick={stopScreenShare}
                data-testid="button-toggle-screen-share"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
                </svg>
              </button>
              <span className="text-white text-sm">
                Screen: {shareMode === 'window' ? 'Browser Window' : 'Full Screen'}
              </span>
              <button 
                className="p-2 text-white hover:text-primary transition-colors"
                onClick={handleCaptureScreenshot}
                data-testid="button-capture-screenshot"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path>
                </svg>
              </button>
            </div>

            {/* 10-second context capture indicator */}
            <div className="absolute top-4 right-4 bg-accent/90 backdrop-blur-sm text-accent-foreground px-3 py-1 rounded-full text-sm flex items-center space-x-2">
              <div className="w-2 h-2 bg-white rounded-full recording-pulse"></div>
              <span>Context Active</span>
            </div>
          </>
        ) : (
          /* Screen Share Setup */
          <div className="p-8 text-center">
            <div className="max-w-md mx-auto">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Share Your Screen</h3>
              <p className="text-muted-foreground mb-6">Share your KYC form so the AI agent can provide better assistance</p>
              
              <div className="space-y-3">
                <Button 
                  className="w-full"
                  onClick={() => handleStartShare('screen')}
                  data-testid="button-start-screen-share"
                >
                  Share Entire Screen
                </Button>
                <Button 
                  variant="secondary"
                  className="w-full"
                  onClick={() => handleStartShare('window')}
                  data-testid="button-start-window-share"
                >
                  Share Browser Window
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
