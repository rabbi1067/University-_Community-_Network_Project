// Single HTTP API Client (DIP: all modules use api.js instead of raw fetch)
// Handles: credentials cookie, CSRF token header, timeout, AbortController, RFC 9457 errors.
import { API_BASE, REQUEST_TIMEOUT_MS } from './config.js';
import { isDemoActive, handleDemoRequest } from './demo-data.js';

let cachedCsrf = null;

function readCookie(name) {
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) return decodeURIComponent(trimmed.slice(prefix.length));
  }
  return null;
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

async function ensureCsrfToken(signal) {
  const fromCookie = readCookie('XSRF-TOKEN');
  if (fromCookie) return fromCookie;
  if (cachedCsrf) return cachedCsrf;
  try {
    const res = await fetch(`${API_BASE}/auth/csrf`, { credentials: 'include', signal });
    if (res.ok) {
      const data = await res.json();
      cachedCsrf = data.token || null;
      return cachedCsrf;
    }
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    // Backend may be offline in static preview
  }
  return null;
}

export class ApiError extends Error {
  constructor(status, code, message, fieldErrors = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export async function request(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  if (isDemoActive()) {
    return handleDemoRequest(method, path, options.body);
  }
  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeout || REQUEST_TIMEOUT_MS);

  if (options.signal) {
    options.signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  const headers = new Headers(options.headers || {});
  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const cleanPath = path.split('?')[0];
  const needsCsrf = isMutation && !CSRF_EXEMPT_PATHS.has(cleanPath);
  if (needsCsrf) {
    try {
      const token = await ensureCsrfToken(controller.signal);
      if (token) headers.set('X-XSRF-TOKEN', token);
    } catch (err) {
      if (err?.name === 'AbortError') {
        clearTimeout(timer);
        throw new ApiError(0, 'TIMEOUT', 'Request timed out or cancelled.');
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

    if (res.status === 204) return null;

    const text = await res.text();
    let payload = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = null;
    }

    if (!res.ok) {
      const fallback =
        res.status === 502 || res.status === 503 || res.status === 504
          ? 'Backend server is starting up or temporarily unavailable. Please wait a moment and try again.'
          : `Request failed (${res.status})`;
      const message = payload?.detail || payload?.message || fallback;
      throw new ApiError(res.status, payload?.code || 'HTTP_ERROR', message, payload?.fieldErrors || []);
    }
    return payload;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err.name === 'AbortError') throw new ApiError(0, 'TIMEOUT', 'Request timed out or cancelled.');
    throw new ApiError(0, 'NETWORK_ERROR', 'Unable to reach the backend server right now.');
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  get: (path, opts) => request(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => request(path, { ...opts, method: 'POST', body }),
  put: (path, body, opts) => request(path, { ...opts, method: 'PUT', body }),
  patch: (path, body, opts) => request(path, { ...opts, method: 'PATCH', body }),
  del: (path, opts) => request(path, { ...opts, method: 'DELETE' }),
};
