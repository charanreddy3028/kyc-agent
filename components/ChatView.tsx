import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { ChatMessage, SessionState, AvatarState, Persona } from '../types';
import { MessageAuthor } from '../types';
import { SendIcon, BookOpenIcon, MicrophoneIcon, SpeakerOnIcon, SpeakerOffIcon, SparklesIcon, ChevronDownIcon } from './Icons';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { PERSONA_MAP } from '../services/voiceAgentService';

interface ChatViewProps {
  messages: ChatMessage[];
  isLoading: boolean;
  isTtsEnabled: boolean;
  browserSupportsSpeechSynthesis: boolean;
  conversationMode: boolean;
  startListeningTrigger: number;
  session: SessionState;
  avatarState: AvatarState;
  onSpeechStart: () => void;
  onSubmit: (prompt: string) => void;
  onClear: () => void;
  onEndSession: () => void;
  onStateChange: <K extends keyof SessionState>(key: K, value: SessionState[K]) => void;
  onTtsToggle: () => void;
  onConversationModeToggle: () => void;
}

export const ChatView: React.FC<ChatViewProps> = ({ 
    messages, 
    isLoading, 
    isTtsEnabled,
    browserSupportsSpeechSynthesis,
    conversationMode,
    startListeningTrigger,
    session,
    avatarState,
    onSpeechStart,
    onSubmit, 
    onClear, 
    onEndSession, 
    onStateChange,
    onTtsToggle,
    onConversationModeToggle,
}) => {
  const [prompt, setPrompt] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const lastHandledTriggerRef = useRef(0);
  
  const { isListening, transcript, error: speechError, startListening, stopListening, browserSupportsSpeechRecognition } = useSpeechRecognition({ onSpeechStart, language: session.language });
  const [micStatusMessage, setMicStatusMessage] = useState<string | null>(null);
  const micRetryCountRef = useRef(0);
  const MAX_MIC_RETRIES = 2;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim()) return;
    onSubmit(prompt);
    setPrompt('');
    micRetryCountRef.current = 0;
  };

  useEffect(() => {
    if (transcript) {
        setPrompt(transcript);
        if (micStatusMessage) setMicStatusMessage(null);
    }
  }, [transcript, micStatusMessage]);

  const handleVoiceButtonClick = useCallback(() => {
    if (micStatusMessage) setMicStatusMessage(null);
    micRetryCountRef.current = 0;
    if (isListening) {
      stopListening();
    } else {
      setPrompt('');
      startListening();
    }
  }, [isListening, micStatusMessage, startListening, stopListening]);

  useEffect(() => {
    if (!speechError) return;
    
    if (speechError === 'no-speech') {
      if (conversationMode && micRetryCountRef.current < MAX_MIC_RETRIES) {
        micRetryCountRef.current += 1;
        const timer = setTimeout(startListening, 250);
        return () => clearTimeout(timer);
      } else {
        setMicStatusMessage(conversationMode ? "I'm ready when you are. Click the mic to speak." : "I didn't hear anything. Try again.");
      }
    } else if (speechError === 'not-allowed' || speechError === 'service-not-allowed') {
      setMicStatusMessage("Microphone access denied. Check browser permissions.");
    } else if (speechError === 'start-failed') {
      setMicStatusMessage("Microphone failed to start. Please try again.");
    } else {
      setMicStatusMessage("A microphone error occurred.");
    }
  }, [speechError, conversationMode, startListening]);

  useEffect(() => {
    if (!isListening && transcript) {
        onSubmit(transcript);
        setPrompt('');
        micRetryCountRef.current = 0;
    }
  }, [isListening, transcript, onSubmit]);
  
  useEffect(() => {
    // Only fire when the trigger prop increments, not on every re-render from isListening changing.
    if (startListeningTrigger > lastHandledTriggerRef.current && !isListening) {
      lastHandledTriggerRef.current = startListeningTrigger;
      handleVoiceButtonClick();
    }
  }, [startListeningTrigger, isListening, handleVoiceButtonClick]);

  const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value);
    micRetryCountRef.current = 0;
    if (micStatusMessage) setMicStatusMessage(null);
  };
  
  const getAgentStatusText = () => {
    switch(avatarState) {
        case 'thinking': return 'Agent is thinking...';
        case 'speaking': return 'Agent is speaking...';
        default: return 'Agent is responding...';
    }
  };

  let placeholderText = "Type your message or use the microphone...";
  if (isListening) {
    placeholderText = "Listening...";
  } else if (micStatusMessage) {
    placeholderText = micStatusMessage;
  } else if (conversationMode) {
    placeholderText = "Conversation mode is on. I'm ready when you are."
  }

  return (
    <div className="w-full max-w-4xl h-[90vh] flex flex-col bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg shadow-2xl shadow-blue-500/10">
      <div className="p-4 border-b border-gray-700 flex justify-between items-center flex-wrap gap-2">
        <h2 className="text-xl font-bold">KYC Agent Session</h2>
        
        <div className="flex items-center gap-2 flex-wrap">
             <div className="relative">
                <select
                    value={session.persona}
                    onChange={(e) => onStateChange('persona', e.target.value as Persona)}
                    className="bg-gray-700 rounded-md py-2 pl-3 pr-8 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    aria-label="Select persona"
                >
                    {Object.keys(PERSONA_MAP).map(persona => (
                        <option key={persona} value={persona}>{persona.replace(/ \(.+\)/, '')}</option>
                    ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
                    <ChevronDownIcon className="w-4 h-4" />
                </div>
            </div>
            <div className="relative">
                <select
                    value={session.language}
                    onChange={(e) => onStateChange('language', e.target.value)}
                    className="bg-gray-700 rounded-md py-2 pl-3 pr-8 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    aria-label="Select language"
                >
                    <option value="en-US">English</option>
                    <option value="es-ES">Español</option>
                    <option value="fr-FR">Français</option>
                    <option value="de-DE">Deutsch</option>
                    <option value="ja-JP">日本語</option>
                    <option value="hi-IN">हिन्दी</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
                    <ChevronDownIcon className="w-4 h-4" />
                </div>
            </div>
            {browserSupportsSpeechRecognition && (
                <button
                    onClick={onConversationModeToggle}
                    className={`p-2 rounded-full transition-colors ${conversationMode ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'}`}
                    aria-label={conversationMode ? 'Disable conversation mode' : 'Enable conversation mode'}
                    title={conversationMode ? 'Disable conversation mode' : 'Enable conversation mode'}
                >
                    <SparklesIcon className="w-5 h-5" />
                </button>
            )}
            {browserSupportsSpeechSynthesis && (
                <button 
                    onClick={onTtsToggle} 
                    className="p-2 bg-gray-700 rounded-full hover:bg-gray-600 transition"
                    aria-label={isTtsEnabled ? 'Disable voice output' : 'Enable voice output'}
                    title={isTtsEnabled ? 'Disable voice output' : 'Enable voice output'}
                >
                    {isTtsEnabled ? <SpeakerOnIcon className="w-5 h-5" /> : <SpeakerOffIcon className="w-5 h-5 text-gray-400" />}
                </button>
            )}
          <button onClick={onClear} className="px-3 py-1 text-sm bg-gray-700 rounded-md hover:bg-gray-600 transition">Clear</button>
          <button onClick={onEndSession} className="px-3 py-1 text-sm bg-red-600 rounded-md hover:bg-red-500 transition">End Session</button>
        </div>
      </div>

      <div className="flex-1 p-6 overflow-y-auto space-y-6">
        {messages.map((msg, index) => (
          <div key={index} className={`flex items-start gap-4 ${msg.author === MessageAuthor.USER ? 'justify-end' : ''}`}>
            {msg.author === MessageAuthor.AGENT && (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex-shrink-0"></div>
            )}
            <div className={`max-w-md lg:max-w-2xl`}>
              <div className={`px-5 py-3 rounded-2xl ${msg.author === MessageAuthor.USER ? 'bg-blue-600 rounded-br-none' : 'bg-gray-700 rounded-bl-none'}`}>
                <p className="text-white whitespace-pre-wrap">{msg.text}</p>
                 {msg.author === MessageAuthor.USER && msg.image && (
                  <div className="mt-2 p-2 bg-blue-500/50 rounded-lg">
                      <img src={msg.image} alt="Screen capture" className="max-w-full h-auto rounded-md border-2 border-blue-400" style={{ maxHeight: '150px' }} />
                      <p className="text-xs text-blue-200 mt-1 text-center">Attached snapshot</p>
                  </div>
                )}
              </div>
              {msg.author === MessageAuthor.AGENT && msg.groundingChunks && msg.groundingChunks.length > 0 && (
                <div className="mt-2 px-2 py-1 text-xs text-gray-400">
                  <div className="flex items-center gap-2 mb-1">
                    <BookOpenIcon className="w-4 h-4" />
                    <span className="font-semibold">Sources:</span>
                  </div>
                  <ul className="list-disc list-inside space-y-1">
                    {msg.groundingChunks.map((chunk, i) => (
                      chunk.web?.uri && (
                        <li key={i}>
                          <a href={chunk.web.uri} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                            {chunk.web.title || chunk.web.uri}
                          </a>
                        </li>
                      )
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      
      <div className="p-4 border-t border-gray-700">
        {isLoading && (
            <div className="text-sm text-gray-400 mb-2 flex items-center">
                <div className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></div>
                {getAgentStatusText()}
            </div>
        )}
        <form onSubmit={handleSubmit} className="flex items-center gap-3">
          <textarea
            value={prompt}
            onChange={handlePromptChange}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder={placeholderText}
            rows={1}
            className="flex-1 bg-gray-700 border border-gray-600 rounded-lg p-3 resize-none focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
            disabled={isLoading || isListening}
          />
          {browserSupportsSpeechRecognition && (
            <button 
                type="button" 
                onClick={handleVoiceButtonClick}
                className={`p-3 rounded-lg transition ${isListening ? 'bg-red-600 animate-pulse' : 'bg-gray-600 hover:bg-gray-500'}`}
                disabled={isLoading}
                aria-label={isListening ? 'Stop listening' : 'Start listening'}
            >
                <MicrophoneIcon className="w-6 h-6" />
            </button>
          )}
          <button type="submit" className="bg-blue-600 p-3 rounded-lg hover:bg-blue-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition" disabled={isLoading || !prompt.trim()}>
            <SendIcon className="w-6 h-6" />
          </button>
        </form>
      </div>
    </div>
  );
};