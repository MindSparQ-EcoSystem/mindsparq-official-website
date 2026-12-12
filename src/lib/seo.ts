import type { SiteConfig } from '../types/platform';

function setMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function updatePageSeo(params: {
  title: string;
  description: string;
  path: string;
  jsonLd?: Record<string, unknown>;
}): void {
  document.title = params.title;
  setMetaTag('name', 'description', params.description);
  setMetaTag('property', 'og:title', params.title);
  setMetaTag('property', 'og:description', params.description);
  setMetaTag('name', 'twitter:title', params.title);
  setMetaTag('name', 'twitter:description', params.description);

  const canonicalUrl = `${window.location.origin}${params.path}`;
  setMetaTag('property', 'og:url', canonicalUrl);

  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = canonicalUrl;

  const existingDynamic = document.getElementById('mindsparq-dynamic-jsonld');
  if (existingDynamic) {
    existingDynamic.remove();
  }
  if (params.jsonLd) {
    const script = document.createElement('script');
    script.id = 'mindsparq-dynamic-jsonld';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(params.jsonLd);
    document.head.appendChild(script);
  }
}

export function buildOrganizationJsonLd(config: SiteConfig): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: config.organizationName,
    description: config.tagline,
    telephone: config.phone,
    email: config.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: config.address,
      addressLocality: config.city,
      addressRegion: config.province,
      addressCountry: 'NP',
    },
    url: window.location.origin,
  };
}

function getOrCreateSessionHash(): string {
  const key = 'mindsparq_session_id';
  let existing = sessionStorage.getItem(key);
  if (!existing) {
    existing = `sess_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
    sessionStorage.setItem(key, existing);
  }
  return existing;
}

function detectDeviceType(): 'Desktop' | 'Mobile' | 'Tablet' {
  const width = window.innerWidth;
  if (width < 768) return 'Mobile';
  if (width < 1024) return 'Tablet';
  return 'Desktop';
}

function detectSource(): string {
  const params = new URLSearchParams(window.location.search);
  const utm = params.get('utm_source')?.toLowerCase() ?? '';
  const ref = document.referrer.toLowerCase();
  if (utm.includes('google') || ref.includes('google.')) return 'Google';
  if (utm.includes('facebook') || ref.includes('facebook.')) return 'Facebook';
  if (utm.includes('instagram') || ref.includes('instagram.')) return 'Instagram';
  if (utm.includes('tiktok') || ref.includes('tiktok.')) return 'TikTok';
  if (utm.includes('referral') || (ref && !ref.includes(window.location.hostname))) return 'Referral';
  return 'Website';
}

export function trackRealPageView(path: string): void {
  const payload = {
    path,
    referrer: document.referrer ? new URL(document.referrer).hostname : 'Direct',
    source: detectSource(),
    deviceType: detectDeviceType(),
    sessionHash: getOrCreateSessionHash(),
  };

  fetch('/api/analytics/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {
    // Non-blocking telemetry
  });
}
