// src/hooks/useTextToSpeech.ts
import { useState, useCallback, useEffect, useRef } from 'react';
import type { Persona } from '../types';

const browserSupportsSpeechSynthesis = 'speechSynthesis' in window;

const PERSONA_VOICE_MAP: Record<Persona, { nameFragment: RegExp; lang: string[]; rate?: number; pitch?: number }> = {
  'Indian English Female (Neutral)': { nameFragment: /google us english|english/i, lang: ['en-IN','en-US','en-GB'], rate: 1.02, pitch: 1.0 },
  'Indian English Male (Deep)':     { nameFragment: /english/i, lang: ['en-IN','en-US','en-GB'], rate: 0.98, pitch: 0.9 },
  'Hindi Female (Warm)':            { nameFragment: /हिन्दी|hindi|india/i, lang: ['hi-IN'], rate: 1.0, pitch: 1.05 },
  'Telugu Male (Neutral)':          { nameFragment: /telugu|india/i, lang: ['te-IN'], rate: 1.0, pitch: 1.0 },
};

const splitIntoSentences = (text: string) =>
  text
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);

export const useTextToSpeech = ({ language = 'en-US', persona }: { language?: string; persona: Persona }) => {
  const [isTtsEnabled, setIsTtsEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const queueRef = useRef<SpeechSynthesisUtterance[]>([]);

  const loadVoices = useCallback(() => {
    const v = window.speechSynthesis.getVoices();
    if (v.length > 0) setVoices(v);
  }, []);

  useEffect(() => {
    if (!browserSupportsSpeechSynthesis) return;
    window.speechSynthesis.onvoiceschanged = loadVoices;
    loadVoices();
    return () => { window.speechSynthesis.onvoiceschanged = null as any; };
  }, [loadVoices]);

  const cancelSpeech = useCallback(() => {
    if (!browserSupportsSpeechSynthesis) return;
    queueRef.current = [];
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  const pickVoice = useCallback(() => {
  if (!voices.length) return undefined;
  const cfg = PERSONA_VOICE_MAP[persona];
  let selected: SpeechSynthesisVoice | undefined;

  if (cfg) {
    // Best match: persona’s language + voice name fragment
    selected = voices.find(v => cfg.lang.includes(v.lang) && cfg.nameFragment.test(v.name));
    // Fallback: match by language only
    if (!selected) selected = voices.find(v => cfg.lang.includes(v.lang));
  }

  // Last fallback: match exact language or first available voice
  if (!selected) selected = voices.find(v => v.lang === language) || voices[0];

  return selected;
}, [voices, persona, language]);

  const speak = useCallback((text: string) => {
    if (!browserSupportsSpeechSynthesis || !isTtsEnabled || !text?.trim()) return;

    cancelSpeech(); // ensure clean start (= barge-in behavior)

    const selected = pickVoice();
    const cfg = PERSONA_VOICE_MAP[persona];

    const sentences = splitIntoSentences(text);
    if (sentences.length === 0) return;

    sentences.forEach((s, idx) => {
      const u = new SpeechSynthesisUtterance(s);
      u.lang = selected?.lang || language;
      if (selected) u.voice = selected;
      if (cfg?.rate) u.rate = cfg.rate;
      if (cfg?.pitch) u.pitch = cfg.pitch;

      u.onstart = () => { if (!isSpeaking) setIsSpeaking(true); };
      u.onend = () => {
        if (idx === sentences.length - 1) {
          setIsSpeaking(false);
        }
      };
      u.onerror = () => {
        if (idx === sentences.length - 1) setIsSpeaking(false);
      };
      queueRef.current.push(u);
    });

    // queue them → starts immediately, next begins when previous ends
    queueRef.current.forEach(u => window.speechSynthesis.speak(u));
  }, [isTtsEnabled, language, persona, pickVoice, cancelSpeech, isSpeaking]);

  const toggleTts = useCallback(() => {
    setIsTtsEnabled(prev => {
      const next = !prev;
      if (!next) cancelSpeech();
      return next;
    });
  }, [cancelSpeech]);

  useEffect(() => {
    const handleBeforeUnload = () => cancelSpeech();
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      cancelSpeech();
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [cancelSpeech]);

  return { isTtsEnabled, isSpeaking, toggleTts, speak, cancelSpeech, browserSupportsSpeechSynthesis };
};
