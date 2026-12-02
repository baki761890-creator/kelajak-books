import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  ExternalLink,
  Languages,
  Minus,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { BookCover } from '../components/BookCover';
import { KelajakLogo } from '../components/KelajakLogo';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getBookJson,
  getBookJsonDownloadUrl,
  getZiyouzDownloadUrl,
  getZiyouzReadUrl,
} from '../services/ziyouz';
import { useDisplayTheme, type DisplayTheme } from '../theme/ThemeContext';
import type { BookJsonContent, BookJsonPage, BookSummary } from '../types/book';

type ReaderTheme = DisplayTheme;

interface ReadBookPageProps {
  isSaved: (id: number) => boolean;
  onToggleSave: (book: BookSummary) => void;
}

const PROGRESS_STORAGE_KEY = 'kelajak_read_progress_v1';

function readSavedPageIndex(bookId: number): number {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return 0;
    const map = JSON.parse(raw) as Record<string, number>;
    const val = map[String(bookId)];
    return typeof val === 'number' && val >= 0 ? val : 0;
  } catch {
    return 0;
  }
}

function writeSavedPageIndex(bookId: number, pageIdx: number) {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    map[String(bookId)] = pageIdx;
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

const THEME_CONFIG: Record<
  ReaderTheme,
  {
    desk: string;
    header: string;
    binding: string;
    pagePaper: string;
    pageBorder: string;
    text: string;
    muted: string;
    accentText: string;
    card: string;
    input: string;
    spineLeft: string;
    spineRight: string;
  }
> = {
  paper: {
    desk: 'bg-[#EAE3D5] text-[#1C1917]',
    header: 'bg-[#FBF9F5]/95 text-[#1C1917]',
    binding: 'bg-[#423128] border-[#2E2019]',
    pagePaper: 'bg-[#FCF9F2]',
    pageBorder: 'border-[#DFD6C5]',
    text: 'text-[#1C1917]',
    muted: 'text-stone-600',
    accentText: 'text-[#1E3A8A]',
    card: 'bg-[#F3EFE7]',
    input: 'bg-white border-stone-300 text-[#1C1917]',
    spineLeft: 'bg-gradient-to-l from-black/[0.09] via-black/[0.03] to-transparent',
    spineRight: 'bg-gradient-to-r from-black/[0.09] via-black/[0.03] to-transparent',
  },
  sepia: {
    desk: 'bg-[#DFD0B4] text-[#2C2216]',
    header: 'bg-[#F4ECD8]/95 text-[#2C2216]',
    binding: 'bg-[#4E3824] border-[#382718]',
    pagePaper: 'bg-[#F7EEDB]',
    pageBorder: 'border-[#D5C39F]',
    text: 'text-[#2C2216]',
    muted: 'text-[#6B5742]',
    accentText: 'text-[#7C2D12]',
    card: 'bg-[#EAE0C8]',
    input: 'bg-[#FAF5E8] border-[#D3C29F] text-[#2C2216]',
    spineLeft: 'bg-gradient-to-l from-[#3A2613]/[0.11] via-[#3A2613]/[0.04] to-transparent',
    spineRight: 'bg-gradient-to-r from-[#3A2613]/[0.11] via-[#3A2613]/[0.04] to-transparent',
  },
  night: {
    desk: 'bg-[#0C0C0B] text-[#E7E5E4]',
    header: 'bg-[#141413]/95 text-[#E7E5E4]',
    binding: 'bg-[#22201E] border-[#33302D]',
    pagePaper: 'bg-[#191816]',
    pageBorder: 'border-[#2E2C28]',
    text: 'text-[#E5E2DC]',
    muted: 'text-stone-400',
    accentText: 'text-blue-300',
    card: 'bg-[#1F1E1B]',
    input: 'bg-[#1F1E1B] border-stone-700 text-[#E7E5E4]',
    spineLeft: 'bg-gradient-to-l from-black/40 via-black/15 to-transparent',
    spineRight: 'bg-gradient-to-r from-black/40 via-black/15 to-transparent',
  },
};

function PhysicalBookPageSheet({
  page,
  side,
  bookTitle,
  bookAuthor,
  fontSize,
  themeCfg,
  endOfBookLabel,
}: {
  page: BookJsonPage | null;
  side: 'left' | 'right' | 'single';
  bookTitle: string;
  bookAuthor: string;
  fontSize: number;
  themeCfg: (typeof THEME_CONFIG)['paper'];
  endOfBookLabel: string;
}) {
  const isLeft = side === 'left';
  const isRight = side === 'right';

  return (
    <div
      className={`relative flex min-h-[540px] lg:min-h-[650px] flex-col justify-between px-6 py-7 sm:px-10 sm:py-9 ${themeCfg.pagePaper} ${themeCfg.text} ${
        isLeft
          ? `rounded-l-md border-r ${themeCfg.pageBorder}`
          : isRight
            ? 'rounded-r-md'
            : `rounded-md border ${themeCfg.pageBorder}`
      }`}
    >
      {/* Realistic paper spine curvature gradient */}
      {(isLeft || side === 'single') && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 ${
            isLeft ? 'right-0 w-10' : 'left-0 w-7'
          } ${isLeft ? themeCfg.spineLeft : themeCfg.spineRight}`}
        />
      )}
      {isRight && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 w-10 ${themeCfg.spineRight}`}
        />
      )}

      {/* Running Top Page Header */}
      <div
        className={`relative z-10 flex items-center justify-between border-b pb-2.5 text-[11px] font-serif italic tracking-wide ${themeCfg.pageBorder} ${themeCfg.muted}`}
      >
        <span className="truncate max-w-[75%]">
          {isLeft ? bookAuthor || bookTitle : bookTitle}
        </span>
        {page?.chapterTitle && (
          <span className="truncate max-w-[45%] text-right hidden sm:inline">
            {page.chapterTitle}
          </span>
        )}
      </div>

      {/* Main Printed Page Content */}
      <div
        style={{ fontSize: `${fontSize}px` }}
        className="relative z-10 flex-1 py-6 font-serif leading-[1.82] tracking-[0.005em]"
      >
        {page ? (
          <>
            {page.chapterTitle && (
              <h3 className="mb-5 text-center font-serif text-lg sm:text-xl font-semibold leading-snug">
                {page.chapterTitle}
              </h3>
            )}
            <div className="space-y-3 text-justify">
              {page.paragraphs.map((para, idx) => {
                const isFirstBookParagraph = idx === 0 && page.pageNumber === 1;
                const shouldIndent = idx > 0 && para.length > 48;
                return (
                  <p
                    key={idx}
                    className={
                      isFirstBookParagraph
                        ? 'first-letter:float-left first-letter:mr-2.5 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:leading-none'
                        : shouldIndent
                          ? 'indent-6'
                          : ''
                    }
                  >
                    {para}
                  </p>
                );
              })}
            </div>
          </>
        ) : (
          <div className={`flex h-full items-center justify-center italic text-sm ${themeCfg.muted}`}>
            {endOfBookLabel}
          </div>
        )}
      </div>

      {/* Bottom Printed Folio Number */}
      <div
        className={`relative z-10 flex items-center ${
          isLeft ? 'justify-start' : isRight ? 'justify-end' : 'justify-center'
        } border-t pt-2.5 font-serif text-xs tabular-nums ${themeCfg.pageBorder} ${themeCfg.muted}`}
      >
        <span>{page ? page.pageNumber : ''}</span>
      </div>
    </div>
  );
}

