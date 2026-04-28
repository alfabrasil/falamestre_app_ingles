import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Flame,
  Languages,
  Mic,
  Moon,
  Send,
  Sparkles,
  Sun,
  Trophy,
  Volume2
} from 'lucide-react';
import OfflineProgressPanel from './OfflineProgressPanel';

export default function ChatView({
  isDarkMode,
  onToggleTheme,
  onReset,
  topicTitle,
  offlineSession,
  onReviewNow,
  streak,
  level,
  messages,
  isLoading,
  isSpeaking,
  isListening,
  onStartListening,
  onSpeakText,
  onToggleTranslation,
  xp,
  inputText,
  onChangeInputText,
  onSubmit,
  onQuickReply,
  messagesEndRef
}) {
  return (
    <div className={`h-[100dvh] flex flex-col ${isDarkMode ? 'bg-gray-950 text-gray-100' : 'bg-gray-50 text-gray-900'} font-sans transition-colors duration-500`}>
      <header className={`${isDarkMode ? 'bg-gray-950/80 border-gray-800' : 'bg-white/80 border-gray-200'} border-b p-3 flex items-center justify-between sticky top-0 z-30 backdrop-blur-lg`}>
        <div className="flex items-center gap-2">
          <button onClick={onReset} className="p-2 -ml-2 rounded-full hover:bg-gray-500/20 text-gray-400 transition-colors">
            <ArrowRight size={20} className="rotate-180" />
          </button>
          <div>
            <h2 className="font-bold leading-tight text-sm">Tutor Alex</h2>
            <p className="text-[11px] text-emerald-500 flex items-center gap-1 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> {topicTitle || 'Online'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-gray-500/10 px-3 py-1.5 rounded-full">
          <div className="flex items-center gap-1 text-amber-500">
            <Flame size={14} /> <span className="text-xs font-bold">{streak}</span>
          </div>
          <div className="w-px h-3 bg-gray-500/30"></div>
          <div className="flex items-center gap-1 text-blue-500">
            <Trophy size={14} /> <span className="text-xs font-bold">Lvl {level}</span>
          </div>
        </div>

        <button onClick={onToggleTheme} className="p-2 rounded-full hover:bg-gray-500/20 transition-colors">
          {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>

      <div className={`flex flex-col items-center justify-center p-6 border-b ${isDarkMode ? 'bg-gray-950/80 border-gray-800' : 'bg-blue-50/80 border-gray-200'} backdrop-blur-lg sticky top-[60px] z-20 transition-all duration-500`}>
        <div className="relative">
          {isSpeaking && (
            <>
              <div
                className="absolute -inset-4 border-2 border-blue-500 rounded-full animate-ping opacity-40"
                style={{ animationDuration: '1.5s' }}
              ></div>
              <div
                className="absolute -inset-8 border-2 border-blue-400 rounded-full animate-ping opacity-20"
                style={{ animationDuration: '2s' }}
              ></div>
            </>
          )}

          <div
            className={`relative w-20 h-20 rounded-full flex items-center justify-center z-10 transition-all duration-300 ${
              isSpeaking
                ? 'bg-gradient-to-tr from-blue-500 to-blue-400 shadow-[0_0_40px_rgba(59,130,246,0.6)] scale-110'
                : `${isDarkMode ? 'bg-gray-900 border-2 border-gray-800' : 'bg-white border-2 border-gray-100 shadow-lg'}`
            }`}
          >
            <Bot size={36} className={isSpeaking ? 'text-white animate-pulse' : isDarkMode ? 'text-gray-400' : 'text-blue-500'} />
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 h-5">
          {isSpeaking ? (
            <span className="text-xs font-bold uppercase tracking-wider text-blue-500 flex items-center gap-1">
              <Volume2 size={12} className="animate-pulse" /> Falando...
            </span>
          ) : isListening ? (
            <span className="text-xs font-bold uppercase tracking-wider text-red-500 flex items-center gap-1 animate-pulse">
              <Mic size={12} /> Ouvindo...
            </span>
          ) : (
            <span className="text-xs font-medium text-gray-500 opacity-50">Tutor Online</span>
          )}
        </div>
      </div>

      <main className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth pb-10">
        {offlineSession && <OfflineProgressPanel isDarkMode={isDarkMode} session={offlineSession} onReviewNow={onReviewNow} />}
        {messages.map((msg, index) => (
          <div key={msg.id || index} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
            <div
              className={`max-w-[85%] p-4 shadow-sm ${
                msg.role === 'user'
                  ? 'bg-gradient-to-br from-blue-600 to-blue-500 text-white rounded-2xl rounded-br-sm'
                  : `${isDarkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'} border rounded-2xl rounded-bl-sm`
              }`}
            >
              <p className="text-[15px] leading-relaxed">{msg.text}</p>

              {msg.role === 'model' && msg.showTranslation && msg.translation && (
                <div className={`mt-3 pt-3 border-t ${isDarkMode ? 'border-gray-700/50' : 'border-gray-200'} animate-in fade-in slide-in-from-top-1 duration-200`}>
                  <p className={`text-[14px] italic font-medium ${isDarkMode ? 'text-blue-300' : 'text-blue-700'}`}>{msg.translation}</p>
                </div>
              )}

              {msg.role === 'model' && (
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <button
                    onClick={() => onSpeakText(msg.text)}
                    className={`flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1.5 rounded-lg transition-colors ${isDarkMode ? 'bg-gray-800 hover:bg-gray-700 text-gray-300' : 'bg-gray-50 hover:bg-gray-100 text-gray-600'} ${isSpeaking && msg.text === messages[messages.length - 1]?.text ? 'text-blue-400 bg-blue-500/10 ring-1 ring-blue-500/30' : ''}`}
                  >
                    <Volume2 size={12} /> {isSpeaking && msg.text === messages[messages.length - 1]?.text ? 'Pausar Áudio' : 'Ouvir Pronúncia'}
                  </button>

                  {msg.translation && (
                    <button
                      onClick={() => onToggleTranslation(msg.id)}
                      className={`flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1.5 rounded-lg transition-colors ${isDarkMode ? 'bg-gray-800 hover:bg-gray-700 text-gray-300' : 'bg-gray-50 hover:bg-gray-100 text-gray-600'} ${msg.showTranslation ? 'text-blue-500 bg-blue-500/10 ring-1 ring-blue-500/30' : ''}`}
                    >
                      <Languages size={12} /> {msg.showTranslation ? 'Ocultar Tradução' : 'Ver Tradução'}
                    </button>
                  )}
                </div>
              )}
            </div>

            {msg.role === 'model' && msg.correction && msg.correction.trim() !== '' && msg.explanation && msg.explanation.trim() !== '' && (
              <div className={`mt-2 max-w-[85%] ml-2 p-3.5 rounded-2xl border ${isDarkMode ? 'bg-emerald-950/20 border-emerald-900/50' : 'bg-emerald-50/50 border-emerald-100'}`}>
                <div className="flex items-start gap-2 mb-2">
                  <Sparkles size={16} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-emerald-500' : 'text-emerald-700'}`}>Sugestão de Nativo</span>
                    <p className={`text-sm font-medium mt-1 ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>"{msg.correction}"</p>
                  </div>
                </div>
                <div className={`mt-2 pt-2 border-t flex items-start gap-2 ${isDarkMode ? 'border-emerald-900/50' : 'border-emerald-200/50'}`}>
                  <BookOpen size={14} className={`${isDarkMode ? 'text-gray-500' : 'text-gray-400'} mt-0.5 flex-shrink-0`} />
                  <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{msg.explanation}</p>
                </div>
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex flex-col items-start animate-in fade-in duration-300">
            <div className={`max-w-[85%] p-4 rounded-2xl rounded-bl-sm border shadow-sm flex items-center gap-1.5 ${isDarkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.15s' }}></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }}></div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} className="h-4" />
      </main>

      <div className={`px-4 py-2 ${isDarkMode ? 'bg-gray-950/90' : 'bg-white/90'} backdrop-blur-md border-t ${isDarkMode ? 'border-gray-800' : 'border-gray-200'} flex items-center gap-3 z-20`}>
        <span className="text-[10px] font-bold text-gray-500 w-12 tracking-wider">LVL {level}</span>
        <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden shadow-inner">
          <div className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 rounded-full transition-all duration-700 ease-out relative" style={{ width: `${xp % 100}%` }}>
            <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
          </div>
        </div>
        <span className="text-[10px] font-bold text-gray-500 w-12 text-right">{xp % 100}/100</span>
      </div>

      <footer className={`${isDarkMode ? 'bg-gray-950/90' : 'bg-white/90'} p-3 pb-safe z-20 backdrop-blur-lg shadow-[0_-10px_30px_rgba(0,0,0,0.05)]`}>
        <div className="max-w-4xl mx-auto flex flex-col gap-2">
          {!isLoading && !isSpeaking && messages.length > 0 && messages[messages.length - 1].role === 'model' && messages[messages.length - 1].quickReplies?.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-2 pt-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              {messages[messages.length - 1].quickReplies.map((reply, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onQuickReply(reply)}
                  className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-medium border transition-all transform hover:scale-105 active:scale-95 ${isDarkMode ? 'bg-gray-900 border-blue-500/30 text-blue-400 hover:bg-gray-800' : 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100 shadow-sm'}`}
                >
                  {reply}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={onSubmit} className="flex items-end gap-2 w-full">
            <div className={`flex-1 flex items-end gap-2 p-1.5 rounded-3xl border-2 ${isDarkMode ? 'bg-gray-900 border-gray-800 focus-within:border-blue-500' : 'bg-gray-50 border-gray-200 focus-within:bg-white focus-within:border-blue-500'} transition-colors shadow-inner`}>
              <button
                type="button"
                onClick={onStartListening}
                className={`p-3 rounded-full transition-all ${isListening ? 'bg-red-500 text-white animate-pulse shadow-[0_0_20px_rgba(239,68,68,0.6)] scale-110' : isDarkMode ? 'text-gray-400 hover:text-white hover:bg-gray-800' : 'text-gray-500 hover:text-blue-600 hover:bg-gray-200'}`}
              >
                <Mic size={20} />
              </button>

              <textarea
                value={inputText}
                onChange={(e) => onChangeInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    onSubmit(e);
                  }
                }}
                placeholder={isListening ? 'Pode falar...' : 'Digite ou fale em inglês...'}
                className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-3 max-h-32 text-[15px] leading-relaxed placeholder-gray-400"
                rows="1"
                style={{ minHeight: '48px', outline: 'none' }}
              />

              <button
                type="submit"
                disabled={!inputText.trim() || isLoading}
                className={`p-3 rounded-full ${!inputText.trim() || isLoading ? 'opacity-40 cursor-not-allowed bg-gray-500/20' : 'bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white shadow-lg transform hover:scale-105 active:scale-95'} transition-all`}
              >
                <Send size={18} className={!inputText.trim() || isLoading ? 'text-gray-400' : 'text-white ml-0.5'} />
              </button>
            </div>
          </form>
        </div>
      </footer>
    </div>
  );
}

