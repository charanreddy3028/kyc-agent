// src/hooks/useWebRTC.ts
import { useState, useCallback, useRef } from 'react';

type StreamType = 'VIDEO' | 'SCREEN_SHARE' | null;
type StreamResult = { success: boolean; error?: 'permission-denied' | 'generic' };

export const useWebRTC = () => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [activeStreamType, setActiveStreamType] = useState<StreamType>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const attachEndHandlers = (mediaStream: MediaStream) => {
    mediaStream.getTracks().forEach(track => {
      track.onended = () => stopStream();
    });
    (mediaStream as any).oninactive = () => stopStream();
  };

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      setStream(null);
      setActiveStreamType(null);
    }
  }, []);

  const startVideoStream = useCallback(async (): Promise<StreamResult> => {
    stopStream();
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      attachEndHandlers(mediaStream);
      streamRef.current = mediaStream;
      setStream(mediaStream);
      setActiveStreamType('VIDEO');
      return { success: true };
    } catch (err: any) {
      console.error("Error accessing camera:", err);
      if (err?.name === 'NotAllowedError') return { success: false, error: 'permission-denied' };
      return { success: false, error: 'generic' };
    }
  }, [stopStream]);

  const startScreenShareStream = useCallback(async (): Promise<StreamResult> => {
    stopStream();
    try {
      const mediaStream = await (navigator.mediaDevices as any).getDisplayMedia({ video: true, audio: true });
      attachEndHandlers(mediaStream);
      streamRef.current = mediaStream;
      setStream(mediaStream);
      setActiveStreamType('SCREEN_SHARE');
      return { success: true };
    } catch (err: any) {
      console.error("Error accessing screen share:", err);
      if (err?.name === 'NotAllowedError') return { success: false, error: 'permission-denied' };
      return { success: false, error: 'generic' };
    }
  }, [stopStream]);

  return { stream, activeStreamType, startVideoStream, startScreenShareStream, stopStream };
};
