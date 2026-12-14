const rawApiBase = (import.meta.env.VITE_API_BASE_URL || '').trim();
export const API_BASE_URL = rawApiBase.replace(/\/$/, '');

export function resolveApiUrl(endpointPath: string): string {
  const normalized = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalized}` : normalized;
}

export async function safeApiFetchJson<T = Record<string, unknown>>(
  endpointPath: string,
  options?: RequestInit
): Promise<T | null> {
  try {
    const resp = await fetch(resolveApiUrl(endpointPath), options);
    if (!resp.ok) return null;
    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    return (await resp.json()) as T;
  } catch {
    return null;
  }
}
