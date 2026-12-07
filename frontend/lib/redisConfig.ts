import { Redis as UpstashRedis } from '@upstash/redis';
import { Redis as IORedis } from 'ioredis';

export const TUNNEL_CONFIG_KEY = 'garabito-shop-rd-database-garabito_shop:full_config';
export const LEGACY_TUNNEL_CONFIG_KEYS = [
  'garabito_shop_rd:frontend:full_config',
] as const;

export interface RedisConfigClient {
  get: (key: string) => Promise<unknown>;
  set: (key: string, value: string) => Promise<unknown>;
}

export interface TunnelConfig {
  baseUrl: string;
  frontendUrl?: string;
  updated_at?: string | null;
}

let redisClient: RedisConfigClient | null = null;
const FALLBACK_API_HOST = 'garabito-shop-rd.onrender.com';

export function normalizeTunnelBaseUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;

  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:') return null;

    let configuredFallbackHost = FALLBACK_API_HOST;
    if (process.env.GARABITO_API_URL) {
      try {
        configuredFallbackHost = new URL(process.env.GARABITO_API_URL).hostname;
      } catch {
        configuredFallbackHost = FALLBACK_API_HOST;
      }
    }
    const allowedHosts = (process.env.GARABITO_ALLOWED_API_HOSTS || '')
      .split(',')
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean);
    const allowed = url.hostname.endsWith('.trycloudflare.com')
      || url.hostname === configuredFallbackHost
      || url.hostname === FALLBACK_API_HOST
      || allowedHosts.includes(url.hostname.toLowerCase());

    return allowed ? url.toString().replace(/\/api\/?$/, '').replace(/\/$/, '') : null;
  } catch {
    return null;
  }
}

const createRestClient = (url: string, token: string): RedisConfigClient => {
  const client = new UpstashRedis({ url, token });
  return {
    get: (key) => client.get<unknown>(key),
    set: (key, value) => client.set(key, value),
  };
};

const createRedisProtocolClient = (url: string): RedisConfigClient => {
  const client = new IORedis(url, {
    connectTimeout: 8000,
    maxRetriesPerRequest: 1,
    lazyConnect: true,
  });
  return {
    get: (key) => client.get(key),
    set: (key, value) => client.set(key, value),
  };
};

export function getRedisClient(): RedisConfigClient | null {
  if (redisClient) return redisClient;

  const projectRestUrl = process.env.GARABITO_UPSTASH_REDIS_REST_URL;
  const projectRestToken = process.env.GARABITO_UPSTASH_REDIS_REST_TOKEN;
  if (projectRestUrl || projectRestToken) {
    if (!projectRestUrl || !projectRestToken) {
      throw new Error('Garabito Upstash REST URL and token must be configured together.');
    }
    redisClient = createRestClient(projectRestUrl, projectRestToken);
    return redisClient;
  }

  const projectRedisUrl = process.env.GARABITO_REDIS_URL;
  if (projectRedisUrl) {
    if (projectRedisUrl.startsWith('https://')) {
      if (!projectRestToken) {
        throw new Error('GARABITO_UPSTASH_REDIS_REST_TOKEN is required for a Garabito REST URL.');
      }
      redisClient = createRestClient(projectRedisUrl, projectRestToken);
    } else {
      redisClient = createRedisProtocolClient(projectRedisUrl);
    }
    return redisClient;
  }

  const restUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const restToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (restUrl || restToken) {
    if (!restUrl || !restToken) {
      throw new Error('Upstash REST URL and token must be configured together.');
    }
    redisClient = createRestClient(restUrl, restToken);
    return redisClient;
  }

  const redisUrl = process.env.REDIS_URL || process.env.KV_URL;
  if (!redisUrl) return null;

  if (redisUrl.startsWith('https://')) {
    const token = process.env.UPSTASH_REDIS_REST_TOKEN
      || process.env.KV_REST_API_TOKEN
      || process.env.REDIS_TOKEN;
    if (!token) {
      throw new Error('An Upstash REST token is required for the configured REST URL.');
    }
    redisClient = createRestClient(redisUrl, token);
  } else {
    redisClient = createRedisProtocolClient(redisUrl);
  }

  return redisClient;
}

function parseTunnelConfig(value: unknown): TunnelConfig | null {
  try {
    const config = typeof value === 'string' ? JSON.parse(value) : value;
    if (!config || typeof config !== 'object' || Array.isArray(config)) return null;

    const record = config as Record<string, unknown>;
    const baseUrl = normalizeTunnelBaseUrl(record.baseUrl);
    if (!baseUrl) return null;

    return {
      baseUrl,
      frontendUrl: typeof record.frontendUrl === 'string'
        ? record.frontendUrl
        : '',
      updated_at: typeof record.updated_at === 'string'
        ? record.updated_at
        : null,
    };
  } catch {
    return null;
  }
}

export async function readTunnelConfig(client: RedisConfigClient): Promise<TunnelConfig | null> {
  let latest: TunnelConfig | null = null;
  let latestTimestamp = Number.NEGATIVE_INFINITY;

  for (const key of [TUNNEL_CONFIG_KEY, ...LEGACY_TUNNEL_CONFIG_KEYS]) {
    const config = parseTunnelConfig(await client.get(key));
    if (!config) continue;

    const parsedTimestamp = config.updated_at ? Date.parse(config.updated_at) : Number.NEGATIVE_INFINITY;
    const timestamp = Number.isFinite(parsedTimestamp) ? parsedTimestamp : Number.NEGATIVE_INFINITY;
    if (!latest || timestamp > latestTimestamp) {
      latest = config;
      latestTimestamp = timestamp;
    }
  }

  return latest;
}
