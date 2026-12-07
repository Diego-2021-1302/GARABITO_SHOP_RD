const CONFIG_KEY = 'garabito_api_base_url';

export async function initializeApiConfig(): Promise<string> {
  try {
    const response = await fetch(`/api/config-url?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!response.ok) {
      localStorage.removeItem(CONFIG_KEY);
      console.error(`API config endpoint returned HTTP ${response.status}; using the configured API fallback.`);
      return '';
    }

    const data = await response.json();
    const configuredUrl = String(data?.baseUrl || '').trim();
    if (!configuredUrl) {
      localStorage.removeItem(CONFIG_KEY);
      return '';
    }
    const parsedUrl = new URL(configuredUrl);
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      throw new Error('API base URL must use HTTP or HTTPS.');
    }
    const baseUrl = parsedUrl.toString().replace(/\/$/, '');
    localStorage.setItem(CONFIG_KEY, baseUrl);
    return baseUrl;
  } catch {
    localStorage.removeItem(CONFIG_KEY);
    console.error('Unable to load the Cloudflare API URL; using the configured API fallback.');
  }
  return '';
}

export function getPersistedApiBaseUrl(): string {
  return (localStorage.getItem(CONFIG_KEY) || '').replace(/\/$/, '');
}
