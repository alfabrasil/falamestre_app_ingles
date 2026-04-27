import React from 'react';

export default function TopicsView({ isDarkMode, userName, topics, onSelectTopic }) {
  return (
    <div
      className={`min-h-screen ${isDarkMode ? 'bg-gray-950 text-white' : 'bg-gray-50 text-gray-900'} flex flex-col p-6 font-sans transition-colors duration-500`}
    >
      <div className="max-w-md w-full mx-auto space-y-8 pt-8 animate-in fade-in duration-700">
        <div className="space-y-2">
          <h2 className="text-3xl font-extrabold tracking-tight">E aí, {userName}!</h2>
          <p className="text-gray-500 dark:text-gray-400 text-lg">O que você quer praticar hoje?</p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {topics.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => onSelectTopic(t)}
                className={`flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left group ${isDarkMode ? 'bg-gray-900 border-gray-800 hover:border-blue-500 hover:bg-gray-800' : 'bg-white border-transparent shadow-sm hover:border-blue-500 hover:shadow-md'}`}
              >
                <div
                  className={`p-3 rounded-xl transition-colors ${isDarkMode ? 'bg-gray-800 text-blue-400 group-hover:bg-blue-500 group-hover:text-white' : 'bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white'}`}
                >
                  <Icon size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-lg">{t.title}</h3>
                  <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{t.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

