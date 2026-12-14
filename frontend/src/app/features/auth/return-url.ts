/**
 * Only allow redirects to a path inside this app. Without this check, a link like
 * /login?returnUrl=https://evil.example would send a freshly logged-in user to another site
 * (an "open redirect", commonly used in phishing).
 */
export function safeReturnUrl(url: string | null | undefined, fallback = '/products'): string {
  if (!url) return fallback;
  // Must be a single-slash absolute path: reject "//host", "/\host", "http://…", "javascript:…".
  if (!url.startsWith('/') || url.startsWith('//') || url.startsWith('/\\')) return fallback;
  return url;
}
