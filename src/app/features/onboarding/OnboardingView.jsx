import React from 'react';
import { ArrowRight, User } from 'lucide-react';

export default function OnboardingView({ isDarkMode, userName, onChangeUserName, onContinue }) {
  return (
    <div
      className={`min-h-screen ${isDarkMode ? 'bg-gray-950 text-white' : 'bg-gray-50 text-gray-900'} flex flex-col items-center justify-center p-6 font-sans transition-colors duration-500`}
    >
      <div className="max-w-md w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-6 relative">
            <div
              className={`p-5 rounded-full border-2 ${isDarkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'} shadow-lg`}
            >
              <User size={40} className={isDarkMode ? 'text-gray-300' : 'text-blue-600'} />
            </div>
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight">Como podemos te chamar?</h2>
          <p className="text-gray-500 dark:text-gray-400">Vamos personalizar sua experiência.</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onContinue();
          }}
          className="space-y-4 pt-4"
        >
          <input
            type="text"
            value={userName}
            onChange={(e) => onChangeUserName(e.target.value)}
            placeholder="Seu nome ou apelido"
            className={`w-full p-4 rounded-2xl border-2 text-lg focus:ring-blue-500 focus:border-blue-500 outline-none transition-all shadow-inner ${isDarkMode ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-100 text-gray-900'}`}
            autoFocus
          />

          <button
            type="submit"
            disabled={!userName.trim()}
            className={`w-full py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition-all ${!userName.trim() ? 'bg-gray-500/20 text-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/25 transform hover:scale-[1.02]'}`}
          >
            Continuar <ArrowRight size={20} />
          </button>
        </form>
      </div>
    </div>
  );
}

