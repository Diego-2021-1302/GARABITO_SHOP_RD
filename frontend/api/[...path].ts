import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getRedisClient, TUNNEL_CONFIG_KEY } from '../lib/redisConfig';

async function getBaseUrl(): Promise<string> {
  let saved: any = null;
  const client = getRedisClient();
  if (client) saved = await client.get(TUNNEL_CONFIG_KEY);

  const config = typeof saved === 'string' ? JSON.parse(saved) : saved;
  return String(config?.baseUrl || process.env.GARABITO_API_URL || 'https://garabito-shop-rd.onrender.com').replace(/\/$/, '');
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
  } catch (error: unknown) {
    console.error('API proxy request failed.', error instanceof Error ? error.name : 'UnknownError');
    res.status(502).json({ error: 'Backend unavailable' });
  }
}
