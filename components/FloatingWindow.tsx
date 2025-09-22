
import React, { useRef, useEffect } from 'react';
import { useDraggable } from '../hooks/useDraggable';
import { CloseIcon, ScreenShareIcon, VideoIcon } from './Icons';

interface FloatingWindowProps {
  stream: MediaStream;
  mode: 'VIDEO' | 'SCREEN_SHARE' | null;
  onClose: () => void;
}

export const FloatingWindow: React.FC<FloatingWindowProps> = ({ stream, mode, onClose }) => {
  const windowRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { transform } = useDraggable(windowRef);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div
      ref={windowRef}
      className="fixed top-0 left-0 w-96 min-w-[300px] min-h-[200px] bg-gray-800/80 backdrop-blur-lg border border-gray-600 rounded-lg shadow-2xl flex flex-col overflow-hidden resize z-50"
      style={{ transform }}
    >
      <header className="drag-handle p-2 flex items-center justify-between bg-gray-900/70 cursor-move">
        <div className="flex items-center text-sm font-semibold text-gray-300">
            {mode === 'VIDEO' ? <VideoIcon className="w-4 h-4 mr-2" /> : <ScreenShareIcon className="w-4 h-4 mr-2" />}
            <span>{mode === 'VIDEO' ? 'Video Feed' : 'Screen Share'}</span>
        </div>
        <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-700">
          <CloseIcon className="w-4 h-4 text-gray-400" />
        </button>
      </header>

      <div className="flex-1 bg-black">
        <video ref={videoRef} autoPlay muted className="w-full h-full object-contain" />
      </div>
      
      <footer className="p-2 bg-gray-900/70 flex items-center justify-center">
        <p className="text-xs text-gray-400">Your {mode === 'VIDEO' ? 'camera is' : 'screen is'} being shared.</p>
      </footer>
    </div>
  );
};
