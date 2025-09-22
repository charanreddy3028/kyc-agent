
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { LandingPage } from './components/LandingPage';
import { ChatView } from './components/ChatView';
import { FloatingWindow } from './components/FloatingWindow';
import { SessionSummaryModal } from './components/SessionSummaryModal';
import { useWebRTC } from './hooks/useWebRTC';
import { useTextToSpeech } from './hooks/useTextToSpeech';
import { parseDataUrl, generateSummaryForHistory } from './services/geminiService';
import { getAgentResponse, PERSONA_MAP } from './services/voiceAgentService';
import type { AppMode, ChatMessage, KycMode, GroundingChunk, AgentResponse, SessionState, Persona } from './types';
import { MessageAuthor, AvatarState } from './types';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>('LANDING');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { stream, startVideoStream, startScreenShareStream, stopStream, activeStreamType } = useWebRTC();
  
  // State for the new voice agent architecture
  const [session, setSession] = useState<SessionState>({
    stage: 'LEAD_CREATED',
    persona: 'Indian English Female (Neutral)',
    language: 'en-US',
    muted: false,
    screen_share: { active: false },
  });
  const [avatarState, setAvatarState] = useState<AvatarState>(AvatarState.LISTENING);
  
  const { isTtsEnabled, isSpeaking, toggleTts, speak, cancelSpeech, browserSupportsSpeechSynthesis } = useTextToSpeech({ language: session.language, persona: session.persona });
  
  // State for session summary and conversation mode
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [sessionSummary, setSessionSummary] = useState('');
  const [conversationMode, setConversationMode] = useState(false);
  const [startListeningTrigger, setStartListeningTrigger] = useState(0);
  const wasSpeakingRef = useRef(false);
  const listenTimeoutRef = useRef<number | null>(null);

  // Effect to trigger microphone when agent finishes speaking in conversation mode
  useEffect(() => {
    if (listenTimeoutRef.current) {
      clearTimeout(listenTimeoutRef.current);
    }
    if (wasSpeakingRef.current && !isSpeaking && conversationMode) {
        listenTimeoutRef.current = window.setTimeout(() => {
            setStartListeningTrigger(c => c + 1);
        }, 500);
    }
    wasSpeakingRef.current = isSpeaking;
    return () => {
        if (listenTimeoutRef.current) {
            clearTimeout(listenTimeoutRef.current);
        }
    };
  }, [isSpeaking, conversationMode]);
  
  // Sync screen share state
  useEffect(() => {
    setSession(s => ({ ...s, screen_share: { active: stream !== null } }));
  }, [stream]);

  const startTalk = useCallback(() => {
    setMode('TALK');
    setMessages([{ author: MessageAuthor.AGENT, text: "Hello! I am your KYC Agent. How can I assist you today?" }]);
  }, []);

  const handleMediaShare = useCallback(async (type: 'VIDEO' | 'SCREEN_SHARE') => {
    const result = type === 'VIDEO' ? await startVideoStream() : await startScreenShareStream();
    if (result.success) {
      setMode(type);
      if (messages.length === 0) {
        setMessages([{ author: MessageAuthor.AGENT, text: "Your media is being shared. How can I help you?" }]);
      }
    } else {
        const mediaType = type === 'VIDEO' ? 'camera and microphone' : 'screen share';
        let errorMessage = `Could not start ${mediaType}. Please try again.`;
        if (result.error === 'permission-denied') {
            errorMessage = `Could not start ${mediaType} because permission was denied. Please check your browser settings and allow access to continue.`;
        }
        setMode('TALK');
        setMessages(prev => {
            if (prev.length === 0) {
                return [{ author: MessageAuthor.AGENT, text: errorMessage }];
            }
            return [...prev, { author: MessageAuthor.AGENT, text: errorMessage }];
        });
    }
  }, [startScreenShareStream, startVideoStream, messages.length]);

  const endSession = useCallback(async () => {
    setIsLoading(true);
    const summary = await generateSummaryForHistory(messages);
    setSessionSummary(summary);
    setShowSummaryModal(true);
    setIsLoading(false);
  }, [messages]);

  const handleCloseSummaryModal = useCallback(() => {
    setShowSummaryModal(false);
    setSessionSummary('');
    stopStream();
    setMode('LANDING');
    setMessages([]);
    setIsLoading(false);
    // Reset session to default
    setSession({
      stage: 'LEAD_CREATED',
      persona: 'Indian English Female (Neutral)',
      language: 'en-US',
      muted: false,
      screen_share: { active: false },
    });
  }, [stopStream]);

  const handleClearChat = useCallback(() => {
    setMessages([{ author: MessageAuthor.AGENT, text: `Chat cleared. Mode is set to ${session.stage}. How can I help you now?` }]);
  }, [session.stage]);
  
  const handleStateChange = useCallback((key: keyof SessionState, value: any) => {
    setSession(prev => ({...prev, [key]: value}));
    if (key === 'language' || key === 'persona') {
        cancelSpeech(); // Stop any speech in the old language/voice
    }
    if (key === 'persona') {
        setMessages(prev => [...prev, { author: MessageAuthor.AGENT, text: `Voice changed to ${value}.` }]);
    }
    if (key === 'language') {
        const langName = new Intl.DisplayNames([value], { type: 'language' }).of(value) || value;
        setMessages(prev => [...prev, { author: MessageAuthor.AGENT, text: `Language switched to ${langName}.` }]);
    }
  }, [cancelSpeech]);

  const toggleConversationMode = useCallback(() => {
    setConversationMode(prev => !prev);
  }, []);

  const closeFloatingWindow = useCallback(() => {
    stopStream();
    if(mode === 'VIDEO' || mode === 'SCREEN_SHARE') {
        setMode('LANDING');
    }
  }, [mode, stopStream]);

  const captureFrame = (mediaStream: MediaStream): Promise<string> => {
      return new Promise((resolve, reject) => {
          const video = document.createElement('video');
          video.srcObject = mediaStream;
          video.muted = true;
          video.play().catch(reject);

          video.onloadedmetadata = () => {
              setTimeout(() => {
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    reject("Could not get canvas context");
                    return;
                }
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                video.srcObject = null;
                resolve(canvas.toDataURL('image/png'));
              }, 100);
          };
          video.onerror = (e) => reject(e);
      });
  };

  const handleSendMessage = useCallback(async (prompt: string) => {
    if (!prompt) return;

    let userMessage: ChatMessage = { author: MessageAuthor.USER, text: prompt };
    let imageBase64: string | undefined = undefined;

    if ((mode === 'SCREEN_SHARE' || mode === 'VIDEO') && stream) {
        try {
            imageBase64 = await captureFrame(stream);
            userMessage.image = imageBase64;
        } catch (error) {
            console.error("Failed to capture frame:", error);
        }
    }

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setAvatarState(AvatarState.THINKING);
    cancelSpeech();

    try {
        const imageInfo = imageBase64 ? parseDataUrl(imageBase64) : undefined;
        const response: AgentResponse = await getAgentResponse(prompt, session, imageInfo);

        // Update state from agent response
        setAvatarState(response.ui.avatar_state);
        setSession(response.session);
        
        // Handle actions
        if (response.actions && response.actions.length > 0) {
            for (const action of response.actions) {
                if (action.intent === 'SET_PERSONA' && action.args?.persona) {
                    handleStateChange('persona', action.args.persona);
                }
                 if (action.intent === 'SET_LANGUAGE' && action.args?.language) {
                    handleStateChange('language', action.args.language);
                }
            }
        }

        // Add agent message to chat
        const agentMessage: ChatMessage = { 
            author: MessageAuthor.AGENT, 
            text: response.say.text,
            // You can add grounding chunks here if the schema supports it
        };
        setMessages(prev => [...prev, agentMessage]);

        // Speak the response
        if (isTtsEnabled) {
            setAvatarState(AvatarState.SPEAKING);
            speak(response.say.text);
        } else {
            setAvatarState(AvatarState.LISTENING);
        }

    } catch (error) {
        console.error("Error processing agent response:", error);
        const errorMessage = "Sorry, I encountered an error. Please try again.";
        setMessages(prev => [...prev, { author: MessageAuthor.AGENT, text: errorMessage }]);
        setAvatarState(AvatarState.ERROR);
    } finally {
        setIsLoading(false);
    }
  }, [mode, stream, session, cancelSpeech, speak, isTtsEnabled, handleStateChange]);

  const handleSpeechStart = useCallback(() => {
    if (isSpeaking) {
      cancelSpeech();
    }
  }, [isSpeaking, cancelSpeech]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-gray-900 flex flex-col items-center justify-center p-4">
      {mode === 'LANDING' && (
        <LandingPage
          onStartTalk={startTalk}
          onStartVideo={() => handleMediaShare('VIDEO')}
          onStartScreenShare={() => handleMediaShare('SCREEN_SHARE')}
        />
      )}
      
      {(mode !== 'LANDING') && (
        <ChatView
          messages={messages}
          isLoading={isLoading}
          isTtsEnabled={isTtsEnabled}
          browserSupportsSpeechSynthesis={browserSupportsSpeechSynthesis}
          conversationMode={conversationMode}
          startListeningTrigger={startListeningTrigger}
          session={session}
          avatarState={avatarState}
          onSpeechStart={handleSpeechStart}
          onSubmit={handleSendMessage}
          onClear={handleClearChat}
          onEndSession={endSession}
          onStateChange={handleStateChange}
          onTtsToggle={toggleTts}
          onConversationModeToggle={toggleConversationMode}
        />
      )}
      
      {(mode === 'VIDEO' || mode === 'SCREEN_SHARE') && stream && (
        <FloatingWindow 
            stream={stream} 
            mode={activeStreamType} 
            onClose={closeFloatingWindow} 
        />
      )}

      {showSummaryModal && (
        <SessionSummaryModal summary={sessionSummary} onClose={handleCloseSummaryModal} />
      )}
    </div>
  );
};

export default App;
