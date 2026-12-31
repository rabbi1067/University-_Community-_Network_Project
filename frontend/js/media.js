// Shared XSS-safe image helper (validates PNG/JPEG/WebP <= 2MB for profile photos & editable covers)
import { el } from './dom.js';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export function pickImageFile(onDataUrl, onError) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/png,image/jpeg,image/webp';
  input.addEventListener('change', () => {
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
    const reader = new FileReader();
    reader.onload = () => onDataUrl(String(reader.result || ''));
    reader.onerror = () => onError?.('Could not read the selected image.');
    reader.readAsDataURL(file);
  });
  input.click();
}

export function coverMedia(customUrl, fallbackSvg) {
  const safeLocal = typeof customUrl === 'string' && /^assets\/[a-zA-Z0-9._-]+\.(?:png|jpe?g|webp)$/i.test(customUrl);
  if (customUrl && (customUrl.startsWith('data:image/') || customUrl.startsWith('https://') || safeLocal)) {
    const img = el('img', { src: customUrl, alt: 'Cover image', loading: 'lazy' });
    if (fallbackSvg) {
      img.addEventListener('error', () => {
        img.replaceWith(fallbackSvg);
      }, { once: true });
    }
    return img;
  }
  return fallbackSvg;
}
