import { useState, useCallback, useEffect, useRef } from 'react';
import type { Persona } from '../types';

const browserSupportsSpeechSynthesis = 'speechSynthesis' in window;

// Example mapping, align with your TTS provider and available browser voices
const PERSONA_VOICE_MAP: Record<Persona, { nameFragment: RegExp, lang: string[] }> = {
    'Indian English Female (Neutral)': { nameFragment: /google us english/i, lang: ['en-US', 'en-GB'] }, // Fallback
    'Indian English Male (Deep)': { nameFragment: /google us english/i, lang: ['en-US', 'en-GB'] }, // Fallback
    'Hindi Female (Warm)': { nameFragment: /google हिन्दी/i, lang: ['hi-IN'] },
    'Telugu Male (Neutral)': { nameFragment: /telugu/i, lang: ['te-IN'] }, // Often not available
};


export const useTextToSpeech = ({ language = 'en-US', persona }: { language?: string, persona: Persona }) => {
  const [isTtsEnabled, setIsTtsEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    const getVoices = () => {
        const availableVoices = window.speechSynthesis.getVoices();
        if (availableVoices.length > 0) {
            setVoices(availableVoices);
        }
    };
    window.speechSynthesis.onvoiceschanged = getVoices;
    getVoices();
    return () => {
        window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);
  
  const cancelSpeech = useCallback(() => {
    if (browserSupportsSpeechSynthesis) {
      setIsSpeaking(false);
      window.speechSynthesis.cancel();
    }
  }, []);

  const speak = useCallback((text: string) => {
    if (!browserSupportsSpeechSynthesis || !isTtsEnabled || !text) {
      return;
    }
    // Cancel any ongoing speech before starting a new one.
    cancelSpeech();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;

    // Advanced voice selection based on persona
    if (voices.length > 0) {
        const personaConfig = PERSONA_VOICE_MAP[persona];
        let selectedVoice: SpeechSynthesisVoice | undefined;

        // 1. Try to find a voice that matches the persona's configured name and language
        if (personaConfig) {
            selectedVoice = voices.find(v => personaConfig.lang.includes(v.lang) && personaConfig.nameFragment.test(v.name));
        }

        // 2. Fallback: Find any voice for the target language
        if (!selectedVoice) {
            selectedVoice = voices.find(v => v.lang === language);
        }

        if (selectedVoice) {
            utterance.voice = selectedVoice;
        }
    }
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = (event) => {
      // The 'interrupted' error is expected when we cancel speech intentionally (e.g., barge-in).
      // We don't need to log it as a console error as it's part of normal operation.
      if (event.error !== 'interrupted') {
        console.error('Speech synthesis error:', event.error);
      }
      setIsSpeaking(false);
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);

  }, [isTtsEnabled, language, voices, persona, cancelSpeech]);

  const toggleTts = useCallback(() => {
    setIsTtsEnabled(prev => {
        const newState = !prev;
        if (!newState) {
            cancelSpeech();
        }
        return newState;
    });
  }, [cancelSpeech]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      cancelSpeech();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      cancelSpeech();
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [cancelSpeech]);

  return { isTtsEnabled, isSpeaking, toggleTts, speak, cancelSpeech, browserSupportsSpeechSynthesis };
};