import { Button } from '@/components/ui/button';
import { useVoiceRecording } from '@/hooks/use-voice-recording';

interface VoiceControlsProps {
  onTranscription?: (text: string, isVoice: boolean) => void;
}

export default function VoiceControls({ onTranscription }: VoiceControlsProps) {
  const { isRecording, isProcessing, toggleRecording, setOnTranscriptionComplete } = useVoiceRecording();

  // Set up transcription callback
  setOnTranscriptionComplete((transcription: string) => {
    if (onTranscription) {
      onTranscription(transcription, true);
    }
  });

  const getStatusText = () => {
    if (isProcessing) return "Processing your question...";
    if (isRecording) return "Recording... Speak now";
    return "Tap to ask a question";
  };

  return (
    <div className="bg-card rounded-lg shadow-lg border border-border p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">Voice Assistant</h3>
      
      {/* Voice Recording Button */}
      <div className="text-center mb-6">
        <Button
          className={`w-20 h-20 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 ${
            isRecording ? 'recording-pulse' : ''
          } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
          onClick={toggleRecording}
          disabled={isProcessing}
          data-testid="button-voice-recording"
        >
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
          </svg>
        </Button>
        <p className="text-sm text-muted-foreground mt-2" data-testid="text-voice-status">
          {getStatusText()}
        </p>
      </div>

      {/* Voice Visualizer */}
      {isRecording && (
        <div className="flex justify-center items-center h-8 mb-4" data-testid="voice-visualizer">
          <div className="voice-wave"></div>
          <div className="voice-wave"></div>
          <div className="voice-wave"></div>
          <div className="voice-wave"></div>
          <div className="voice-wave"></div>
        </div>
      )}

      {/* Audio Controls */}
      <div className="flex items-center justify-center space-x-4">
        <button className="p-2 text-muted-foreground hover:text-foreground transition-colors" data-testid="button-toggle-mute">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"></path>
          </svg>
        </button>
        <button className="p-2 text-muted-foreground hover:text-foreground transition-colors" data-testid="button-adjust-volume">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a8.966 8.966 0 008.354-5.646z"></path>
          </svg>
        </button>
      </div>
    </div>
  );
}
