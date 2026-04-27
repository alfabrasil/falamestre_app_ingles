import { assertOriginAllowed, geminiGenerate } from './_lib/gemini.js';
import { rateLimitByIp } from './_lib/rateLimit.js';
import { trackGeminiMetrics } from './_lib/metrics.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    assertOriginAllowed(req.headers.origin);
    const rl = await rateLimitByIp(req);
    res.setHeader('X-RateLimit-Limit', String(rl.limit));
    res.setHeader('X-RateLimit-Remaining', String(rl.remaining));
    res.setHeader('X-RateLimit-Reset', String(rl.resetAt));
    if (!rl.allowed) {
      res.status(429).json({ error: 'Limite de requisições excedido. Aguarde um pouco e tente novamente.', code: 'RATE_LIMIT' });
      return;
    }

    const { userName, topicTitle, messages, userText } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY || '';
    const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';

    const result = await geminiGenerate({
      apiKey,
      model,
      userName,
      topicTitle,
      messages,
      userText
    });

    await trackGeminiMetrics({ inputText: userText, outputText: result?.reply });
    res.status(200).json(result);
  } catch (error) {
    const statusCode = Number(error?.statusCode) || 500;
    const message = error?.message || 'Internal error';
    const code =
      statusCode === 429 ? 'UPSTREAM_RATE_LIMIT' :
      statusCode === 403 ? 'FORBIDDEN' :
      statusCode === 400 ? 'BAD_REQUEST' :
      statusCode === 401 ? 'UNAUTHORIZED' :
      'INTERNAL';
    res.status(statusCode).json({ error: message, code });
  }
}

