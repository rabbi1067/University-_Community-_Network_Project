import { API_BASE, REQUEST_TIMEOUT_MS } from './config';
import { isDemoActive, handleDemoRequest } from './demo-data.js';

let cachedCsrf: string | null = null;

// In-memory Stale-While-Revalidate cache for instant 0ms sidebar tab transitions
const API_GET_CACHE = new Map<string, { ts: number; data: unknown }>();
const API_GET_CACHE_TTL_MS = 120_000;

export function readCached<T = any>(path: string): T | null {
  if (isDemoActive()) {
    try {
      const data = handleDemoRequest('GET', path);
      return (data ?? null) as T;
    } catch {
      return null;
    }
  }
  const hit = API_GET_CACHE.get(path);
  if (!hit || Date.now() - hit.ts > API_GET_CACHE_TTL_MS) return null;
  return hit.data as T;
}

export function clearApiCache() {
  API_GET_CACHE.clear();
}

const CSRF_EXEMPT_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/google',
  '/auth/password/forgot',
  '/auth/password/reset',
  '/auth/email/resend',
  '/auth/email/verify',
]);

export function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  for (const part of document.cookie.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) return decodeURIComponent(trimmed.slice(prefix.length));
  }
  return null;
}

async function ensureCsrfToken(signal: AbortSignal): Promise<string | null> {
  const fromCookie = readCookie('XSRF-TOKEN');
  if (fromCookie) return fromCookie;
  if (cachedCsrf) return cachedCsrf;
  try {
    const res = await fetch(`${API_BASE}/auth/csrf`, { credentials: 'include', signal });
    if (res.ok) {
      const data = await res.json();
      cachedCsrf = data?.token || null;
      return cachedCsrf;
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
  }
  return null;
}

export class ApiError extends Error {
  status: number;
  code: string;
  requestId?: string;
  fieldErrors: Array<{ field: string; message: string }>;

  constructor(status: number, code: string, message: string, fieldErrors = [], requestId?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.fieldErrors = fieldErrors;
  }
}

function friendlyHttpMessage(status: number): string {
  switch (status) {
    case 400: return 'Please check the submitted fields and try again.';
    case 401: return 'Please sign in to continue.';
    case 403: return 'You do not have permission to perform this action.';
    case 404: return 'The requested resource could not be found.';
    case 409: return 'This action conflicts with the current record state. Please refresh and try again.';
    case 422: return 'This request could not be processed due to validation or policy rules.';
    case 429: return 'Too many requests. Please wait a moment and try again.';
    case 502:
    case 503:
    case 504:
      return 'Backend server is starting up or temporarily unavailable. Please wait a moment and try again.';
    default:
      return `Request failed (${status})`;
  }
}

export interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeout?: number;
}

export async function request<T = any>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  if (isDemoActive()) {
    return (await handleDemoRequest(method, path, options.body)) as T;
  }

  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method);
  const cleanPath = path.split('?')[0];
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), options.timeout || REQUEST_TIMEOUT_MS);

  if (options.signal) {
    options.signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  const headers = new Headers(options.headers || {});
  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('X-Request-Id')) {
    const reqId = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
    headers.set('X-Request-Id', reqId);
  }

  if (isMutation && !CSRF_EXEMPT_PATHS.has(cleanPath)) {
    try {
      const token = await ensureCsrfToken(controller.signal);
      if (token) headers.set('X-XSRF-TOKEN', token);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        clearTimeout(timer);
        throw new ApiError(0, 'TIMEOUT', 'Request timed out. Please try again.');
      }
    }
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: 'include',
      signal: controller.signal,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

    if (cleanPath === '/auth/logout' || cleanPath === '/auth/login' || cleanPath === '/auth/google') {
      cachedCsrf = null;
      clearApiCache();
    }
    if (res.status === 204) {
      if (isMutation) clearApiCache();
      return null as T;
    }

    const text = await res.text();
    let payload: any = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = null;
    }

    if (!res.ok) {
      const reqId = res.headers.get('x-request-id') || payload?.requestId || undefined;
      const fallback = friendlyHttpMessage(res.status);
      const safeDetail = payload?.detail || payload?.message || fallback;
      throw new ApiError(res.status, payload?.code || 'HTTP_ERROR', safeDetail, payload?.fieldErrors || [], reqId);
    }

    if (method === 'GET') {
      API_GET_CACHE.set(path, { ts: Date.now(), data: payload });
    } else if (isMutation) {
      clearApiCache();
    }
    return payload as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if ((err as Error)?.name === 'AbortError') {
      throw new ApiError(0, 'TIMEOUT', 'Request timed out or cancelled.');
    }
    throw new ApiError(0, 'NETWORK_ERROR', 'Unable to reach the backend server right now.');
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  get: <T = any>(path: string, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...opts, method: 'GET' }),
  post: <T = any>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...opts, method: 'POST', body }),
  put: <T = any>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...opts, method: 'PUT', body }),
  patch: <T = any>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...opts, method: 'PATCH', body }),
  del: <T = any>(path: string, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...opts, method: 'DELETE' }),
};

const PUB_CACHE_PREFIX = 'ucn-pub-v2:';
const PUB_CACHE_TTL_MS = 60_000;

export function readPublicCache<T>(path: string): T | null {
  try {
    const raw = sessionStorage.getItem(PUB_CACHE_PREFIX + path);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || Date.now() - parsed.ts > PUB_CACHE_TTL_MS) return null;
    return parsed.data as T;
  } catch {
    return null;
  }
}

export function writePublicCache(path: string, data: unknown) {
  try {
    sessionStorage.setItem(PUB_CACHE_PREFIX + path, JSON.stringify({ ts: Date.now(), data }));
  } catch { /* ignore */ }
}

export async function fetchPublic<T = any[]>(path: string): Promise<T> {
  try {
    const data = await request<T>(path, { method: 'GET' });
    writePublicCache(path, data);
    return data;
  } catch {
    return [] as unknown as T;
  }
}
