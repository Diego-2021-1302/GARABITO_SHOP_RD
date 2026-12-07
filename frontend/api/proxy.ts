import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  getRedisClient,
  readTunnelConfig,
} from '../lib/redisConfig.js';

const FALLBACK_API_URL = 'https://garabito-shop-rd.onrender.com';

async function getBaseUrl(): Promise<string> {
  const fallback = (process.env.GARABITO_API_URL || FALLBACK_API_URL).replace(/\/$/, '');
  try {
    const client = getRedisClient();
    if (!client) return fallback;
    const config = await readTunnelConfig(client);
    if (config) return config.baseUrl;
  } catch (error: unknown) {
    console.error(
      'Redis tunnel configuration read failed; using the configured API fallback.',
      error instanceof Error ? error.name : 'UnknownError',
    );
  }

  return fallback;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') return res.status(204).end();

  const configuredPath = req.query.__path;
  const pathParts = Array.isArray(configuredPath)
    ? configuredPath
    : [configuredPath].filter(Boolean);
  const path = pathParts.join('/');
  const query = new URLSearchParams();
  Object.entries(req.query).forEach(([key, value]) => {
    if (key === '__path') return;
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
    const requestOptions: RequestInit = {
      method: req.method,
      headers,
      body: hasBody ? JSON.stringify(req.body) : undefined,
      redirect: 'follow',
    };

    let response: Response;
    try {
      response = await fetch(target, requestOptions);
      if (
        ['GET', 'HEAD'].includes(req.method || '') &&
        response.status >= 500 &&
        baseUrl !== (process.env.GARABITO_API_URL || FALLBACK_API_URL).replace(/\/$/, '')
      ) {
        const fallbackBase = (process.env.GARABITO_API_URL || FALLBACK_API_URL).replace(/\/$/, '');
        response = await fetch(
          `${fallbackBase}/${normalizedPath}${query.size ? `?${query.toString()}` : ''}`,
          requestOptions,
        );
      }
    } catch (error: unknown) {
      const fallbackBase = (process.env.GARABITO_API_URL || FALLBACK_API_URL).replace(/\/$/, '');
      if (!['GET', 'HEAD'].includes(req.method || '') || baseUrl === fallbackBase) throw error;

      response = await fetch(
        `${fallbackBase}/${normalizedPath}${query.size ? `?${query.toString()}` : ''}`,
        requestOptions,
      );
    }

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
