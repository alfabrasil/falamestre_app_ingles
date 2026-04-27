import React from 'react';
import { ArrowRight, Bot } from 'lucide-react';

export default function LandingView({ isDarkMode, onStart }) {
  return (
    <div
      className={`min-h-screen ${isDarkMode ? 'bg-gray-950 text-white' : 'bg-gray-50 text-gray-900'} flex flex-col items-center justify-center p-6 font-sans transition-colors duration-500`}
    >
      <div className="max-w-md w-full text-center space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="flex justify-center mb-4 relative">
          <div className="absolute inset-0 bg-blue-500 blur-2xl opacity-30 rounded-full animate-pulse"></div>
          <div className="bg-gradient-to-tr from-blue-600 to-emerald-400 p-5 rounded-3xl shadow-xl relative z-10 transform transition hover:scale-105 duration-300">
            <Bot size={56} className="text-white" />
          </div>
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
          Fale inglês com{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
            confiança
          </span>
        </h1>

        <p className="text-lg opacity-80 leading-relaxed font-medium">
          Seu tutor particular de IA. Pratique conversação por voz, receba correções em tempo real e perca o medo de
          falar.
        </p>

        <button
          onClick={onStart}
          className="w-full py-4 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white rounded-2xl font-bold text-lg shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 transition-all transform hover:scale-[1.02] active:scale-95"
        >
          Começar Grátis Agora <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
}

