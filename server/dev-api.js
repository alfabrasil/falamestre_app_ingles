import http from 'node:http';
import { assertOriginAllowed, geminiGenerate } from '../api/_lib/gemini.js';
import { rateLimitByIp } from '../api/_lib/rateLimit.js';
import { trackGeminiMetrics } from '../api/_lib/metrics.js';

const port = Number(process.env.API_PORT) || 8787;

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 2_000_000) reject(new Error('Payload too large'));
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

const server = http.createServer(async (req, res) => {
  if (!req.url || !req.method) {
    sendJson(res, 400, { error: 'Bad request' });
    return;
  }

  if (req.url !== '/api/gemini') {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    assertOriginAllowed(req.headers.origin);
    const rl = await rateLimitByIp(req);
    res.setHeader('X-RateLimit-Limit', String(rl.limit));
    res.setHeader('X-RateLimit-Remaining', String(rl.remaining));
    res.setHeader('X-RateLimit-Reset', String(rl.resetAt));
    if (!rl.allowed) {
      sendJson(res, 429, { error: 'Limite de requisições excedido. Aguarde um pouco e tente novamente.', code: 'RATE_LIMIT' });
      return;
    }
    const raw = await readBody(req);
    const body = raw ? JSON.parse(raw) : {};
    const { userName, topicTitle, messages, userText } = body || {};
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
    sendJson(res, 200, result);
  } catch (error) {
    const statusCode = Number(error?.statusCode) || 500;
    const message = error?.message || 'Internal error';
    const code =
      statusCode === 429 ? 'UPSTREAM_RATE_LIMIT' :
      statusCode === 403 ? 'FORBIDDEN' :
      statusCode === 400 ? 'BAD_REQUEST' :
      statusCode === 401 ? 'UNAUTHORIZED' :
      'INTERNAL';
    sendJson(res, statusCode, { error: message, code });
  }
});

server.listen(port, '127.0.0.1');

