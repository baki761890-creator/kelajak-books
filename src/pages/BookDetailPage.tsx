import { ArrowLeft, Bookmark, BookOpen, Download, ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { BookCover } from '../components/BookCover';
import { ContrastSwitcher } from '../components/ContrastSwitcher';
import { useLanguage } from '../i18n/LanguageContext';
import {
  formatFileSize,
  getBookById,
  getBookJsonDownloadUrl,
} from '../services/ziyouz';
import type { BookDetail, BookSummary } from '../types/book';

interface BookDetailPageProps {
  isSaved: (id: number) => boolean;
  onToggleSave: (book: BookSummary) => void;
}

export function BookDetailPage({ isSaved, onToggleSave }: BookDetailPageProps) {
  const { bookId = '' } = useParams<{ bookId: string }>();
  const numericId = Number(bookId);
  const location = useLocation();
  const navigate = useNavigate();
  const { lang: uiLang, t } = useLanguage();

  const seedBook = (location.state as { book?: BookSummary } | null)?.book;

  const [detail, setDetail] = useState<BookDetail | null>(
    seedBook && seedBook.id === numericId
      ? {
          ...seedBook,
          fileFormat: seedBook.sourceFormat || 'EPUB',
          ziyouzPageUrl: `https://ziyouz.com/kutubxona/category/${seedBook.categorySlug}`,
        }
      : null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    getBookById(numericId, controller.signal)
      .then((res) => {
        setDetail(res);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : t.bookNotFoundTitle);
        setLoading(false);
      });

    return () => controller.abort();
  }, [numericId]);

  const saved = Number.isFinite(numericId) ? isSaved(numericId) : false;

  if (loading && !detail) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-5 w-40 animate-pulse rounded bg-[var(--bg-skeleton)]" />
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="aspect-[3/4] w-full animate-pulse rounded-xl bg-[var(--bg-skeleton)]" />
          </div>
          <div className="space-y-4 lg:col-span-8">
            <div className="h-10 w-3/4 animate-pulse rounded bg-[var(--bg-skeleton)]" />
            <div className="h-5 w-1/2 animate-pulse rounded bg-[var(--bg-skeleton)]" />
            <div className="mt-6 h-12 w-56 animate-pulse rounded-lg bg-[var(--bg-skeleton)]" />
            <div className="mt-8 h-48 w-full animate-pulse rounded bg-[var(--bg-skeleton)]" />
          </div>
        </div>
      </div>
    );
  }

  if (error && !detail) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-serif text-3xl font-semibold text-[var(--text-primary)]">
          {t.bookNotFoundTitle}
        </h1>
        <p className="mt-3 text-sm text-[var(--text-secondary)]">{error}</p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t.backShort}</span>
          </button>
          <Link
            to="/"
            className="inline-flex min-h-[42px] items-center rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
          >
            {t.goHomeButton}
          </Link>
        </div>
      </div>
    );
  }

  if (!detail) return null;

  const languageName =
    detail.language === 'ru' ? t.metaLangRuValue : t.metaLangUzValue;
  const displayCategory =
    uiLang === 'ru' && detail.categoryLabelRu
      ? detail.categoryLabelRu
      : detail.categoryLabel;
  const isIlibrary = detail.ziyouzPageUrl.includes('ilibrary.ru');
  const sourceLinkLabel = isIlibrary
    ? uiLang === 'ru'
      ? 'Открыть на ilibrary.ru'
      : 'ilibrary.ru’da ochish'
    : t.openInZiyouz;
  const sourceTag = isIlibrary ? `ilibrary #${detail.id}` : `Ziyouz #${detail.id}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Top Back Navigation & Contrast Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.backToCatalog}</span>
        </button>

        <div className="flex flex-wrap items-center gap-4">
          <ContrastSwitcher compact showLabel={false} />
          <a
            href={detail.ziyouzPageUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--accent-link)]"
          >
            <span>{sourceLinkLabel}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* 2-Column Asymmetric Book Presentation */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Sticky Cover Column */}
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <div className="mx-auto max-w-[300px] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-cover-frame)] shadow-sm lg:max-w-none">
              <BookCover
                coverImage={detail.coverImage}
                title={detail.title}
                author={detail.author}
                categoryLabel={displayCategory}
              />
            </div>

            <p className="mt-3 text-center text-xs text-[var(--text-muted)] font-mono tabular-nums lg:text-left">
              {sourceTag}
            </p>
          </div>
        </div>

        {/* Right Editorial Metadata & Actions Column */}
        <div className="lg:col-span-8">
          <p className="text-xs font-medium tracking-widest uppercase text-[var(--accent-warm)]">
            {displayCategory}
          </p>

          <h1 className="mt-2.5 font-serif text-3xl font-semibold leading-tight text-[var(--text-primary)] sm:text-4xl lg:text-[2.75rem] text-balance">
            {detail.title}
          </h1>

          <p className="mt-3 text-base text-[var(--text-secondary)] sm:text-lg">
            {t.authorLabel}:{' '}
            <span className="font-medium text-[var(--text-primary)]">
              {detail.author || t.authorUnknown}
            </span>
          </p>

          {/* Primary Contiguous Action Module */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to={`/read/${detail.id}`}
              state={{ book: detail }}
              className="inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-lg bg-[var(--accent-primary)] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>{t.readNowButton}</span>
            </Link>

            <a
              href={getBookJsonDownloadUrl(detail.id)}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-alt)] whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{t.downloadJsonButton}</span>
            </a>

            <button
              type="button"
              onClick={() => onToggleSave(detail)}
              className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border px-5 py-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                saved
                  ? 'border-[var(--accent-link)] bg-[var(--bg-surface-alt)] text-[var(--accent-link)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)]'
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${saved ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{saved ? t.savedButton : t.saveForLater}</span>
            </button>
          </div>

          {/* Museum-grade Accession Metadata Definition List */}
          <dl className="mt-9 grid grid-cols-1 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] sm:grid-cols-2 sm:divide-y-0">
            <div className="flex justify-between gap-4 py-3.5 sm:border-b sm:border-[var(--border-subtle)] sm:pr-6">
              <dt className="text-sm text-[var(--text-muted)]">{t.metaLanguage}</dt>
              <dd className="text-sm font-medium text-[var(--text-primary)]">
                {languageName}
              </dd>
            </div>

            <div className="flex justify-between gap-4 py-3.5 sm:border-b sm:border-[var(--border-subtle)] sm:pl-6">
              <dt className="text-sm text-[var(--text-muted)]">{t.metaFormat}</dt>
              <dd className="font-mono text-sm font-medium text-[var(--text-primary)]">
                {t.metaFormatValue} ({detail.fileFormat})
              </dd>
            </div>

            <div className="flex justify-between gap-4 py-3.5 sm:border-b sm:border-[var(--border-subtle)] sm:pr-6">
              <dt className="text-sm text-[var(--text-muted)]">{t.metaCategory}</dt>
              <dd className="text-sm font-medium text-right">
                <Link
                  to={`/?lang=${detail.language || 'uz'}&category=${encodeURIComponent(detail.categorySlug)}`}
                  className="text-[var(--accent-link)] underline underline-offset-4"
                >
                  {displayCategory}
                </Link>
              </dd>
            </div>

            <div className="flex justify-between gap-4 py-3.5 sm:border-b sm:border-[var(--border-subtle)] sm:pl-6">
              <dt className="text-sm text-[var(--text-muted)]">{t.metaSize}</dt>
              <dd className="font-mono text-sm font-medium text-[var(--text-primary)] tabular-nums">
                {loading && !detail.fileSizeBytes
                  ? t.metaSizeDetecting
                  : detail.fileSizeBytes
                    ? formatFileSize(detail.fileSizeBytes, t.metaSizeUnknown)
                    : t.metaSizeUnknown}
              </dd>
            </div>

            <div className="flex justify-between gap-4 py-3.5 sm:col-span-2">
              <dt className="text-sm text-[var(--text-muted)]">{t.metaFileName}</dt>
              <dd className="text-sm font-medium text-[var(--text-primary)] text-right truncate max-w-md">
                {detail.fileName || detail.rawTitle}
              </dd>
            </div>
          </dl>

          {/* Editorial Description */}
          <section className="mt-9">
            <h2 className="font-serif text-2xl font-semibold text-[var(--text-primary)]">
              {t.aboutEditionTitle}
            </h2>
            <p className="mt-3 max-w-prose text-base leading-relaxed text-[var(--text-secondary)]">
              «{detail.rawTitle}» {t.aboutEditionBodyStart}{' '}
              <Link
                to={`/?lang=${detail.language || 'uz'}&category=${encodeURIComponent(detail.categorySlug)}`}
                className="font-medium text-[var(--accent-link)] underline underline-offset-4"
              >
                {displayCategory}
              </Link>{' '}
              {t.aboutEditionBodyEnd}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
