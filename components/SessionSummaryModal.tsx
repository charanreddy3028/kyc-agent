
import React from 'react';
import { CloseIcon } from './Icons';

interface SessionSummaryModalProps {
  summary: string;
  onClose: () => void;
}

export const SessionSummaryModal: React.FC<SessionSummaryModalProps> = ({ summary, onClose }) => {
  if (!summary) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-2xl bg-gray-800 border border-gray-700 rounded-lg shadow-2xl flex flex-col">
        <header className="p-4 flex items-center justify-between border-b border-gray-700">
          <h2 className="text-xl font-bold text-white">Session Summary</h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-700">
            <CloseIcon className="w-5 h-5 text-gray-400" />
          </button>
        </header>
        <main className="p-6 overflow-y-auto max-h-[70vh]">
          <p className="text-gray-300 whitespace-pre-wrap">{summary}</p>
        </main>
        <footer className="p-4 border-t border-gray-700 text-right">
            <button
                onClick={onClose}
                className="px-4 py-2 bg-blue-600 rounded-md hover:bg-blue-500 transition-colors"
            >
                Close
            </button>
        </footer>
      </div>
    </div>
  );
};
