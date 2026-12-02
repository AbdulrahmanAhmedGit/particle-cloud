import { useEffect, useRef, useState } from 'react';
import { ArrowDown, BookOpen, FlaskConical, Grid2X2, Layers, Menu, Play, Scale, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { ThemeToggle } from './ThemeToggle';
import './header.css';

export function Header() {
  const { t, toggleLocale } = useLanguage();
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark');
  const [mobileOpen, setMobileOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pendingAnchor = useRef<string | null>(null);

  const navItems = [
    { href: '#exhibition-index', label: t.nav.exhibition, icon: Grid2X2 },
    { href: '#anatomy', label: t.nav.mechanism, icon: Layers },
    { href: '#playground', label: t.nav.playground, icon: FlaskConical },
    { href: '#evidence', label: t.nav.evidence, icon: BookOpen },
    { href: '#video', label: t.nav.video, icon: Play },
    { href: '#licensing', label: t.nav.licensing, icon: Scale },
  ];

  useEffect(() => {
    const wide = matchMedia('(min-width: 900px)');
    const dismissOnWideScreen = () => {
      if (wide.matches) dialogRef.current?.close();
    };
    wide.addEventListener('change', dismissOnWideScreen);
    return () => wide.removeEventListener('change', dismissOnWideScreen);
  }, []);

  function toggleTheme() {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('particle-cloud-theme', next); } catch {}
    setDark(next === 'dark');
  }

  function handleMenuClose() {
    setMobileOpen(false);
    if (pendingAnchor.current) {
      const target = document.getElementById(pendingAnchor.current);
      pendingAnchor.current = null;
      if (!target) return;
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  }

  return (
    <header className="site-header">
      <div className="site-header-layout">
        <a href="#arrival" className="site-brand font-display">
          <img src={`${import.meta.env.BASE_URL}particle-mark.svg`} width="30" height="30" alt="" />
          {t.nav.brand}
        </a>

        <nav aria-label={t.nav.exhibition} className="desktop-navigation">
          {navItems.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}
        </nav>

        <div className="header-actions">
          <div className="desktop-theme"><ThemeToggle dark={dark} label={t.nav.darkMode} onToggle={toggleTheme} /></div>
          <button type="button" onClick={toggleLocale} aria-label={t.nav.switchAriaLabel}
            data-testid="language-switcher" className="header-language">
            {t.nav.switchLabel}
          </button>
          <button type="button" aria-expanded={mobileOpen} aria-controls="mobile-navigation"
            aria-haspopup="dialog" aria-label={t.nav.menuOpen} className="menu-trigger"
            onClick={() => {
              dialogRef.current?.showModal();
              setMobileOpen(true);
            }}>
            <Menu size={21} aria-hidden="true" />
          </button>
        </div>
      </div>

      <dialog ref={dialogRef} id="mobile-navigation" className="menu-dialog"
        aria-labelledby="mobile-navigation-title" onClose={handleMenuClose}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}>
        <div className="menu-sheet">
          <div className="menu-sheet-heading">
            <h2 id="mobile-navigation-title" className="font-display">{t.nav.mobileMenuTitle}</h2>
            <button type="button" autoFocus className="menu-close" aria-label={t.nav.menuClose}
              onClick={() => dialogRef.current?.close()}>
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          <nav aria-labelledby="mobile-navigation-title">
            {[{ href: '#overview', label: t.arrival.exploreCta, icon: BookOpen }, ...navItems].map(({ href, label, icon: Icon }) => (
              <a key={href} href={href} onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                pendingAnchor.current = href.slice(1);
                dialogRef.current?.close();
              }}>
                <Icon size={20} aria-hidden="true" strokeWidth={1.65} />
                <span>{label}</span>
                <ArrowDown size={15} aria-hidden="true" />
              </a>
            ))}
          </nav>
          <div className="menu-preferences">
            <ThemeToggle dark={dark} label={t.nav.darkMode} onToggle={toggleTheme} />
            <button type="button" onClick={toggleLocale} aria-label={t.nav.switchAriaLabel} className="header-language">
              {t.nav.switchLabel}
            </button>
          </div>
        </div>
      </dialog>
    </header>
  );
}
