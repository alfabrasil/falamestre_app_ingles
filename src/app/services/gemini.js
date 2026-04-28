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

export async function generateGeminiResponse({ userName, topicTitle, messages, userText }) {
  const safeUserName = clampString(userName, 40);
  const safeTopicTitle = clampString(topicTitle, 60) || 'Conversação Geral';
  const safeUserText = clampString(userText, 600);
  if (!safeUserText) {
    const error = new Error('Mensagem vazia');
    error.code = 'EMPTY_MESSAGE';
    error.statusCode = 400;
    throw error;
  }

  const safeMessages = normalizeMessages(messages);

  let response;
  try {
    response = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userName: safeUserName,
        topicTitle: safeTopicTitle,
        messages: safeMessages,
        userText: safeUserText
      })
    });
  } catch {
    const error = new Error('Falha de rede ao chamar /api/gemini');
    error.code = 'NETWORK';
    error.statusCode = 0;
    throw error;
  }

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    const message = err?.error ? String(err.error) : 'API Error';
    const error = new Error(message);
    error.code = err?.code ? String(err.code) : 'API_ERROR';
    error.statusCode = response.status;
    throw error;
  }

  const data = await response.json();
  const reply = clampString(data.reply, 800);
  const translation = clampString(data.translation, 1200);
  if (!reply || !translation) {
    const error = new Error('Resposta inválida do servidor');
    error.code = 'BAD_RESPONSE';
    error.statusCode = 502;
    throw error;
  }

  return {
    reply,
    translation,
    correction: clampString(data.correction || '', 800),
    explanation: clampString(data.explanation || '', 1000),
    quickReplies: Array.isArray(data.quickReplies)
      ? data.quickReplies.map((s) => clampString(s, 120)).filter(Boolean).slice(0, 3)
      : []
  };
}

