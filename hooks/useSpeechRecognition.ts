// src/hooks/useSpeechRecognition.ts
import { useCallback, useEffect, useRef, useState } from 'react';

type Options = {
  language?: string;               // e.g., 'en-US', 'hi-IN'
  onSpeechStart?: () => void;      // barge-in hook (cancel TTS)
  autoRestart?: boolean;           // for conversation mode
};

type SpeechState = {
  isListening: boolean;
  transcript: string;              // latest final transcript
  error: string | null;
  browserSupportsSpeechRecognition: boolean;
  startListening: () => void;
  stopListening: () => void;
};

export const useSpeechRecognition = ({
  language = 'en-US',
  onSpeechStart,
  autoRestart = false,
}: Options = {}): SpeechState => {
  const SpeechRecognition: any =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

  const supports = !!SpeechRecognition;

  const recognitionRef = useRef<any | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const pendingRestartRef = useRef(false);

  const ensureRecognition = useCallback(() => {
    if (!supports) return null;
    if (!recognitionRef.current) {
      const r = new SpeechRecognition();
      r.continuous = true;
      r.interimResults = true;
      r.maxAlternatives = 1;
      recognitionRef.current = r;
    }
    return recognitionRef.current;
  }, [supports]);

  // Update language dynamically
  useEffect(() => {
    const r = ensureRecognition();
    if (r) r.lang = language;
  }, [language, ensureRecognition]);

  const startListening = useCallback(() => {
    if (!supports) return;
    const r = ensureRecognition();
    if (!r) return;

    try {
      setError(null);
      setTranscript('');

      // Rebind events fresh
      r.onstart = () => {
        setIsListening(true);
        onSpeechStart?.(); // cancel TTS immediately if user starts speaking
      };

      r.onresult = (ev: any) => {
        let finalChunk = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i];
          if (res.isFinal) {
            const txt = res[0].transcript.trim();
            // Ignore noise / junk
            if (txt.length > 2) finalChunk += txt + ' ';
          }
        }
        if (finalChunk) {
          setTranscript(finalChunk.trim());
        }
      };

      r.onerror = (ev: any) => {
        const name = ev.error || 'unknown';
        setError(name);
        setIsListening(false);

        if (
          autoRestart &&
          (name === 'no-speech' || name === 'network' || name === 'aborted')
        ) {
          pendingRestartRef.current = true;
          setTimeout(() => {
            pendingRestartRef.current = false;
            startListening();
          }, 250);
        }
      };

      r.onend = () => {
        setIsListening(false);
        if (autoRestart && !pendingRestartRef.current) {
          setTimeout(() => {
            if (!isListening) startListening();
          }, 300);
        }
      };

      r.start();
    } catch (e: any) {
      setError(e?.name || 'start-failed');
      setIsListening(false);
    }
  }, [supports, ensureRecognition, autoRestart, isListening, onSpeechStart]);

  const stopListening = useCallback(() => {
    const r = recognitionRef.current;
    if (r) {
      try {
        r.onresult = null;
        r.onend = null;
        r.onerror = null;
        r.onstart = null;
        r.stop();
      } catch {}
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      const r = recognitionRef.current;
      if (r) {
        try {
          r.stop();
        } catch {}
      }
    };
  }, []);

  return {
    isListening,
    transcript,
    error,
    browserSupportsSpeechRecognition: supports,
    startListening,
    stopListening,
  };
};
