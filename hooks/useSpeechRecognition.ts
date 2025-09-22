import { useState, useEffect, useRef, useCallback } from 'react';

// Attempt to get the SpeechRecognition object, which is prefixed in some browsers.
// FIX: Cast window to `any` to access vendor-prefixed properties not in standard TS types.
const SpeechRecognition =
  (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

const browserSupportsSpeechRecognition = !!SpeechRecognition;

export const useSpeechRecognition = ({ onSpeechStart, language = 'en-US' }: { onSpeechStart?: () => void; language?: string } = {}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  // FIX: Use `any` for the ref type. The `SpeechRecognition` constant above is a value, not a type,
  // causing a name collision. `any` is a pragmatic fix for this non-standard API.
  const recognitionRef = useRef<any | null>(null);

  useEffect(() => {
    if (!browserSupportsSpeechRecognition) {
      console.warn("Speech recognition not supported by this browser.");
      return;
    }

    // Stop any existing recognition instance before creating a new one
    if (recognitionRef.current) {
        recognitionRef.current.stop();
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false; // Stop listening automatically after a pause in speech.
    recognition.interimResults = true; // Get results as they are recognized
    recognition.lang = language;

    recognition.onresult = (event: any) => {
      // Combine all results from this event into one transcript.
      // With continuous=false, we get everything for a single utterance at once.
      const fullTranscript = Array.from(event.results)
        .map((result: any) => result[0].transcript)
        .join('');
      
      if (fullTranscript) {
          setTranscript(fullTranscript);
      }
    };
    
    recognition.onaudiostart = () => {
      if (onSpeechStart) {
        onSpeechStart();
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onerror = (event: any) => {
        if (event.error === 'no-speech') {
          console.warn('Speech recognition: no speech detected.');
        } else {
          console.error("Speech recognition error:", event.error);
        }
        setError(event.error);
        setIsListening(false);
    };

    recognitionRef.current = recognition;

    // Cleanup function
    return () => {
      recognitionRef.current?.stop();
    };
  }, [onSpeechStart, language]);

  const startListening = useCallback(() => {
    if (recognitionRef.current && !isListening) {
      setTranscript(''); // Reset transcript
      setError(null);
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        // This error can be thrown if recognition is already starting, which can happen
        // with rapid retries in conversation mode. We'll catch it to prevent a crash.
        if (err instanceof DOMException && err.name === 'InvalidStateError') {
          console.warn('Speech recognition start called in an invalid state.');
          // This is a transient error, so we don't need to show a message to the user.
        } else {
          console.error("Speech recognition could not be started:", err);
          setError('start-failed');
          setIsListening(false);
        }
      }
    }
  }, [isListening]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  }, [isListening]);

  return {
    isListening,
    transcript,
    error,
    startListening,
    stopListening,
    browserSupportsSpeechRecognition,
  };
};