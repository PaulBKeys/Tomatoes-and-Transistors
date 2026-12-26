/* ==========================================================================
   TOMATOES & TRANSISTORS // SHARED UTILITIES & SECURITY HELPERS
   ========================================================================== */

export const escapeHtml = (str = '') => String(str)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

/**
 * Validates external or relative URLs so untrusted feed/API strings can never
 * inject javascript:/data: URIs or downgrade visitors to insecure HTTP.
 */
export const safeUrl = (rawUrl, fallback = '#') => {
  if (!rawUrl || typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('//')) return fallback;
  if (/^(images|media)\/[a-zA-Z0-9._\-\/]+(\?v=[0-9.]+)?$/.test(trimmed) && !trimmed.includes('..')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed, window.location.origin);
    if (parsed.protocol === 'https:') {
      return parsed.href;
    }
    if (parsed.protocol === 'http:' && parsed.origin !== window.location.origin) {
      parsed.protocol = 'https:';
      return parsed.href;
    }
    if (parsed.protocol === 'http:' && parsed.origin === window.location.origin) {
      return parsed.href;
    }
  } catch (e) {}
  return fallback;
};

export const htmlToPlainText = (html = '') => {
  const input = String(html || '');
  if (!input) return '';
  try {
    const doc = new DOMParser().parseFromString(input, 'text/html');
    return (doc.body?.textContent || '').replace(/\s+/g, ' ').trim();
  } catch (e) {
    return input.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
};

export const bindCardKeyboard = (cardEl) => {
  if (!cardEl) return;
  cardEl.addEventListener('keydown', (e) => {
    if (e.target !== cardEl) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      cardEl.click();
    }
  });
};

export const copyTextToClipboard = async (text) => {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const helper = document.createElement('textarea');
  helper.value = text;
  helper.setAttribute('readonly', '');
  helper.style.position = 'fixed';
  helper.style.opacity = '0';
  document.body.appendChild(helper);
  helper.select();
  document.execCommand('copy');
  document.body.removeChild(helper);
};

export const fetchWithTimeout = async (url, options = {}, timeoutMs = 7000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

export const prefersReducedMotion = () =>
  Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
