import React, { useEffect, useRef, useState } from 'react';
import LandingView from './features/landing/LandingView';
import OnboardingView from './features/onboarding/OnboardingView';
import TopicsView from './features/topics/TopicsView';
import ChatView from './features/chat/ChatView';
import { TOPICS } from './constants/topics';
import { loadChatData, saveChatData } from './lib/storage';
import { generateGeminiResponse } from './services/gemini';

export default function App() {
  const [view, setView] = useState('landing');
  const [userName, setUserName] = useState('');
  const [topic, setTopic] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const [xp, setXp] = useState(0);
  const [level, setLevel] = useState(1);
  const [streak, setStreak] = useState(1);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    const data = loadChatData();
    if (data) {
      setMessages(data.messages || []);
      setXp(data.xp || 0);
      setLevel(data.level || 1);
      setStreak(data.streak || 1);
      setUserName(data.userName || '');
      setTopic(data.topic || null);

      if (data.userName && data.topic && data.messages && data.messages.length > 0) setView('chat');
      else if (data.userName) setView('topics');
      else setView('landing');
    }

    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) setIsDarkMode(true);
  }, []);

  useEffect(() => {
    saveChatData({ messages, xp, level, streak, userName, topic });
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, xp, level, streak, userName, topic, isLoading]);

  useEffect(() => {
    if (isDarkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDarkMode]);

  const speakText = (text) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.85;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const startListening = (e) => {
    if (e) e.preventDefault();
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('A digitação por voz não é suportada no seu navegador. Tente no Google Chrome ou Safari.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
        setInputText('');
      };
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputText(transcript);
        setIsListening(false);
      };
      recognition.onerror = (event) => {
        console.error('Erro no reconhecimento de voz:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          alert('Permissão para usar o microfone foi negada. Por favor, libere o acesso no seu navegador.');
        }
      };
      recognition.onend = () => setIsListening(false);
      recognition.start();
    } catch (error) {
      console.error('Erro ao iniciar o microfone:', error);
      setIsListening(false);
      alert('Não foi possível iniciar o microfone neste ambiente.');
    }
  };

  const handleGamification = () => {
    const newXp = xp + 15;
    setXp(newXp);
    if (newXp >= level * 100) setLevel((prev) => prev + 1);
  };

  const generateAIResponse = async (userText) => {
    setIsLoading(true);
    const userMsg = { id: Date.now().toString(), role: 'user', text: userText };
    setMessages((prev) => [...prev, userMsg]);
    setInputText('');

    try {
      if (!userText || !userText.trim()) throw new Error('Mensagem vazia');
      const ai = await generateGeminiResponse({
        userName,
        topicTitle: topic?.title || 'Conversação Geral',
        messages,
        userText
      });

      const aiMsg = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: ai.reply,
        translation: ai.translation,
        showTranslation: false,
        correction: ai.correction,
        explanation: ai.explanation,
        quickReplies: ai.quickReplies
      };

      setMessages((prev) => [...prev, aiMsg]);
      handleGamification();
      speakText(ai.reply);
    } catch (error) {
      console.error('AI Error:', error);
      setTimeout(() => {
        const raw = String(error?.message || '');
        const isRateLimit = raw.toLowerCase().includes('limite') || raw.includes('429');
        const isForbidden = raw.toLowerCase().includes('acesso negado') || raw.includes('403');
        const fallbackText = isRateLimit
          ? "I'm getting too many requests right now. Please wait a moment and try again."
          : isForbidden
            ? "I can't access the AI service right now. Please check configuration and try again."
            : 'I see! Could you elaborate a bit more on that?';
        const fallbackTranslation = isRateLimit
          ? 'Estou recebendo muitas solicitações agora. Aguarde um instante e tente novamente.'
          : isForbidden
            ? 'Não consigo acessar o serviço de IA agora. Verifique a configuração e tente novamente.'
            : 'Entendo! Você poderia elaborar um pouco mais sobre isso?';
        const fallbackExplanation = isRateLimit
          ? 'Muitas requisições em pouco tempo (rate limit). Aguarde alguns segundos e tente novamente.'
          : isForbidden
            ? 'Acesso negado (403). Em produção, confira a variável GEMINI_API_KEY e as restrições da chave.'
            : 'Erro temporário. Verifique sua conexão e tente novamente.';
        const fallbackMsg = {
          id: Date.now().toString(),
          role: 'model',
          text: fallbackText,
          translation: fallbackTranslation,
          showTranslation: false,
          correction: '',
          explanation: fallbackExplanation
        };
        setMessages((prev) => [...prev, fallbackMsg]);
        speakText(fallbackMsg.text);
        setIsLoading(false);
      }, 1000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading) return;
    generateAIResponse(inputText);
  };

  const handleSelectTopic = (selected) => {
    setTopic(selected);
    const greetingMsg = selected.greeting.replace('{name}', userName);
    const greetingTranslationMsg = selected.greetingTranslation.replace('{name}', userName);

    setMessages([
      {
        id: Date.now().toString(),
        role: 'model',
        text: greetingMsg,
        translation: greetingTranslationMsg,
        showTranslation: false,
        quickReplies: selected.replies.map((r) => r.replace('{name}', userName))
      }
    ]);
    setView('chat');
    setTimeout(() => speakText(greetingMsg), 500);
  };

  const toggleTranslation = (id) => {
    setMessages((prevMessages) =>
      prevMessages.map((msg) => (msg.id === id ? { ...msg, showTranslation: !msg.showTranslation } : msg))
    );
  };

  const resetProgress = () => {
    setMessages([]);
    setTopic(null);
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setView('topics');
  };

  if (view === 'landing') {
    return <LandingView isDarkMode={isDarkMode} onStart={() => setView('onboarding')} />;
  }

  if (view === 'onboarding') {
    return (
      <OnboardingView
        isDarkMode={isDarkMode}
        userName={userName}
        onChangeUserName={setUserName}
        onContinue={() => {
          if (userName.trim()) setView('topics');
        }}
      />
    );
  }

  if (view === 'topics') {
    return (
      <TopicsView isDarkMode={isDarkMode} userName={userName} topics={TOPICS} onSelectTopic={handleSelectTopic} />
    );
  }

  return (
    <ChatView
      isDarkMode={isDarkMode}
      onToggleTheme={() => setIsDarkMode((v) => !v)}
      onReset={resetProgress}
      topicTitle={topic?.title}
      streak={streak}
      level={level}
      messages={messages}
      isLoading={isLoading}
      isSpeaking={isSpeaking}
      isListening={isListening}
      onStartListening={startListening}
      onSpeakText={speakText}
      onToggleTranslation={toggleTranslation}
      xp={xp}
      inputText={inputText}
      onChangeInputText={setInputText}
      onSubmit={handleSubmit}
      onQuickReply={generateAIResponse}
      messagesEndRef={messagesEndRef}
    />
  );
}

