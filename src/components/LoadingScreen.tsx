import { useState, useEffect } from 'react';

const LOADING_MESSAGES = [
  "Analyzing facial features...",
  "Setting up professional studio lighting...",
  "Ironing the tiny astronaut suit...",
  "Adjusting camera depth of field...",
  "Knitting the cozy bear costume...",
  "Finding the perfect flower garden...",
  "Polishing pixels for high definition...",
  "Almost ready for the reveal..."
];

export default function LoadingScreen() {
  const [messageIndex, setMessageIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // 1. Cycle through messages every 2.5 seconds
    const messageInterval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 2500);

    // 2. smooth "Fake" Progress Bar
    // It moves fast initially, then slows down as it approaches 90%
    const progressInterval = setInterval(() => {
      setProgress((oldProgress) => {
        if (oldProgress >= 90) {
          return 90; // Stall at 90% until the API finishes
        }
        // Add a random amount (1-3%) to make it feel organic
        const increment = Math.random() * 2 + 0.5;
        // Slow down as we get higher
        const factor = Math.max(0.1, 1 - oldProgress / 100);
        return Math.min(90, oldProgress + increment * factor);
      });
    }, 200);

    return () => {
      clearInterval(messageInterval);
      clearInterval(progressInterval);
    };
  }, []);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-6 animate-in fade-in duration-700">
      
      {/* Central Icon Animation */}
      <div className="relative w-24 h-24 mb-8">
        <div className="absolute inset-0 bg-indigo-100 rounded-full animate-ping opacity-75"></div>
        <div className="relative bg-white p-4 rounded-full shadow-xl border border-indigo-50 flex items-center justify-center z-10">
          <span className="text-4xl">🎨</span>
        </div>
      </div>

      {/* Dynamic Text */}
      <h3 className="text-2xl font-bold text-gray-900 text-center h-8 mb-2 transition-all duration-500">
        Building Your Gallery
      </h3>
      
      <p className="text-gray-500 font-medium text-sm h-6 mb-8 text-center transition-opacity duration-500 min-w-[280px]">
        {LOADING_MESSAGES[messageIndex]}
      </p>

      {/* Progress Bar Container */}
      <div className="w-full max-w-xs bg-gray-100 rounded-full h-3 overflow-hidden shadow-inner relative">
        {/* Shimmer Effect */}
        <div className="absolute top-0 left-0 right-0 bottom-0 z-10 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" style={{ backgroundSize: '200% 100%' }}></div>
        
        {/* Fill */}
        <div 
          className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full transition-all duration-300 ease-out relative z-0"
          style={{ width: `${progress}%` }}
        ></div>
      </div>

      <p className="text-xs text-gray-400 mt-4">
        {(30 - (progress * 0.3)).toFixed(0)} seconds remaining...
      </p>

    </div>
  );
}