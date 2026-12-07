import type { VercelRequest, VercelResponse } from '@vercel/node';
import { timingSafeEqual } from 'node:crypto';
import { getRedisClient, TUNNEL_CONFIG_KEY } from '../lib/redisConfig';

function hasValidSyncToken(req: VercelRequest): boolean {
  const expected = process.env.GARABITO_CONFIG_SYNC_TOKEN;
  const authorization = req.headers.authorization;
  const provided = Array.isArray(authorization) ? authorization[0] : authorization;
  const token = provided?.startsWith('Bearer ') ? provided.slice(7) : '';

  if (!expected || !token) return false;
  const expectedBuffer = Buffer.from(expected);
  const tokenBuffer = Buffer.from(token);
  return expectedBuffer.length === tokenBuffer.length && timingSafeEqual(expectedBuffer, tokenBuffer);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method === 'POST' && !hasValidSyncToken(req)) {
    return res.status(process.env.GARABITO_CONFIG_SYNC_TOKEN ? 401 : 503)
      .json({ error: 'Authorized config sync is required' });
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const client = getRedisClient();
    if (!client) return res.status(500).json({ error: 'Redis is not configured' });

    if (req.method === 'GET') {
      const saved = await client.get(TUNNEL_CONFIG_KEY);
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
      await client.set(TUNNEL_CONFIG_KEY, JSON.stringify(config));
      return res.status(200).json({ success: true, config });
    }
  } catch (error: unknown) {
    console.error(
      'Redis tunnel configuration request failed.',
      error instanceof Error ? error.name : 'UnknownError',
    );
    return res.status(500).json({ error: 'Redis configuration is unavailable' });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
