// src/hooks/useSpeechRecognition.ts
import { useCallback, useEffect, useRef, useState } from 'react';

type Options = {
  language?: string;               // e.g., 'en-US', 'hi-IN'
  onSpeechStart?: () => void;      // barge-in hook (cancel TTS)
  autoRestart?: boolean;           // for conversation mode
};

type SpeechState = {
  isListening: boolean;
  partialTranscript: string;       // interim transcript
  finalTranscript: string;         // latest final chunk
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
  const [partialTranscript, setPartialTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const pendingRestartRef = useRef(false);
  const firstResultHeardRef = useRef(false);

  // create instance lazily
  const ensureRecognition = useCallback(() => {
    if (!supports) return null;
    if (!recognitionRef.current) {
      const r = new SpeechRecognition();
      r.continuous = true;            // stay open for conversational mode
      r.interimResults = true;        // get partials
      r.maxAlternatives = 1;
      recognitionRef.current = r;
    }
    return recognitionRef.current;
  }, [supports]);

  // Apply language updates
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
      setIsListening(true);
      setPartialTranscript('');
      setFinalTranscript('');
      firstResultHeardRef.current = false;

      // Wire events fresh each start to avoid duplicated handlers
      r.onstart = () => {
        // notify TTS to cancel → barge-in
        onSpeechStart?.();
      };
      r.onresult = (ev: any) => {
        let interim = '';
        let final = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i];
          if (res.isFinal) final += res[0].transcript;
          else interim += res[0].transcript;
        }
        if (!firstResultHeardRef.current && (interim || final)) {
          firstResultHeardRef.current = true;
        }
        if (interim) setPartialTranscript(interim);
        if (final) {
          // push only the latest final chunk (caller decides how to use it)
          setFinalTranscript(final.trim());
          setPartialTranscript('');
        }
      };
      r.onerror = (ev: any) => {
        const name = ev.error || 'unknown';
        setError(name);
        setIsListening(false);

        // no-speech & network hiccups → restart if in auto mode
        if (autoRestart && (name === 'no-speech' || name === 'network' || name === 'aborted')) {
          pendingRestartRef.current = true;
          setTimeout(() => {
            pendingRestartRef.current = false;
            startListening();
          }, 200); // quick re-arm for “always on” feel
        }
      };
      r.onend = () => {
        setIsListening(false);
        if (autoRestart && !pendingRestartRef.current) {
          // If the user didn’t say anything but wants conversation mode, keep re-listening
          setTimeout(() => {
            if (!isListening) startListening();
          }, 150);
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
        try { r.stop(); } catch {}
      }
    };
  }, []);

  return {
    isListening,
    partialTranscript,
    finalTranscript,
    error,
    browserSupportsSpeechRecognition: supports,
    startListening,
    stopListening,
  };
};
