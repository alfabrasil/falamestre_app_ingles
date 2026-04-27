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
  if (!safeUserText) throw new Error('Empty message');

  const safeMessages = normalizeMessages(messages);

  const response = await fetch('/api/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userName: safeUserName,
      topicTitle: safeTopicTitle,
      messages: safeMessages,
      userText: safeUserText
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    const message = err?.error ? String(err.error) : 'API Error';
    throw new Error(message);
  }

  const data = await response.json();

  return {
    reply: clampString(data.reply, 800),
    translation: clampString(data.translation, 1200),
    correction: clampString(data.correction || '', 800),
    explanation: clampString(data.explanation || '', 1000),
    quickReplies: Array.isArray(data.quickReplies)
      ? data.quickReplies.map((s) => clampString(s, 120)).filter(Boolean).slice(0, 3)
      : []
  };
}

