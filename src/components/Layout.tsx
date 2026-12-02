import { Languages, Menu, Search, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext';
import { ContrastSwitcher } from './ContrastSwitcher';
import { KelajakLogo } from './KelajakLogo';

interface LayoutProps {
  children: ReactNode;
  savedCount: number;
}

export function Layout({ children, savedCount }: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { lang, toggleLang, t } = useLanguage();

  const isReaderRoute = location.pathname.startsWith('/read/');
  if (isReaderRoute) {
    return <>{children}</>;
  }

  const handleSearchFocus = () => {
    setMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate('/#catalog');
      setTimeout(() => {
        const input = document.getElementById('catalog-search-input');
        input?.focus();
        input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 150);
    } else {
      const input = document.getElementById('catalog-search-input');
      input?.focus();
      input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleSectionLink = (hash: string) => {
    setMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate(`/${hash}`);
    } else {
      const el = document.getElementById(hash.replace('#', ''));
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Top Bar: strict 3-zone single-row contract */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-header)] backdrop-blur-sm transition-colors duration-200">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Mark */}
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded-md shrink-0"
          >
            <KelajakLogo />
          </Link>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="Asosiy navigatsiya"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]"
          >
            <Link
              to="/"
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[var(--text-primary)] ${
                location.pathname === '/'
                  ? 'text-[var(--text-primary)] underline underline-offset-8 decoration-[var(--accent-primary)] decoration-2'
                  : ''
              }`}
            >
              {t.navHome}
            </Link>
            <button
              type="button"
              onClick={() => handleSectionLink('#catalog')}
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[var(--text-primary)] cursor-pointer"
            >
              {t.navCatalog}
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink('#writers')}
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[var(--text-primary)] cursor-pointer"
            >
              {t.navWriters}
            </button>
            <Link
              to="/saved"
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[var(--text-primary)] tabular-nums ${
                location.pathname === '/saved'
                  ? 'text-[var(--text-primary)] underline underline-offset-8 decoration-[var(--accent-primary)] decoration-2'
                  : ''
              }`}
            >
              {t.navSaved}
              {savedCount > 0 ? ` (${savedCount})` : ''}
            </Link>
          </nav>

          {/* Zone 3: Language Change Button + Primary Search CTA + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={t.langSwitchAria}
              title={t.langSwitchAria}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-alt)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            >
              <Languages className="h-3.5 w-3.5 text-[var(--accent-link)]" aria-hidden="true" />
              <span>{lang === 'uz' ? 'O‘Z → RU' : 'RU → O‘Z'}</span>
            </button>

            <button
              type="button"
              onClick={handleSearchFocus}
              className="hidden sm:inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.navSearch}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? t.navMenuClose : t.navMenuOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-strong)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-alt)] md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Slide-Down Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-1 text-base font-medium text-[var(--text-secondary)]">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]"
              >
                {t.navHome}
              </Link>
              <button
                type="button"
                onClick={() => handleSectionLink('#catalog')}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-left hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]"
              >
                {t.navCatalog}
              </button>
              <button
                type="button"
                onClick={() => handleSectionLink('#writers')}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-left hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]"
              >
                {t.navWriters}
              </button>
              <Link
                to="/saved"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-between rounded-lg px-3 hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)] tabular-nums"
              >
                <span>{t.navSaved}</span>
                {savedCount > 0 && (
                  <span className="text-sm text-[var(--text-muted)]">{savedCount}</span>
                )}
              </Link>

              <div className="px-3 py-2">
                <ContrastSwitcher compact />
              </div>

              <button
                type="button"
                onClick={handleSearchFocus}
                className="mt-1 flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-white"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{t.navSearchBooks}</span>
              </button>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] transition-colors duration-200">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="space-y-1.5">
            <KelajakLogo />
            <p className="text-sm text-[var(--text-secondary)]">{t.footerDesc}</p>
          </div>

          <div className="flex flex-col gap-4 md:items-end">
            <ContrastSwitcher compact />

            <div className="flex flex-wrap items-center gap-6 text-sm text-[var(--text-secondary)]">
              <Link to="/" className="hover:text-[var(--text-primary)] transition-colors">
                {t.footerCatalog}
              </Link>
              <Link to="/saved" className="hover:text-[var(--text-primary)] transition-colors">
                {t.footerSaved}
              </Link>
              <a
                href="https://ziyouz.com/kutubxona"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[var(--text-primary)] transition-colors"
              >
                Ziyouz.com
              </a>
              <span className="text-[var(--text-muted)] tabular-nums">{t.footerRights}</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
