// Shared XSS-safe image helper (validates PNG/JPEG/WebP <= 5MB, auto-compresses, uploads to Cloudinary CDN)
import { el } from './dom.js';
import { API_BASE } from './config.js';
import { isDemoActive } from './demo-data.js';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function readCookie(name) {
  const prefix = `${name}=`;
  for (const part of document.cookie.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) return decodeURIComponent(trimmed.slice(prefix.length));
  }
  return null;
}

function optimizeImageUrl(url) {
  if (typeof url !== 'string') return url;
  if (url.includes('res.cloudinary.com') && url.includes('/upload/') && !url.includes('/upload/f_auto')) {
    return url.replace('/upload/', '/upload/f_auto,q_auto,w_1200,c_limit/');
  }
  return url;
}

function compressToBlob(file, maxDim = 1280, quality = 0.82) {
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
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const outType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
        canvas.toBlob((blob) => resolve({ blob: blob || file, dataUrl: canvas.toDataURL(outType, quality) }), outType, quality);
      };
      img.onerror = () => resolve({ blob: file, dataUrl: String(reader.result || '') });
      img.src = String(reader.result || '');
    };
    reader.onerror = () => resolve({ blob: file, dataUrl: '' });
    reader.readAsDataURL(file);
  });
}

export function pickImageFile(onUrl, onError, folder = 'general') {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/png,image/jpeg,image/webp';
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      onError?.('Please choose a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      onError?.('Image must be 5 MB or smaller.');
      return;
    }

    const { blob, dataUrl } = await compressToBlob(file);

    // In Demo Mode, keep everything strictly in-memory
    if (isDemoActive()) {
      onUrl(dataUrl);
      return;
    }

    // Try server-signed Cloudinary CDN upload first (saves ONLY the fast URL in Supabase DB!)
    try {
      const form = new FormData();
      form.append('file', blob, file.name || 'upload.jpg');
      form.append('folder', folder);
      const headers = {};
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
        if (payload?.url) {
          onUrl(payload.url);
          return;
        }
      }
    } catch {
      // Fallback gracefully to compressed data URL when Cloudinary keys aren't set yet
    }
    if (dataUrl) onUrl(dataUrl);
    else onError?.('Could not read the selected image.');
  });
  input.click();
}

export const DEFAULT_ASSOC_COVERS = {
  dhaka: 'assets/ucn-assoc-dhaka.jpg',
  rajshahi: 'assets/ucn-assoc-rajshahi.jpg',
  chattogram: 'assets/ucn-assoc-chattogram.jpg',
  khulna: 'assets/ucn-assoc-khulna.jpg',
  rangpur: 'assets/ucn-assoc-rangpur.jpg',
  barishal: 'assets/ucn-assoc-barishal.jpg',
  sylhet: 'assets/ucn-assoc-sylhet.jpg',
  mymensingh: 'assets/ucn-assoc-mymensingh.jpg',
};

export function assocCoverUrl(assoc) {
  if (assoc?.coverImageUrl) return optimizeImageUrl(assoc.coverImageUrl);
  const slug = String(assoc?.slug || assoc?.name || '').trim().toLowerCase().split(/\s+/)[0];
  return DEFAULT_ASSOC_COVERS[slug] || null;
}

export function coverMedia(customUrl, fallbackSvg) {
  const safeLocal = typeof customUrl === 'string' && /^assets\/[a-zA-Z0-9._-]+\.(?:png|jpe?g|webp)$/i.test(customUrl);
  if (customUrl && (customUrl.startsWith('data:image/') || customUrl.startsWith('https://') || safeLocal)) {
    const img = el('img', {
      src: optimizeImageUrl(customUrl),
      alt: 'Cover image',
      loading: 'lazy',
      decoding: 'async',
    });
    if (fallbackSvg) {
      img.addEventListener('error', () => {
        img.replaceWith(fallbackSvg);
      }, { once: true });
    }
    return img;
  }
  return fallbackSvg;
}
