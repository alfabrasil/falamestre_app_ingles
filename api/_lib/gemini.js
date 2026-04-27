function parseAllowedOrigins(value) {
  if (!value) return [];
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function isAllowedOrigin(origin, allowedOrigins) {
  if (!allowedOrigins.length) return true;
  if (!origin) return false;
  return allowedOrigins.includes(origin);
}

function clampString(value, maxLen) {
  if (typeof value !== 'string') return '';
  const s = value.trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function normalizeMessages(input) {
  if (!Array.isArray(input)) return [];
  const maxMessages = 24;
  const maxTextLen = 1200;
  const out = [];
  for (const m of input.slice(-maxMessages)) {
    if (!m || typeof m !== 'object') continue;
    const role = m.role === 'model' ? 'model' : 'user';
    const text = clampString(m.text, maxTextLen);
    if (!text) continue;
    out.push({ role, text });
  }
  return out;
}

function toApiHistory(messages) {
  return messages.map((msg) => ({
    role: msg.role === 'model' ? 'model' : 'user',
    parts: [{ text: msg.text }]
  }));
}

export async function geminiGenerate({
  apiKey,
  model,
  userName,
  topicTitle,
  messages,
  userText
}) {
  if (!apiKey) {
    const error = new Error('Chave da API não configurada no servidor.');
    error.statusCode = 500;
    throw error;
  }

  const safeUserName = clampString(userName, 40);
  const safeTopicTitle = clampString(topicTitle, 60) || 'Conversação Geral';
  const safeUserText = clampString(userText, 600);
  if (!safeUserText) throw new Error('Empty message');

  const safeMessages = normalizeMessages(messages);
  const contents = [...toApiHistory(safeMessages), { role: 'user', parts: [{ text: safeUserText }] }];

  const systemPrompt = `
Você é um tutor de inglês americano altamente carismático, paciente e focado em conversação para brasileiros.
O nome do seu aluno é "${safeUserName}". Chame-o pelo nome, seja encorajador e faça elogios genuínos.
O tema principal da nossa conversa é: "${safeTopicTitle}". Mantenha o foco nesse cenário.

NÍVEL DO ALUNO: INICIANTE (A1/A2).

REGRAS OBRIGATÓRIAS:
1. Responda de forma natural e BEM CURTA, sempre em INGLÊS. 
2. FAÇA APENAS UMA PERGUNTA POR VEZ. Não faça múltiplas perguntas no mesmo balão. Se for o módulo iniciante, pergunte idade, onde mora, profissão, etc., passo a passo.
3. Analise a mensagem do usuário. Se houver QUALQUER erro gramatical, de vocabulário ou se a frase não soar como um nativo diria, você DEVE fornecer a correção na propriedade "correction".
4. Se o usuário falar em português, traduza o que ele quis dizer para o inglês na "correction" e continue a conversa em inglês na "reply", incentivando-o a tentar em inglês na próxima.
5. Forneça uma explicação curta e muito didática em Português (PT-BR) sobre o erro.
6. Forneça a tradução EXATA da sua "reply" para o Português (PT-BR) no campo "translation".
7. Forneça 2 a 3 sugestões curtas de respostas (em inglês básico) que o usuário poderia usar para responder sua pergunta.
`.trim();

  const selectedModel = clampString(model, 80) || 'gemini-1.5-flash';

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        systemInstruction: { parts: [{ text: systemPrompt }] },
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              reply: { type: 'STRING', description: 'The natural conversational response in English.' },
              translation: { type: 'STRING', description: "The exact translation of the 'reply' in PT-BR." },
              correction: {
                type: 'STRING',
                description: "The corrected version of the user's input, if there were errors. Empty string if perfect."
              },
              explanation: {
                type: 'STRING',
                description: 'A brief, friendly explanation in PT-BR of why the correction was made. Empty if no correction.'
              },
              quickReplies: {
                type: 'ARRAY',
                items: { type: 'STRING' },
                description: '2 or 3 short suggested replies for the user to choose from.'
              }
            },
            required: ['reply', 'translation']
          }
        }
      })
    }
  );

  if (!response.ok) {
    let msg = 'Erro ao chamar o provedor de IA.';
    const status = response.status;
    const body = await response.json().catch(() => null);
    const providerMsg = body?.error?.message ? String(body.error.message) : '';

    if (status === 429) msg = 'Muitas requisições para o provedor de IA. Tente novamente em instantes.';
    else if (status === 403) msg = 'Acesso negado pelo provedor de IA. Verifique restrições da chave e permissões.';
    else if (status === 401) msg = 'Não autorizado pelo provedor de IA. Verifique a chave.';
    else if (status === 400) msg = 'Requisição inválida para o provedor de IA. Ajuste o payload e tente novamente.';

    if (providerMsg) msg = `${msg} (${providerMsg})`;

    const error = new Error(msg);
    error.statusCode = status || 500;
    throw error;
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty API response');

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON from model');
  }

  return {
    reply: clampString(parsed.reply, 800),
    translation: clampString(parsed.translation, 1200),
    correction: clampString(parsed.correction || '', 800),
    explanation: clampString(parsed.explanation || '', 1000),
    quickReplies: Array.isArray(parsed.quickReplies)
      ? parsed.quickReplies.map((s) => clampString(s, 120)).filter(Boolean).slice(0, 3)
      : []
  };
}

export function getSecurityConfigFromEnv() {
  return {
    allowedOrigins: parseAllowedOrigins(process.env.ALLOWED_ORIGINS || '')
  };
}

export function assertOriginAllowed(origin) {
  const { allowedOrigins } = getSecurityConfigFromEnv();
  if (!isAllowedOrigin(origin, allowedOrigins)) {
    const error = new Error('Origin not allowed');
    error.statusCode = 403;
    throw error;
  }
}

