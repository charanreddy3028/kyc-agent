import { useState, useCallback, useRef } from 'react';

export function useScreenShare() {
  const [isSharing, setIsSharing] = useState(false);
  const [shareMode, setShareMode] = useState<'screen' | 'window' | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startScreenShare = useCallback(async (mode: 'screen' | 'window' = 'screen') => {
    try {
      const constraints: MediaStreamConstraints = {
        video: true,
        audio: true
      };

      const stream = await navigator.mediaDevices.getDisplayMedia(constraints);
      streamRef.current = stream;
      setIsSharing(true);
      setShareMode(mode);

      // Handle stream ending
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        stopScreenShare();
      });

      return stream;
    } catch (error) {
      console.error('Error starting screen share:', error);
      throw error;
    }
  }, []);

  const stopScreenShare = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsSharing(false);
    setShareMode(null);
  }, []);

  const captureScreenshot = useCallback((): Promise<string | null> => {
    return new Promise((resolve) => {
      if (!streamRef.current) {
        resolve(null);
        return;
      }

      const video = document.createElement('video');
      video.srcObject = streamRef.current;
      video.play();

      video.onloadedmetadata = () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        
        if (ctx) {
          ctx.drawImage(video, 0, 0);
          const screenshot = canvas.toDataURL('image/jpeg', 0.8);
          resolve(screenshot);
        } else {
          resolve(null);
        }
      };
    });
  }, []);

  return {
    isSharing,
    shareMode,
    startScreenShare,
    stopScreenShare,
    captureScreenshot,
    stream: streamRef.current
  };
}
