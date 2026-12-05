import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Redis as UpstashRedis } from '@upstash/redis';
import IORedis from 'ioredis';

const KEY = 'garabito_shop:full_config';
let redisClient: UpstashRedis | any = null;

function getRedisClient() {
  if (redisClient) return redisClient;

  const restUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const restToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (restUrl && restToken) {
    redisClient = new UpstashRedis({ url: restUrl, token: restToken });
    return redisClient;
  }

  const redisUrl = process.env.REDIS_URL || process.env.KV_URL;
  if (!redisUrl) return null;

  if (redisUrl.startsWith('https://')) {
    redisClient = new UpstashRedis({
      url: redisUrl,
      token: process.env.REDIS_TOKEN || process.env.KV_REST_API_TOKEN || '',
    });
    return redisClient;
  }

  const Constructor: any = (IORedis as any).default || IORedis;
  redisClient = new Constructor(redisUrl, {
    connectTimeout: 8000,
    maxRetriesPerRequest: 1,
    lazyConnect: true,
  });
  return redisClient;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'OPTIONS') return res.status(200).end();
  const client = getRedisClient();
  if (!client) return res.status(500).json({ error: 'Redis is not configured' });

  try {
    if (req.method === 'GET') {
      const saved = await client.get(KEY);
      if (!saved) return res.status(200).json({ baseUrl: '', frontendUrl: '', updated_at: null });
      return res.status(200).json(typeof saved === 'string' ? JSON.parse(saved) : saved);
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      if (!body.baseUrl) return res.status(400).json({ error: 'baseUrl is required' });

      const config = {
        baseUrl: String(body.baseUrl).trim().replace(/\/$/, ''),
        frontendUrl: String(body.frontendUrl || '').trim().replace(/\/$/, ''),
        updated_at: new Date().toISOString(),
      };
      await client.set(KEY, JSON.stringify(config));
      return res.status(200).json({ success: true, config });
    }
  } catch (error: any) {
    return res.status(500).json({ error: 'Redis error', details: error.message });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
