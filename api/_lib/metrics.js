function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || '';
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || '';
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

async function upstashCmd(path) {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  const resp = await fetch(`${cfg.url}${path}`, {
    headers: { Authorization: `Bearer ${cfg.token}` }
  });
  if (!resp.ok) return null;
  return resp.json().catch(() => null);
}

function ymdUtc() {
  const d = new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

export function estimateTokensFromText(text) {
  if (!text || typeof text !== 'string') return 0;
  const s = text.trim();
  if (!s) return 0;
  return Math.max(1, Math.ceil(s.length / 4));
}

export async function trackGeminiMetrics({ inputText, outputText }) {
  const cfg = getRedisConfig();
  if (!cfg) return;

  const day = ymdUtc();
  const requestsKey = `m:gemini:req:${day}`;
  const tokensKey = `m:gemini:tok:${day}`;
  const tokens = estimateTokensFromText(inputText) + estimateTokensFromText(outputText);

  await upstashCmd(`/incr/${encodeURIComponent(requestsKey)}`);
  if (tokens > 0) await upstashCmd(`/incrby/${encodeURIComponent(tokensKey)}/${tokens}`);
}