export function ReadBookPage({ isSaved, onToggleSave }: ReadBookPageProps) {
  const { bookId = '' } = useParams<{ bookId: string }>();
  const numericId = Number(bookId);
  const location = useLocation();
  const seedBook = (location.state as { book?: BookSummary } | null)?.book;
  const { lang, toggleLang, t } = useLanguage();

  const [bookJson, setBookJson] = useState<BookJsonContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { theme, setTheme } = useDisplayTheme();
  const [fontSize, setFontSize] = useState(17);
  const [currentPageIdx, setCurrentPageIdx] = useState(0);
  const [pageInput, setPageInput] = useState('1');
  const [inBookSearch, setInBookSearch] = useState('');
  const [showRawJson, setShowRawJson] = useState(false);
  const [isDesktopSpread, setIsDesktopSpread] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [turnPulse, setTurnPulse] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktopSpread(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setBookJson(null);
    setCurrentPageIdx(0);
    setInBookSearch('');

    getBookJson(numericId, controller.signal)
      .then((res) => {
        setBookJson(res);
        if (res.hasTextLayer && res.pages.length > 0) {
          const savedIdx = Math.min(readSavedPageIndex(numericId), res.pages.length - 1);
          setCurrentPageIdx(savedIdx);
          setPageInput(String(savedIdx + 1));
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : t.readerErrorTitle);
        setLoading(false);
      });

    return () => controller.abort();
  }, [numericId]);

  const filteredPages = useMemo(() => {
    if (!bookJson) return [];
    const term = inBookSearch.trim().toLowerCase();
    if (!term) return bookJson.pages;
    return bookJson.pages.filter(
      (p) =>
        p.chapterTitle?.toLowerCase().includes(term) ||
        p.paragraphs.some((para) => para.toLowerCase().includes(term)),
    );
  }, [bookJson, inBookSearch]);

  useEffect(() => {
    if (inBookSearch.trim()) {
      setCurrentPageIdx(0);
      setPageInput('1');
    }
  }, [inBookSearch]);

  useEffect(() => {
    setPageInput(String(currentPageIdx + 1));
    if (bookJson?.hasTextLayer && !inBookSearch.trim() && Number.isFinite(numericId)) {
      writeSavedPageIndex(numericId, currentPageIdx);
    }
  }, [currentPageIdx, bookJson?.hasTextLayer, inBookSearch, numericId]);

  const totalDisplayedPages = filteredPages.length;
  const stepSize = isDesktopSpread ? 2 : 1;

  // On desktop spread, always align left page to even index (0, 2, 4, ...)
  const spreadStartIdx = isDesktopSpread
    ? currentPageIdx - (currentPageIdx % 2)
    : currentPageIdx;

  const leftPage = filteredPages[spreadStartIdx] ?? null;
  const rightPage = isDesktopSpread ? filteredPages[spreadStartIdx + 1] ?? null : null;

  const canGoPrev = spreadStartIdx > 0;
  const canGoNext = isDesktopSpread
    ? spreadStartIdx + 2 < totalDisplayedPages
    : spreadStartIdx + 1 < totalDisplayedPages;

  const triggerTurn = (nextIdx: number) => {
    setTurnPulse(true);
    setCurrentPageIdx(nextIdx);
    setTimeout(() => setTurnPulse(false), 160);
  };

  const handlePrevSpread = () => {
    if (!canGoPrev) return;
    triggerTurn(Math.max(0, spreadStartIdx - stepSize));
  };

  const handleNextSpread = () => {
    if (!canGoNext) return;
    triggerTurn(Math.min(totalDisplayedPages - 1, spreadStartIdx + stepSize));
  };

  // Keyboard arrow key page turning (like flipping real pages)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevSpread();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextSpread();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const themeCfg = THEME_CONFIG[theme];
  const saved = Number.isFinite(numericId) ? isSaved(numericId) : false;

  const summaryForSave: BookSummary | null = bookJson
    ? {
        id: bookJson.id,
        slug: bookJson.slug,
        rawTitle: bookJson.author ? `${bookJson.author}. ${bookJson.title}` : bookJson.title,
        title: bookJson.title,
        author: bookJson.author,
        categorySlug: bookJson.categorySlug,
        categoryLabel: bookJson.categoryLabel,
        categoryLabelRu: bookJson.categoryLabelRu,
        downloadPath: `/kutubxona/category/${bookJson.categorySlug}?download=${bookJson.id}:${bookJson.slug}`,
        coverImage: bookJson.coverImage,
        language: bookJson.language,
        sourceFormat: bookJson.sourceFormat,
      }
    : seedBook ?? null;

  const visibleMaxPage = isDesktopSpread
    ? Math.min(spreadStartIdx + 2, totalDisplayedPages)
    : Math.min(spreadStartIdx + 1, totalDisplayedPages);

  const readingProgressPercent =
    bookJson?.hasTextLayer && totalDisplayedPages > 0
      ? Math.round((visibleMaxPage / totalDisplayedPages) * 100)
      : 0;

  const handleJumpPage = (e: FormEvent) => {
    e.preventDefault();
    const target = Number(pageInput);
    if (!Number.isFinite(target) || totalDisplayedPages === 0) return;
    const clamped = Math.min(Math.max(1, target), totalDisplayedPages);
    triggerTurn(clamped - 1);
  };

  return (
    <div className={`min-h-screen transition-colors duration-200 ${themeCfg.desk}`}>
      {/* Sticky Reader Control Bar */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-sm ${themeCfg.header} ${themeCfg.pageBorder}`}
      >
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to={`/book/${numericId}`}
              state={summaryForSave ? { book: summaryForSave } : undefined}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-medium transition-colors hover:bg-black/5 whitespace-nowrap shrink-0 ${themeCfg.muted}`}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t.readerBackToBook}</span>
              <span className="sm:hidden">{t.backShort}</span>
            </Link>

            <span aria-hidden="true" className={`hidden sm:inline ${themeCfg.muted}`}>
              /
            </span>

            <h1 className="truncate font-serif text-sm sm:text-base font-semibold max-w-[140px] sm:max-w-xs md:max-w-md">
              {bookJson?.title ?? seedBook?.title ?? t.readNowButton}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={t.langSwitchAria}
              className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${themeCfg.pageBorder}`}
            >
              <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'uz' ? 'O‘Z → RU' : 'RU → O‘Z'}</span>
            </button>

            {bookJson?.hasTextLayer && (
              <div className={`hidden sm:flex items-center rounded-lg border ${themeCfg.pageBorder}`}>
                <button
                  type="button"
                  onClick={() => setFontSize((s) => Math.max(14, s - 1))}
                  aria-label={t.readerFontSmaller}
                  className="flex h-9 w-9 items-center justify-center hover:bg-black/5 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="px-1.5 font-mono text-xs tabular-nums">{fontSize}</span>
                <button
                  type="button"
                  onClick={() => setFontSize((s) => Math.min(23, s + 1))}
                  aria-label={t.readerFontLarger}
                  className="flex h-9 w-9 items-center justify-center hover:bg-black/5 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div
              role="group"
              aria-label={t.readerThemeGroupAria}
              className={`flex items-center gap-1 rounded-lg border p-1 ${themeCfg.pageBorder}`}
            >
              <button
                type="button"
                onClick={() => setTheme('paper')}
                aria-label={t.readerThemePaper}
                className={`h-6 w-6 rounded-md border border-stone-300 bg-[#FCF9F2] cursor-pointer ${
                  theme === 'paper' ? 'ring-2 ring-[#1E3A8A]' : ''
                }`}
              />
              <button
                type="button"
                onClick={() => setTheme('sepia')}
                aria-label={t.readerThemeSepia}
                className={`h-6 w-6 rounded-md border border-[#CBB894] bg-[#F7EEDB] cursor-pointer ${
                  theme === 'sepia' ? 'ring-2 ring-[#9A3412]' : ''
                }`}
              />
              <button
                type="button"
                onClick={() => setTheme('night')}
                aria-label={t.readerThemeNight}
                className={`h-6 w-6 rounded-md border border-stone-700 bg-[#191816] cursor-pointer ${
                  theme === 'night' ? 'ring-2 ring-blue-400' : ''
                }`}
              />
            </div>

            {bookJson && (
              <button
                type="button"
                onClick={() => setShowRawJson((v) => !v)}
                aria-label={t.readerBookPass}
                title={t.readerBookPass}
                className={`hidden md:inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-mono transition-colors cursor-pointer ${themeCfg.pageBorder} ${
                  showRawJson ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]' : themeCfg.muted
                }`}
              >
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>JSON</span>
              </button>
            )}

            <a
              href={getBookJsonDownloadUrl(numericId)}
              aria-label={t.downloadJsonButton}
              title={t.downloadJsonButton}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${themeCfg.pageBorder} ${themeCfg.muted}`}
            >
              <Download className="h-4 w-4" />
            </a>

            {summaryForSave && (
              <button
                type="button"
                onClick={() => onToggleSave(summaryForSave)}
                aria-label={saved ? t.savedButton : t.saveForLater}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${themeCfg.pageBorder} ${
                  saved ? themeCfg.accentText : themeCfg.muted
                }`}
              >
                <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Reading Progress Bar */}
        <div className="h-0.5 w-full bg-black/5">
          <div
            className="h-full bg-[#1E3A8A] transition-[width] duration-150"
            style={{ width: `${readingProgressPercent}%` }}
          />
        </div>
      </header>

      {/* Loading State */}
      {loading && (
        <div className="mx-auto max-w-2xl px-4 py-16 text-center">
          <div className="mx-auto w-36 overflow-hidden rounded-lg border border-stone-200 shadow-sm">
            <BookCover
              coverImage={seedBook?.coverImage}
              title={seedBook?.title ?? '...'}
              author={seedBook?.author}
              categoryLabel={seedBook?.categoryLabel}
            />
          </div>
          <h2 className="mt-6 font-serif text-2xl font-semibold">
            {t.readerLoadingTitle}
          </h2>
          <p className={`mt-2 text-sm ${themeCfg.muted}`}>{t.readerLoadingSubtitle}</p>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <h2 className="font-serif text-2xl font-semibold">{t.readerErrorTitle}</h2>
          <p className={`mt-2 text-sm ${themeCfg.muted}`}>{error}</p>
          <Link
            to="/"
            className="mt-6 inline-flex min-h-[42px] items-center rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white"
          >
            {t.backToCatalog}
          </Link>
        </div>
      )}

      {/* Loaded Physical Book Desk View */}
      {!loading && !error && bookJson && (
        <main className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-9">
          {/* Compact Book Edition Strip & Search */}
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className={`text-xs font-medium tracking-widest uppercase ${themeCfg.muted}`}>
                {lang === 'ru' && bookJson.categoryLabelRu
                  ? bookJson.categoryLabelRu
                  : bookJson.categoryLabel}
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="font-serif text-xl sm:text-2xl font-semibold leading-tight">
                  {bookJson.title}
                </h2>
                {bookJson.author && (
                  <span className={`text-sm font-medium ${themeCfg.muted}`}>
                    — {bookJson.author}
                  </span>
                )}
              </div>
              <div className={`mt-1 flex flex-wrap items-center gap-x-2 text-xs tabular-nums ${themeCfg.muted}`}>
                <span>
                  {bookJson.totalPages} {t.readerPagesCount}
                </span>
                {bookJson.hasTextLayer && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {bookJson.wordCount.toLocaleString('uz-UZ')} {t.readerWordsCount}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      ~{bookJson.estimatedReadMinutes} {t.readerMinutesCount}
                    </span>
                  </>
                )}
              </div>
            </div>

            {bookJson.hasTextLayer && (
              <div className="flex items-center gap-2 sm:w-80">
                <div className="relative flex-1">
                  <Search
                    className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${themeCfg.muted}`}
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={inBookSearch}
                    onChange={(e) => setInBookSearch(e.target.value)}
                    placeholder={t.readerSearchPlaceholder}
                    aria-label={t.readerSearchPlaceholder}
                    className={`h-10 w-full rounded-lg border pl-9 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 ${themeCfg.input}`}
                  />
                  {inBookSearch && (
                    <button
                      type="button"
                      onClick={() => setInBookSearch('')}
                      aria-label={t.searchClear}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 opacity-60 hover:opacity-100 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Optional JSON Inspector */}
          {showRawJson && (
            <section className={`mb-6 rounded-xl border p-4 ${themeCfg.pageBorder} ${themeCfg.card}`}>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/10">
                <span className="font-mono text-xs font-medium">
                  /api/ziyouz/books/{bookJson.id}/json
                </span>
                <a
                  href={getBookJsonDownloadUrl(bookJson.id)}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-4 ${themeCfg.accentText}`}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.downloadJsonButton}</span>
                </a>
              </div>
              <pre className="mt-3 max-h-64 overflow-auto font-mono text-xs leading-relaxed">
                {JSON.stringify(
                  {
                    ...bookJson,
                    pages: bookJson.pages.slice(0, 2),
                  },
                  null,
                  2,
                )}
              </pre>
            </section>
          )}

          {bookJson.hasTextLayer ? (
            totalDisplayedPages === 0 ? (
              <div className={`rounded-xl border p-8 text-center ${themeCfg.pageBorder} ${themeCfg.card}`}>
                <p className="font-serif text-lg font-medium">
                  «{inBookSearch}» {t.readerSearchEmpty}
                </p>
                <button
                  type="button"
                  onClick={() => setInBookSearch('')}
                  className="mt-4 inline-flex min-h-[38px] items-center rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-medium text-white cursor-pointer"
                >
                  {t.readerSearchReset}
                </button>
              </div>
            ) : (
              <>
                {/* REAL PHYSICAL OPEN BOOK SHELL */}
                <div className="relative mx-auto">
                  {/* Side Page-Turn Buttons on Wide Desktop */}
                  <button
                    type="button"
                    onClick={handlePrevSpread}
                    disabled={!canGoPrev}
                    aria-label={t.readerTurnPrev}
                    className={`hidden xl:flex absolute -left-14 top-1/2 -translate-y-1/2 h-12 w-12 items-center justify-center rounded-full border shadow-sm transition-all disabled:opacity-25 cursor-pointer ${themeCfg.header} ${themeCfg.pageBorder}`}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleNextSpread}
                    disabled={!canGoNext}
                    aria-label={t.readerTurnNext}
                    className={`hidden xl:flex absolute -right-14 top-1/2 -translate-y-1/2 h-12 w-12 items-center justify-center rounded-full border shadow-sm transition-all disabled:opacity-25 cursor-pointer ${themeCfg.header} ${themeCfg.pageBorder}`}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>

                  {/* Hardcover Book Binding Frame */}
                  <div
                    className={`rounded-2xl border p-2 sm:p-3.5 shadow-[0_20px_50px_-15px_rgba(28,25,23,0.28)] ${themeCfg.binding}`}
                  >
                    {/* Stacked Paper Block Edge */}
                    <div
                      className={`rounded-lg border p-0.5 sm:p-1 shadow-inner ${themeCfg.pageBorder} ${themeCfg.pagePaper}`}
                    >
                      <div
                        className={`grid grid-cols-1 lg:grid-cols-2 transition-opacity duration-150 ${
                          turnPulse ? 'opacity-80' : 'opacity-100'
                        }`}
                      >
                        {isDesktopSpread ? (
                          <>
                            <PhysicalBookPageSheet
                              page={leftPage}
                              side="left"
                              bookTitle={bookJson.title}
                              bookAuthor={bookJson.author}
                              fontSize={fontSize}
                              themeCfg={themeCfg}
                              endOfBookLabel={t.readerEndOfBook}
                            />
                            <PhysicalBookPageSheet
                              page={rightPage}
                              side="right"
                              bookTitle={bookJson.title}
                              bookAuthor={bookJson.author}
                              fontSize={fontSize}
                              themeCfg={themeCfg}
                              endOfBookLabel={t.readerEndOfBook}
                            />
                          </>
                        ) : (
                          <PhysicalBookPageSheet
                            page={leftPage}
                            side="single"
                            bookTitle={bookJson.title}
                            bookAuthor={bookJson.author}
                            fontSize={fontSize}
                            themeCfg={themeCfg}
                            endOfBookLabel={t.readerEndOfBook}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Book Turn Controls & Jump Bar */}
                <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center justify-between sm:justify-start gap-2">
                    <button
                      type="button"
                      onClick={handlePrevSpread}
                      disabled={!canGoPrev}
                      className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-40 cursor-pointer ${themeCfg.pageBorder} ${themeCfg.header}`}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      <span>{t.readerTurnPrev}</span>
                    </button>

                    <span className={`text-xs font-mono tabular-nums px-2 ${themeCfg.muted}`}>
                      {isDesktopSpread && rightPage
                        ? `${leftPage?.pageNumber ?? 1}–${rightPage.pageNumber}`
                        : `${leftPage?.pageNumber ?? 1}`}{' '}
                      / {totalDisplayedPages}
                    </span>

                    <button
                      type="button"
                      onClick={handleNextSpread}
                      disabled={!canGoNext}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#172554] disabled:opacity-40 cursor-pointer"
                    >
                      <span>{t.readerTurnNext}</span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 sm:hidden">
                      <button
                        type="button"
                        onClick={() => setFontSize((s) => Math.max(14, s - 1))}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border ${themeCfg.pageBorder}`}
                        aria-label={t.readerFontSmaller}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="font-mono text-xs tabular-nums">{fontSize}</span>
                      <button
                        type="button"
                        onClick={() => setFontSize((s) => Math.min(23, s + 1))}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border ${themeCfg.pageBorder}`}
                        aria-label={t.readerFontLarger}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <form onSubmit={handleJumpPage} className="flex items-center gap-2">
                      <label htmlFor="jump-page-input" className={`text-xs ${themeCfg.muted}`}>
                        {t.readerGoToPage}
                      </label>
                      <input
                        id="jump-page-input"
                        type="number"
                        min={1}
                        max={totalDisplayedPages}
                        value={pageInput}
                        onChange={(e) => setPageInput(e.target.value)}
                        className={`h-9 w-16 rounded-md border px-2 text-center font-mono text-xs tabular-nums ${themeCfg.input}`}
                      />
                      <button
                        type="submit"
                        className={`h-9 rounded-md border px-3 text-xs font-medium cursor-pointer ${themeCfg.pageBorder} ${themeCfg.header}`}
                      >
                        {t.readerGoButton}
                      </button>
                    </form>
                  </div>
                </div>

                <p className={`mt-3 text-center text-xs hidden lg:block ${themeCfg.muted}`}>
                  {t.readerSpreadHint}
                </p>
              </>
            )
          ) : (
            /* Scanned Archive Book Fallback */
            <section className="space-y-6">
              <div className={`rounded-xl border p-5 text-sm ${themeCfg.pageBorder} ${themeCfg.card}`}>
                <p className={themeCfg.muted}>{t.readerScannedNotice}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <a
                    href={getZiyouzReadUrl(bookJson.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-medium text-white hover:bg-[#172554]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.readerOpenNewTab}</span>
                  </a>
                  <a
                    href={getZiyouzDownloadUrl(bookJson.id)}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-medium ${themeCfg.pageBorder}`}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {t.readerDownloadSource} ({bookJson.fileFormat})
                    </span>
                  </a>
                  <Link
                    to="/?category=171-e-readerlar-uchun-epub-kitoblar"
                    className={`text-xs font-medium underline underline-offset-4 ${themeCfg.accentText}`}
                  >
                    {t.readerSwitchToEpub}
                  </Link>
                </div>
              </div>

              {bookJson.fileFormat === 'PDF' && (
                <div className={`overflow-hidden rounded-xl border ${themeCfg.pageBorder}`}>
                  <iframe
                    src={`${getZiyouzReadUrl(bookJson.id)}#view=FitH`}
                    title={bookJson.title}
                    className="h-[72vh] min-h-[520px] w-full bg-white"
                  />
                </div>
              )}
            </section>
          )}

          {/* Reader Footer Navigation */}
          <footer className={`mt-12 border-t pt-8 ${themeCfg.pageBorder}`}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <Link to="/">
                <KelajakLogo inverted={theme === 'night'} />
              </Link>

              <div className="flex flex-wrap items-center gap-4 text-sm">
                <Link
                  to={`/book/${bookJson.id}`}
                  state={summaryForSave ? { book: summaryForSave } : undefined}
                  className={`font-medium underline underline-offset-4 ${themeCfg.accentText}`}
                >
                  {t.readerBackToBook}
                </Link>
                <a
                  href={getBookJsonDownloadUrl(bookJson.id)}
                  className={`inline-flex items-center gap-1 underline underline-offset-4 ${themeCfg.muted}`}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.downloadJsonButton}</span>
                </a>
              </div>
            </div>
          </footer>
        </main>
      )}
    </div>
  );
}
