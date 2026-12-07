import { Redis as UpstashRedis } from '@upstash/redis';
import IORedis from 'ioredis';

export const TUNNEL_CONFIG_KEY = 'garabito_shop_rd:frontend:full_config';

export interface RedisConfigClient {
  get: (key: string) => Promise<unknown>;
  set: (key: string, value: string) => Promise<unknown>;
}

let redisClient: RedisConfigClient | null = null;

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
