import { ArrowDown, ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { BookCard } from '../components/BookCard';
import { ContrastSwitcher } from '../components/ContrastSwitcher';
import { Pagination } from '../components/Pagination';
import { useLanguage } from '../i18n/LanguageContext';
import { FEATURED_CATEGORIES, PAGE_SIZE, searchBooks } from '../services/ziyouz';
import type {
  BookLanguageFilter,
  BookSortOption,
  BookSummary,
  CatalogStats,
  WriterGroup,
  WriterPreset,
  ZiyouzCategory,
} from '../types/book';

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const { lang: uiLang, t } = useLanguage();

  const urlQuery = searchParams.get('q') ?? '';
  const urlCategory = searchParams.get('category') || 'all';
  const rawLang = searchParams.get('lang');
  const urlLang: BookLanguageFilter =
    rawLang === 'all' || rawLang === 'uz' || rawLang === 'ru' ? rawLang : uiLang;
  const urlWriter = searchParams.get('writer') || 'all';
  const urlSort = (searchParams.get('sort') as BookSortOption) || 'default';
  const urlPage = Math.max(1, Number(searchParams.get('page')) || 1);

  const [inputValue, setInputValue] = useState(urlQuery);
  const [writerGroup, setWriterGroup] = useState<WriterGroup>('all');
  const [books, setBooks] = useState<BookSummary[]>([]);
  const [categories, setCategories] = useState<ZiyouzCategory[]>([]);
  const [writers, setWriters] = useState<WriterPreset[]>([]);
  const [stats, setStats] = useState<CatalogStats | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const catalogRef = useRef<HTMLElement>(null);
  const prevUiLangRef = useRef(uiLang);

  const sortOptions: Array<{ value: BookSortOption; label: string }> = [
    { value: 'default', label: t.sortDefault },
    { value: 'title', label: t.sortTitle },
    { value: 'author', label: t.sortAuthor },
    { value: 'newest', label: t.sortNewest },
  ];

  const languageTabs: Array<{ value: BookLanguageFilter; label: string }> = [
    { value: 'all', label: t.langAll },
    { value: 'uz', label: t.langUz },
    { value: 'ru', label: t.langRu },
  ];

  useEffect(() => {
    setInputValue(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    if (location.pathname === '/catalog') {
      catalogRef.current?.scrollIntoView({ block: 'start' });
    }
  }, [location.pathname]);

  // Switch works automatically when navbar language perspective switches (O'zbekcha <-> Русский)
  useEffect(() => {
    if (prevUiLangRef.current !== uiLang) {
      prevUiLangRef.current = uiLang;
      setWriterGroup('all');
      const next = new URLSearchParams();
      if (urlQuery.trim()) next.set('q', urlQuery.trim());
      next.set('lang', uiLang);
      setSearchParams(next);
    }
  }, [uiLang, urlQuery, setSearchParams]);

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.replace('#', ''));
      if (target) {
        setTimeout(() => {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    }
  }, [location.hash]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    searchBooks({
      query: urlQuery,
      category: urlCategory,
      lang: urlLang,
      writer: urlWriter,
      sort: sortOptions.some((s) => s.value === urlSort) ? urlSort : 'default',
      page: urlPage,
      limit: PAGE_SIZE,
      signal: controller.signal,
    })
      .then((res) => {
        setBooks(res.books);
        setTotalCount(res.totalCount);
        setTotalPages(res.totalPages);
        setCategories(res.categories);
        setWriters(res.writers ?? []);
        if (res.stats) {
          setStats(res.stats);
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(
          err instanceof Error
            ? err.message
            : t.errorTitle,
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [urlQuery, urlCategory, urlLang, urlWriter, urlSort, urlPage, reloadTick]);

  const hasUzWriters = useMemo(
    () => writers.some((w) => w.group === 'uz'),
    [writers],
  );
  const hasRuWriters = useMemo(
    () => writers.some((w) => w.group === 'ru'),
    [writers],
  );
  const hasMultipleWriterGroups = hasUzWriters && hasRuWriters;

  const visibleWriters = useMemo(() => {
    if (!hasMultipleWriterGroups || writerGroup === 'all') return writers;
    return writers.filter((w) => w.group === writerGroup);
  }, [writers, writerGroup, hasMultipleWriterGroups]);

  const visibleFeaturedCategories = useMemo(
    () =>
      FEATURED_CATEGORIES.filter(
        (cat) => cat.language === 'all' || urlLang === 'all' || cat.language === urlLang,
      ),
    [urlLang],
  );

  const updateParams = (updates: {
    q?: string;
    category?: string;
    lang?: BookLanguageFilter;
    writer?: string;
    sort?: BookSortOption;
    page?: number;
  }) => {
    const next = new URLSearchParams();
    const nextQ = updates.q !== undefined ? updates.q : urlQuery;
    const nextCategory = updates.category !== undefined ? updates.category : urlCategory;
    const nextLang = updates.lang !== undefined ? updates.lang : urlLang;
    const nextWriter = updates.writer !== undefined ? updates.writer : urlWriter;
    const nextSort = updates.sort !== undefined ? updates.sort : urlSort;
    const nextPage = updates.page !== undefined ? updates.page : urlPage;

    if (nextQ.trim()) next.set('q', nextQ.trim());
    if (nextCategory && nextCategory !== 'all') next.set('category', nextCategory);
    if (nextLang) next.set('lang', nextLang);
    if (nextWriter && nextWriter !== 'all') next.set('writer', nextWriter);
    if (nextSort && nextSort !== 'default') next.set('sort', nextSort);
    if (nextPage > 1) next.set('page', String(nextPage));

    setSearchParams(next);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateParams({ q: inputValue, page: 1 });
  };

  const handleClearSearch = () => {
    setInputValue('');
    updateParams({ q: '', page: 1 });
  };

  const handleCategoryChange = (slug: string) => {
    updateParams({ category: slug, page: 1 });
  };

  const handleLanguageChange = (nextLang: BookLanguageFilter) => {
    setWriterGroup('all');
    updateParams({ lang: nextLang, category: 'all', writer: 'all', page: 1 });
  };

  const handleWriterChange = (writerId: string) => {
    const nextWriter = urlWriter === writerId ? 'all' : writerId;
    updateParams({ writer: nextWriter, page: 1 });
  };

  const handleSortChange = (sortValue: BookSortOption) => {
    updateParams({ sort: sortValue, page: 1 });
  };

  const handlePageChange = (newPage: number) => {
    updateParams({ page: newPage });
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToCatalog = () => {
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div>
      {/* Editorial Hero Split */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] transition-colors duration-200">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Editorial Headline, Primary Action & Display Contrast Switcher */}
            <div className="flex flex-col justify-between lg:col-span-6 py-2">
              <div>
                <p className="text-xs font-medium tracking-widest uppercase text-[var(--accent-warm)]">
                  {t.heroEyebrow}
                </p>
                <h1 className="mt-4 font-serif text-4xl font-semibold leading-[1.12] tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-[3.25rem] text-balance">
                  {t.heroTitle}
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                  {t.heroSubtitle}
                </p>
              </div>

              <div className="mt-8 space-y-5">
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={scrollToCatalog}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t.heroCtaCatalog}</span>
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <Link
                    to="/saved"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-alt)] whitespace-nowrap shrink-0"
                  >
                    <span>{t.heroCtaSaved}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>

                {/* Display Contrast Controls directly on Main Screen */}
                <div className="pt-2">
                  <ContrastSwitcher />
                </div>
              </div>
            </div>

            {/* Right Column: Full-height Hero Editorial Image */}
            <div className="lg:col-span-6">
              <figure className="flex h-full flex-col">
                <div className="relative h-64 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-cover-frame)] sm:h-80 lg:h-full lg:min-h-[360px]">
                  <img
                    src="/src/assets/images/hero_kelajak_library_1796118075171.jpg"
                    alt={t.heroCaption}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <figcaption className="mt-2.5 text-xs font-serif italic text-[var(--text-muted)]">
                  {t.heroCaption}
                </figcaption>
              </figure>
            </div>
          </div>

          {/* 4-Column Operational Summary Strip */}
          <div className="mt-10 grid grid-cols-2 gap-6 border-t border-[var(--border-subtle)] pt-8 md:grid-cols-4">
            <div>
              <p className="font-mono text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                {stats ? `${stats.total.toLocaleString('uz-UZ')}+` : '850+'}
              </p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.statTotalLabel}</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                {stats ? `${stats.epubCount}` : '530+'} {t.statEpubUnit}
              </p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.statEpubLabel}</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                {stats ? `${stats.ruCount}` : '520+'} {t.statRuUnit}
              </p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.statRuLabel}</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                {t.statFreeValue}
              </p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.statFreeLabel}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog, Search & Filters Section */}
      <section
        id="catalog"
        ref={catalogRef}
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
      >
        <div className="flex flex-col gap-6 border-b border-[var(--border-subtle)] pb-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
                {t.catalogTitle}
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                {t.catalogSubtitle}
              </p>
            </div>

            {!loading && !error && (
              <p className="text-sm text-[var(--text-muted)] tabular-nums">
                {t.foundCountPrefix}{' '}
                <span className="font-medium text-[var(--text-primary)]">
                  {totalCount.toLocaleString('uz-UZ')}
                </span>{' '}
                {t.foundCountSuffix}
              </p>
            )}
          </div>

          {/* Language Segmented Selector */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-muted)] mr-1">
              {t.filterLanguageLabel}
            </span>
            {languageTabs.map((tab) => {
              const isActive = urlLang === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => handleLanguageChange(tab.value)}
                  className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search Form, Category Select & Sort Bar */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <form
              onSubmit={handleSearchSubmit}
              className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <input
                  id="catalog-search-input"
                  type="search"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  aria-label={t.searchAria}
                  className="h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-10 pr-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25"
                />
                {inputValue && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    aria-label={t.searchClear}
                    className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center rounded-lg bg-[var(--accent-primary)] px-6 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.searchButton}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-3">
              {categories.length > 0 && (
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="category-select"
                    className="text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap"
                  >
                    {t.categoryLabel}
                  </label>
                  <select
                    id="category-select"
                    value={urlCategory}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="h-11 max-w-[230px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25 cursor-pointer"
                  >
                    <option value="all">{t.allCategories}</option>
                    {categories.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {uiLang === 'ru' && cat.labelRu ? cat.labelRu : cat.label} ({cat.count})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2">
                <label
                  htmlFor="sort-select"
                  className="text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap"
                >
                  {t.sortLabel}
                </label>
                <select
                  id="sort-select"
                  value={urlSort}
                  onChange={(e) => handleSortChange(e.target.value as BookSortOption)}
                  className="h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25 cursor-pointer"
                >
                  {sortOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Great Writers Filter Bar (Uzbek & Russian Authors) */}
          {writers.length > 0 && (
            <div id="writers" className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-[var(--text-secondary)] mr-1">
                    {t.writersSectionTitle}
                  </span>
                  {hasMultipleWriterGroups &&
                    (
                      [
                        { id: 'all', label: t.writersGroupAll },
                        { id: 'uz', label: t.writersGroupUz },
                        { id: 'ru', label: t.writersGroupRu },
                      ] as Array<{ id: WriterGroup; label: string }>
                    ).map((grp) => (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => setWriterGroup(grp.id)}
                        className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          writerGroup === grp.id
                            ? 'bg-[#9A3412] text-white'
                            : 'bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {grp.label}
                      </button>
                    ))}
                </div>

                {urlWriter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => handleWriterChange('all')}
                    className="text-xs font-medium text-[var(--accent-link)] underline underline-offset-4 cursor-pointer"
                  >
                    {t.writersReset}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => updateParams({ writer: 'all', page: 1 })}
                  className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    urlWriter === 'all'
                      ? 'bg-[var(--accent-active-dark)] text-[var(--accent-active-dark-text)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.writersReset}
                </button>
                {visibleWriters.map((w) => {
                  const isActive = urlWriter === w.id;
                  const displayName = uiLang === 'ru' ? w.nameRu : w.nameUz;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => handleWriterChange(w.id)}
                      className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                        isActive
                          ? 'bg-[var(--accent-primary)] text-white'
                          : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {displayName} · {w.count}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Interactive Featured Category Filter Bar */}
          <div id="categories" className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {visibleFeaturedCategories.map((cat) => {
              const isActive = urlCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => handleCategoryChange(cat.slug)}
                  className={`min-h-[40px] rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[var(--accent-active-dark)] text-[var(--accent-active-dark-text)]'
                      : 'bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {uiLang === 'ru' ? cat.labelRu : cat.labelUz}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div
            aria-busy="true"
            aria-label={t.loadingBooksAria}
            className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:gap-8"
          >
            {Array.from({ length: PAGE_SIZE }).map((_, i) => (
              <div key={i} className="flex flex-col">
                <div className="aspect-[3/4] w-full animate-pulse rounded-lg bg-[var(--bg-skeleton)]" />
                <div className="mt-3.5 h-3 w-28 animate-pulse rounded bg-[var(--bg-skeleton)]" />
                <div className="mt-2 h-5 w-4/5 animate-pulse rounded bg-[var(--bg-skeleton)]" />
                <div className="mt-1.5 h-4 w-3/5 animate-pulse rounded bg-[var(--bg-skeleton)]" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="mt-12 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
            <h3 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
              {t.errorTitle}
            </h3>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{error}</p>
            <button
              type="button"
              onClick={() => setReloadTick((n) => n + 1)}
              className="mt-5 inline-flex min-h-[42px] items-center rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
            >
              {t.retryButton}
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && books.length === 0 && (
          <div className="mt-12 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
            <h3 className="font-serif text-2xl font-semibold text-[var(--text-primary)]">
              {t.emptyTitle}
            </h3>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{t.emptySubtitle}</p>
            <button
              type="button"
              onClick={() => {
                setInputValue('');
                setSearchParams(new URLSearchParams());
              }}
              className="mt-6 inline-flex min-h-[42px] items-center rounded-lg bg-[var(--accent-active-dark)] px-5 py-2.5 text-sm font-medium text-[var(--accent-active-dark-text)] cursor-pointer"
            >
              {t.showAllBooks}
            </button>
          </div>
        )}

        {/* Results Grid */}
        {!loading && !error && books.length > 0 && (
          <>
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:gap-8">
              {books.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>

            <Pagination
              currentPage={urlPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              disabled={loading}
            />
          </>
        )}
      </section>
    </div>
  );
}
