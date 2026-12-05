const CONFIG_KEY = 'garabito_api_base_url';

export async function initializeApiConfig(): Promise<string> {
  try {
    const response = await fetch(`/api/config-url?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!response.ok) return '';

    const data = await response.json();
    const baseUrl = String(data?.baseUrl || '').trim().replace(/\/$/, '');
    if (baseUrl) {
      localStorage.setItem(CONFIG_KEY, baseUrl);
      return baseUrl;
    }
  } catch {
    // The normal /api proxy remains available in local development.
  }
  return '';
}

export function getPersistedApiBaseUrl(): string {
  return (localStorage.getItem(CONFIG_KEY) || '').replace(/\/$/, '');
}
