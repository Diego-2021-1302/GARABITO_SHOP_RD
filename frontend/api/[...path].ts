import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Redis as UpstashRedis } from '@upstash/redis';
import IORedis from 'ioredis';

const KEY = 'garabito_shop:full_config';

async function getBaseUrl(): Promise<string> {
  const restUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const restToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  let saved: any = null;
  if (restUrl && restToken) {
    const redis = new UpstashRedis({ url: restUrl, token: restToken });
    saved = await redis.get(KEY);
  } else {
    const redisUrl = process.env.REDIS_URL || process.env.KV_URL;
    if (redisUrl && !redisUrl.startsWith('https://')) {
      const Constructor: any = (IORedis as any).default || IORedis;
      const redis = new Constructor(redisUrl, { connectTimeout: 8000, maxRetriesPerRequest: 1 });
      try {
        saved = await redis.get(KEY);
      } finally {
        await redis.quit();
      }
    }
  }

  const config = typeof saved === 'string' ? JSON.parse(saved) : saved;
  return String(config?.baseUrl || process.env.GARABITO_API_URL || 'https://api-garabito.onrender.com').replace(/\/$/, '');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') return res.status(204).end();

  const pathParts = Array.isArray(req.query.path) ? req.query.path : [req.query.path].filter(Boolean);
  const path = pathParts.join('/');
  const query = new URLSearchParams();
  Object.entries(req.query).forEach(([key, value]) => {
    if (key === 'path') return;
    if (Array.isArray(value)) value.forEach((item) => query.append(key, item));
    else if (value !== undefined) query.append(key, value);
  });

  try {
    const baseUrl = await getBaseUrl();
    const normalizedPath = path.startsWith('storage/') ? path : `api/${path}`;
    const target = `${baseUrl}/${normalizedPath}${query.size ? `?${query.toString()}` : ''}`;
    const headers = new Headers();
    Object.entries(req.headers).forEach(([key, value]) => {
      if (!['host', 'connection', 'content-length'].includes(key.toLowerCase()) && value) {
        headers.set(key, Array.isArray(value) ? value.join(', ') : value);
      }
    });

    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    const response = await fetch(target, {
      method: req.method,
      headers,
      body: hasBody ? JSON.stringify(req.body) : undefined,
      redirect: 'follow',
    });

    response.headers.forEach((value, key) => {
      if (!['content-encoding', 'transfer-encoding', 'content-length'].includes(key.toLowerCase())) {
        res.setHeader(key, value);
      }
    });
    res.status(response.status);
    res.send(Buffer.from(await response.arrayBuffer()));
  } catch (error: any) {
    res.status(502).json({ error: 'Backend unavailable', details: error.message });
  }
}
