export const OFFLINE_REQUIRED_SUCCESSES = 3;
export const OFFLINE_REQUIRED_UNIQUE_ANSWERS = 3;
export const OFFLINE_REVIEW_INTERVAL_TURNS = 4;
export const OFFLINE_FOCUS_DUPLICATE_THRESHOLD = 2;
export const OFFLINE_FOCUS_REJECT_THRESHOLD = 2;
export const OFFLINE_FOCUS_PTBR_THRESHOLD = 2;

export const OFFLINE_LEVELS = [
  {
    id: 'a1-basics',
    title: 'Iniciante A1: Básico',
    steps: [
      {
        id: 'intro-skill-check',
        tutorPt: 'Vamos praticar um pouco sem IA para economizar requisições. Você consegue responder em inglês básico?',
        tutorEn: 'Can you speak a little English? (Yes / No)',
        translationPt: 'Você consegue falar um pouco de inglês? (Sim / Não)',
        accept: [{ type: 'choices', choices: ['yes', 'no', 'sim', 'nao', 'não'] }],
        quickReplies: ['Yes, a little.', "No, I'm a beginner."]
      },
      {
        id: 'name',
        tutorEn: "Great! What's your name?",
        translationPt: 'Ótimo! Qual é o seu nome?',
        expectedPt: [
          'My name is {nome}.',
          "I'm {nome}.",
          'People call me {nome}.'
        ],
        accept: [
          { type: 'regex', pattern: '^\\s*(hi|hello)?\\s*(,)?\\s*my\\s+name\\s+is\\s+([a-zA-ZÀ-ÿ]+)\\s*\\.?\\s*$' },
          { type: 'regex', pattern: '^\\s*i\\s*am\\s+([a-zA-ZÀ-ÿ]+)\\s*\\.?\\s*$' }
        ],
        quickReplies: ['Hi, my name is {name}.', 'My name is {name}.', "I'm {name}."],
        diagnostics: [
          {
            code: 'NAME_MISSING_IS',
            when: '^\\s*my\\s+name\\s+([a-zA-ZÀ-ÿ]+)\\s*\\.?\\s*$',
            hintPt: 'Faltou "is". Exemplo: "My name is Renato."',
            hintEn: 'You missed "is". Example: "My name is Renato."',
            quickReplies: ['My name is {name}.', "I'm {name}.", 'People call me {name}.']
          }
        ],
        focus: {
          hintEn: 'Use these patterns to vary your answer:',
          hintPt: 'Use estes modelos para variar sua resposta:',
          quickReplies: ['My name is {name}.', "I'm {name}.", 'People call me {name}.']
        }
      },
      {
        id: 'how-are-you',
        tutorEn: 'Nice to meet you! How are you today?',
        translationPt: 'Prazer em conhecer você! Como você está hoje?',
        expectedPt: [
          "I'm good.",
          "I'm fine, thanks.",
          "I'm okay."
        ],
        accept: [
          { type: 'regex', pattern: '^\\s*i\\s*(am|\\x27m)\\s+(good|fine|okay|ok|great|happy|tired)\\s*\\.?\\s*$' },
          { type: 'regex', pattern: '^\\s*good\\s*\\.?\\s*$' },
          { type: 'regex', pattern: '^\\s*fine\\s*\\.?\\s*$' }
        ],
        quickReplies: ["I'm good.", "I'm fine, thanks.", "I'm okay."]
      },
      {
        id: 'where-live',
        tutorEn: 'Where do you live?',
        translationPt: 'Onde você mora?',
        expectedPt: [
          'I live in {cidade}.',
          "I'm from {país}.",
          'I live in São Paulo.'
        ],
        accept: [
          { type: 'regex', pattern: '^\\s*i\\s*(live|\\x27m\\s+from)\\s+(in\\s+)?[a-zA-ZÀ-ÿ\\s.-]{2,}\\s*\\.?\\s*$' }
        ],
        commonFixes: [
          {
            pattern: '^\\s*i\\s+live\\s+on\\s+(.+)$',
            correction: 'I live in $1.',
            explanationPt: 'Para cidades/países, use "in". "On" é mais comum para superfícies (on the table).'
          }
        ],
        diagnostics: [
          {
            code: 'LIVE_MISSING_IN',
            when: '^\\s*i\\s+live\\s+(?!in\\b)[a-zA-ZÀ-ÿ\\s.-]{2,}\\s*\\.?\\s*$',
            hintPt: 'Parece que faltou "in". Exemplo: "I live in São Paulo."',
            hintEn: 'You probably missed "in". Example: "I live in São Paulo."',
            quickReplies: ['I live in {city}.', "I'm from Brazil.", 'I live in São Paulo.']
          }
        ],
        quickReplies: ['I live in São Paulo.', "I'm from Brazil.", 'I live in {city}.'],
        focus: {
          hintEn: 'Tip: for cities/countries, use "in".',
          hintPt: 'Dica: para cidade/país, use "in".',
          quickReplies: ['I live in {city}.', "I'm from Brazil.", 'I live in São Paulo.']
        }
      },
      {
        id: 'age',
        tutorEn: 'How old are you?',
        translationPt: 'Quantos anos você tem?',
        expectedPt: [
          "I'm {idade}.",
          "I'm {idade} years old.",
          "I'm 25 years old."
        ],
        accept: [
          { type: 'regex', pattern: '^\\s*i\\s*(am|\\x27m)\\s+\\d{1,2}\\s*(years\\s+old)?\\s*\\.?\\s*$' }
        ],
        commonFixes: [
          {
            pattern: '^\\s*i\\s+have\\s+(\\d{1,2})\\s+years\\s*\\.?\\s*$',
            correction: "I'm $1 years old.",
            explanationPt: 'Em inglês, falamos "I am X years old" (não "I have X years").'
          }
        ],
        quickReplies: ["I'm 25 years old.", "I'm {age}.", "I'm {age} years old."],
        focus: {
          hintEn: 'Pattern: I am {age} years old.',
          hintPt: 'Modelo: I am {age} years old.',
          quickReplies: ["I'm {age}.", "I'm {age} years old.", "I'm 25 years old."]
        }
      },
      {
        id: 'work-or-study',
        tutorEn: 'Do you work or study?',
        translationPt: 'Você trabalha ou estuda?',
        accept: [
          { type: 'regex', pattern: '^\\s*i\\s+(work|study)\\s*\\.?\\s*$' },
          { type: 'regex', pattern: '^\\s*i\\s+(work|study)\\s+as\\s+.+$' },
          { type: 'regex', pattern: '^\\s*i\\s+am\\s+a\\s+.+$' }
        ],
        quickReplies: ['I work.', 'I study.', 'I work as a developer.'],
        focus: {
          hintEn: 'Try one of these patterns:',
          hintPt: 'Tente um destes modelos:',
          quickReplies: ['I work.', 'I study.', 'I work as a developer.']
        }
      },
      {
        id: 'phone',
        tutorEn: 'What is your phone number? (Use a fake number.)',
        translationPt: 'Qual é o seu número de telefone? (Use um número fictício.)',
        accept: [
          { type: 'regex', pattern: '^\\s*(my\\s+phone\\s+number\\s+is\\s+)?[+]?\\d[\\d\\s()-]{6,}\\s*\\.?\\s*$' }
        ],
        quickReplies: ['My phone number is +55 11 99999-9999.', "It's +55 21 98888-8888.", 'It is +1 202 555 0101.']
      }
    ]
  }
];

