import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Locale, TranslationCatalog } from './types';
import { enCatalog } from './en';
import { arCatalog } from './ar';

interface LanguageContextValue {
  locale: Locale;
  dir: 'ltr' | 'rtl';
  t: TranslationCatalog;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = 'particle-cloud-locale';

function detectInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  const path = window.location.pathname;
  if (/\/ar(\/|$)/.test(path)) return 'ar';
  const params = new URLSearchParams(window.location.search);
  const queryLang = params.get('lang');
  if (queryLang === 'ar' || queryLang === 'en') return queryLang;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return 'en';
}

function buildLocalizedUrl(next: Locale): string {
  const { pathname, search, hash } = window.location;
  const isSubpath = pathname.startsWith('/particle-cloud');
  const base = isSubpath ? '/particle-cloud' : '';
  const targetPath = next === 'ar' ? `${base}/ar/` : `${base}/`;
  const params = new URLSearchParams(search);
  params.delete('lang');
  const qs = params.toString();
  return `${targetPath}${qs ? `?${qs}` : ''}${hash}`;
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(detectInitialLocale);

  const applyDocumentMetadata = useCallback((loc: Locale) => {
    const catalog = loc === 'ar' ? arCatalog : enCatalog;
    const html = document.documentElement;
    html.lang = loc;
    html.dir = loc === 'ar' ? 'rtl' : 'ltr';
    document.title = catalog.meta.title;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) el.content = content;
    };
    setMeta('meta[name="description"]', catalog.meta.description);
    setMeta('meta[property="og:title"]', catalog.meta.ogTitle);
    setMeta('meta[property="og:description"]', catalog.meta.ogDescription);
    setMeta('meta[name="twitter:title"]', catalog.meta.ogTitle);
    setMeta('meta[name="twitter:description"]', catalog.meta.ogDescription);

    const origin = window.location.origin;
    const isSubpath = window.location.pathname.startsWith('/particle-cloud');
    const base = isSubpath ? '/particle-cloud' : '';
    const canonicalHref = `${origin}${base}${loc === 'ar' ? '/ar/' : '/'}`;

    const ensureLink = (rel: string, href: string, hreflang?: string) => {
      const selector = hreflang
        ? `link[rel="${rel}"][hreflang="${hreflang}"]`
        : `link[rel="${rel}"]:not([hreflang])`;
      let link = document.querySelector<HTMLLinkElement>(selector);
      if (!link) {
        link = document.createElement('link');
        link.rel = rel;
        if (hreflang) link.hreflang = hreflang;
        document.head.appendChild(link);
      }
      link.href = href;
    };

    ensureLink('canonical', canonicalHref);
    ensureLink('alternate', `${origin}${base}/`, 'en');
    ensureLink('alternate', `${origin}${base}/ar/`, 'ar');
    ensureLink('alternate', `${origin}${base}/`, 'x-default');
  }, []);

  useEffect(() => {
    applyDocumentMetadata(locale);
  }, [locale, applyDocumentMetadata]);

  useEffect(() => {
    const onPopState = () => {
      const detected = detectInitialLocale();
      setLocaleState(detected);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures
    }
    const nextUrl = buildLocalizedUrl(next);
    if (window.location.pathname + window.location.search + window.location.hash !== nextUrl) {
      window.history.pushState({ locale: next }, '', nextUrl);
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'en' ? 'ar' : 'en');
  }, [locale, setLocale]);

  const value: LanguageContextValue = {
    locale,
    dir: locale === 'ar' ? 'rtl' : 'ltr',
    t: locale === 'ar' ? arCatalog : enCatalog,
    setLocale,
    toggleLocale,
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
