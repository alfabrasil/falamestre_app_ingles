import { Plane, Briefcase, Users, Coffee, Handshake } from 'lucide-react';

export const TOPICS = [
  {
    id: 'basics',
    title: 'Inglês do Zero',
    icon: Handshake,
    desc: 'Nome, idade, onde mora e elogios',
    greeting: 'Hello! I am Alex. It is very nice to meet you. What is your name?',
    greetingTranslation: 'Olá! Eu sou o Alex. É muito bom conhecer você. Qual é o seu nome?',
    replies: ['Hi, my name is {name}.', 'Nice to meet you too!', 'Hello!']
  },
  {
    id: 'travel',
    title: 'Viagem & Aeroporto',
    icon: Plane,
    desc: 'Imigração, hotéis e turismo',
    greeting: "Hey {name}! I'm your travel agent and tutor today. Are you planning a trip soon?",
    greetingTranslation:
      'Ei {name}! Eu sou seu agente de viagens e tutor hoje. Você está planejando uma viagem em breve?',
    replies: ['Yes, to New York!', 'Just planning for now.', 'I need airport vocabulary.']
  },
  {
    id: 'business',
    title: 'Inglês para Negócios',
    icon: Briefcase,
    desc: 'Reuniões, e-mails e jargões',
    greeting: "Hello {name}. Let's practice some business English. Do you have a meeting coming up?",
    greetingTranslation:
      'Olá {name}. Vamos praticar um pouco de inglês para negócios. Você tem alguma reunião em breve?',
    replies: ['Yes, a team meeting.', 'I want to practice emails.', 'Teach me business slang.']
  },
  {
    id: 'interview',
    title: 'Entrevista de Emprego',
    icon: Users,
    desc: 'Pratique para vagas gringas',
    greeting: 'Hi {name}! I will be your interviewer today. Tell me a little bit about yourself.',
    greetingTranslation: 'Oi {name}! Serei seu entrevistador hoje. Me conte um pouco sobre você.',
    replies: ['I am a software developer.', 'I work in marketing.', 'Can we practice common questions?']
  },
  {
    id: 'casual',
    title: 'Bate-papo Casual',
    icon: Coffee,
    desc: 'Gírias e conversas do dia a dia',
    greeting: "Hey {name}! What's up? How is your day going so far?",
    greetingTranslation: 'Ei {name}! E aí? Como está sendo o seu dia até agora?',
    replies: ["It's going great!", 'Just working right now.', 'Teach me some slang.']
  }
];

