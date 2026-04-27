function parseIntEnv(name, fallback) {
  const v = Number(process.env[name]);
  return Number.isFinite(v) ? v : fallback;
}

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || '';
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || '';
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

async function upstashCmd(path) {
  const cfg = getRedisConfig();
  if (!cfg) throw new Error('Upstash not configured');
  const resp = await fetch(`${cfg.url}${path}`, {
    headers: { Authorization: `Bearer ${cfg.token}` }
  });
  const data = await resp.json().catch(() => null);
  if (!resp.ok) {
    const err = new Error(data?.error || 'Upstash error');
    err.statusCode = 500;
    throw err;
  }
  return data;
}

function keySafe(value) {
  return String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9:._-]/g, '_')
    .slice(0, 120);
}

function getClientIp(req) {
  const xff = req?.headers?.['x-forwarded-for'];
  const raw = Array.isArray(xff) ? xff[0] : xff;
  const fromHeader = raw ? String(raw).split(',')[0].trim() : '';
  const fromSocket = req?.socket?.remoteAddress ? String(req.socket.remoteAddress) : '';
  const ip = fromHeader || fromSocket || 'unknown';
  return ip.startsWith('::ffff:') ? ip.slice(7) : ip;
}

function nowSec() {
  return Math.floor(Date.now() / 1000);
}

const memoryBuckets = new Map();

function memoryHit(key, max, windowSec) {
  const now = nowSec();
  const existing = memoryBuckets.get(key);
  const resetAt = existing && existing.resetAt > now ? existing.resetAt : now + windowSec;
  const count = existing && existing.resetAt > now ? existing.count + 1 : 1;
  memoryBuckets.set(key, { count, resetAt });
  const remaining = Math.max(0, max - count);
  return { allowed: count <= max, remaining, resetAt, limit: max };
}

async function upstashHit(key, max, windowSec) {
  const k = keySafe(key);
  const countData = await upstashCmd(`/incr/${encodeURIComponent(k)}`);
  const count = Number(countData?.result) || 0;
  if (count === 1) {
    await upstashCmd(`/expire/${encodeURIComponent(k)}/${windowSec}`);
  }
  const remaining = Math.max(0, max - count);
  const resetAt = nowSec() + windowSec;
  return { allowed: count <= max, remaining, resetAt, limit: max };
}

export async function rateLimitByIp(req) {
  const windowSec = parseIntEnv('RATE_LIMIT_WINDOW_S', 60);
  const max = parseIntEnv('RATE_LIMIT_MAX', 12);
  const ip = getClientIp(req);
  const key = `rl:gemini:${keySafe(ip)}:${Math.floor(nowSec() / windowSec)}`;

  const useUpstash = Boolean(getRedisConfig());
  const result = useUpstash ? await upstashHit(key, max, windowSec) : memoryHit(key, max, windowSec);

  return { ...result, ip };
}

