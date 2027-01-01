import { API_BASE } from './config';
import { readCookie } from './api';
import { isDemoActive } from './demo-data.js';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export const DEFAULT_ASSOC_COVERS: Record<string, string> = {
  dhaka: '/assets/ucn-assoc-dhaka.jpg',
  rajshahi: '/assets/ucn-assoc-rajshahi.jpg',
  chattogram: '/assets/ucn-assoc-chattogram.jpg',
  khulna: '/assets/ucn-assoc-khulna.jpg',
  rangpur: '/assets/ucn-assoc-rangpur.jpg',
  barishal: '/assets/ucn-assoc-barishal.jpg',
  sylhet: '/assets/ucn-assoc-sylhet.jpg',
  mymensingh: '/assets/ucn-assoc-mymensingh.jpg',
};

export function optimizeImageUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.includes('res.cloudinary.com') && url.includes('/upload/') && !url.includes('/upload/f_auto')) {
    return url.replace('/upload/', '/upload/f_auto,q_auto,w_1200,c_limit/');
  }
  return url;
}

export function assocCoverUrl(assoc?: { slug?: string; name?: string; coverImageUrl?: string | null }): string | null {
  if (assoc?.coverImageUrl) return optimizeImageUrl(assoc.coverImageUrl);
  const slug = String(assoc?.slug || assoc?.name || '').trim().toLowerCase().split(/\s+/)[0];
  return DEFAULT_ASSOC_COVERS[slug] || null;
}

export function normalizeBdPhone(raw: string): string | null {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length === 13) digits = digits.slice(2);
  return /^01[3-9][0-9]{8}$/.test(digits) ? digits : null;
}

export function formatDateTime(raw?: string): string {
  if (!raw) return '';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return String(raw);
  return dt.toLocaleString('en-US', {
    timeZone: 'Asia/Dhaka',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDhakaTime12h(raw?: string | null): { date: string; time: string; full: string } {
  if (!raw) return { date: '—', time: '', full: '—' };
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return { date: String(raw), time: '', full: String(raw) };
  const date = dt.toLocaleDateString('en-US', {
    timeZone: 'Asia/Dhaka',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const time = dt.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Dhaka',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  return { date, time, full: `${date} · ${time} BST` };
}

export function initials(name?: string): string {
  return String(name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase() || 'U';
}

function compressToBlob(file: File, maxDim = 1280, quality = 0.82): Promise<{ blob: Blob; dataUrl: string }> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d')?.drawImage(img, 0, 0, w, h);
        const outType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
        canvas.toBlob(
          (blob) => resolve({ blob: blob || file, dataUrl: canvas.toDataURL(outType, quality) }),
          outType,
          quality
        );
      };
      img.onerror = () => resolve({ blob: file, dataUrl: String(reader.result || '') });
      img.src = String(reader.result || '');
    };
    reader.onerror = () => resolve({ blob: file, dataUrl: '' });
    reader.readAsDataURL(file);
  });
}

export async function uploadImageFile(file: File, folder = 'general'): Promise<string> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Please choose a PNG, JPEG, or WebP image.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image must be 5 MB or smaller.');
  }

  const { blob, dataUrl } = await compressToBlob(file);
  if (isDemoActive()) return dataUrl;

  try {
    const form = new FormData();
    form.append('file', blob, file.name || 'upload.jpg');
    form.append('folder', folder);
    const headers: Record<string, string> = {};
    const csrf = readCookie('XSRF-TOKEN');
    if (csrf) headers['X-XSRF-TOKEN'] = csrf;
    const res = await fetch(`${API_BASE}/media/upload`, {
      method: 'POST',
      credentials: 'include',
      headers,
      body: form,
    });
    if (res.ok) {
      const payload = await res.json();
      if (payload?.url) return String(payload.url);
    }
  } catch { /* fallback to compressed data URL */ }

  if (dataUrl) return dataUrl;
  throw new Error('Could not process the selected image.');
}

export function sortAssociations<T extends { status?: string; name?: string }>(items: T[]): T[] {
  const rank = (status?: string) => {
    const s = String(status || '').toUpperCase();
    if (s === 'ACTIVE') return 0;
    if (s === 'ONGOING' || s === 'ONBOARDING') return 1;
    if (s === 'PENDING' || s === 'UNDER_REVIEW') return 2;
    return 3;
  };
  return [...(Array.isArray(items) ? items : [])].sort((a, b) => {
    const r = rank(a.status) - rank(b.status);
    if (r !== 0) return r;
    return String(a.name || '').localeCompare(String(b.name || ''));
  });
}

export function sortLatest<T extends Record<string, any>>(
  items: T[],
  keys: string[] = ['createdAt', 'publishedAt', 'publishAt', 'startsAt', 'eventDate', 'deadline']
): T[] {
  return [...(Array.isArray(items) ? items : [])].sort((a, b) => {
    const ms = (o: T) => {
      for (const k of keys) {
        if (o?.[k]) {
          const t = Date.parse(String(o[k]));
          if (!Number.isNaN(t)) return t;
        }
      }
      return 0;
    };
    return ms(b) - ms(a);
  });
}
