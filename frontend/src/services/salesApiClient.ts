const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');
const STAFF_TOKEN_KEY = 'g6_staff_auth_token_v1';

export function getStaffToken(): string | null {
  try {
    return localStorage.getItem(STAFF_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStaffToken(token: string | null) {
  try {
    if (token) localStorage.setItem(STAFF_TOKEN_KEY, token);
    else localStorage.removeItem(STAFF_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export async function salesApiRequest<T = unknown>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    auth?: boolean;
  } = {}
): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth) {
    const token = getStaffToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    const msg =
      typeof data === 'object' && data && 'message' in data
        ? String((data as { message?: string }).message)
        : `Request failed (${response.status})`;
    throw new Error(msg);
  }

  return data as T;
}

export async function downloadSalesCsvFromApi(params?: {
  q?: string;
  status?: string;
  method?: string;
}): Promise<boolean> {
  const token = getStaffToken();
  if (!token) return false;
  const qs = new URLSearchParams();
  if (params?.q) qs.set('q', params.q);
  if (params?.status && params.status !== 'All') qs.set('status', params.status);
  if (params?.method && params.method !== 'All') qs.set('method', params.method);
  const queryStr = qs.toString() ? `?${qs.toString()}` : '';

  const res = await fetch(`${API_BASE_URL}/sales/orders/export${queryStr}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return false;

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `course-sales-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}
