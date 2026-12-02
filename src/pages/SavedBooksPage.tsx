import { BookOpen, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BookCover } from '../components/BookCover';
import { ContrastSwitcher } from '../components/ContrastSwitcher';
import { useLanguage } from '../i18n/LanguageContext';
import type { BookSummary } from '../types/book';

interface SavedBooksPageProps {
  savedBooks: BookSummary[];
  onRemove: (id: number) => void;
}

export function SavedBooksPage({ savedBooks, onRemove }: SavedBooksPageProps) {
  const { lang, t } = useLanguage();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <p className="text-xs font-medium tracking-widest uppercase text-[var(--accent-warm)]">
          {t.savedShelfEyebrow}
        </p>
        <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[var(--text-primary)] sm:text-4xl">
              {t.savedPageTitle}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)] tabular-nums">
              {t.foundCountPrefix} {savedBooks.length}{' '}
              {lang === 'ru' ? t.statEpubUnit : t.foundCountSuffix}
            </p>
          </div>
          <ContrastSwitcher compact />
        </div>
      </div>

      {savedBooks.length === 0 ? (
        <div className="mt-12 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
          <h2 className="font-serif text-2xl font-semibold text-[var(--text-primary)]">
            {t.savedEmptyTitle}
          </h2>
          <p className="mt-2 mx-auto max-w-md text-sm text-[var(--text-secondary)]">
            {t.savedEmptySubtitle}
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex min-h-[44px] items-center rounded-lg bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
          >
            {t.heroCtaCatalog}
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:gap-8">
          {savedBooks.map((book) => {
            const displayCategory =
              lang === 'ru' && book.categoryLabelRu
                ? book.categoryLabelRu
                : book.categoryLabel;
            return (
              <div key={book.id} className="flex flex-col">
                <Link
                  to={`/book/${book.id}`}
                  state={{ book }}
                  className="group flex flex-1 flex-col"
                >
                  <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-cover-frame)] transition-shadow group-hover:shadow-md">
                    <BookCover
                      coverImage={book.coverImage}
                      title={book.title}
                      author={book.author}
                      categoryLabel={displayCategory}
                    />
                  </div>
                  <div className="mt-3.5">
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {displayCategory}
                    </p>
                    <h3 className="mt-1 font-serif text-lg font-semibold text-[var(--text-primary)] line-clamp-2 group-hover:text-[var(--accent-link)]">
                      {book.title}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--text-secondary)] truncate">
                      {book.author || displayCategory}
                    </p>
                  </div>
                </Link>

                <div className="mt-4 flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <Link
                    to={`/read/${book.id}`}
                    state={{ book }}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-medium text-white hover:bg-[var(--accent-primary-hover)] whitespace-nowrap"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.readNowButton}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => onRemove(book.id)}
                    aria-label={`${book.title} ${t.savedRemoveAria}`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:border-red-400/50 hover:bg-red-500/10 hover:text-red-500 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
