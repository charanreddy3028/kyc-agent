
import React from 'react';
import { MessageIcon, VideoIcon, ScreenShareIcon } from './Icons';

interface LandingPageProps {
  onStartTalk: () => void;
  onStartVideo: () => void;
  onStartScreenShare: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onStartTalk, onStartVideo, onStartScreenShare }) => {
  return (
    <div className="flex flex-col items-center justify-center text-center max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-5xl md:text-6xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-green-500">
          Nxtwave Smart KYC Assistant
        </h1>
        <p className="mt-4 text-lg text-gray-400">
          Your AI-powered assistant for seamless identity verification.
        </p>
      </div>

      <div className="w-full bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6 shadow-2xl shadow-blue-500/10">
        <label htmlFor="prompt" className="block text-left text-sm font-medium text-gray-300 mb-2">
          Start by asking a question or choosing an action below.
        </label>
        <textarea
            id="prompt"
            rows={3}
            className="w-full bg-gray-900 border border-gray-600 rounded-md p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
            placeholder="e.g., What documents do I need to provide?"
        />

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <ActionButton icon={<MessageIcon className="w-6 h-6 mr-3" />} text="Talk" onClick={onStartTalk} />
            <ActionButton icon={<VideoIcon className="w-6 h-6 mr-3" />} text="Share Video" onClick={onStartVideo} />
            <ActionButton icon={<ScreenShareIcon className="w-6 h-6 mr-3" />} text="Share Screen" onClick={onStartScreenShare} />
        </div>
      </div>
    </div>
  );
};


interface ActionButtonProps {
    icon: React.ReactNode;
    text: string;
    onClick: () => void;
}

const ActionButton: React.FC<ActionButtonProps> = ({ icon, text, onClick }) => (
    <button
        onClick={onClick}
        className="flex items-center justify-center w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white font-semibold hover:bg-gray-700 hover:border-blue-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-blue-500 transition-all duration-200"
    >
        {icon}
        {text}
    </button>
);
