import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext';
import type { BookSummary } from '../types/book';
import { BookCover } from './BookCover';

interface BookCardProps {
  book: BookSummary;
}

export function BookCard({ book }: BookCardProps) {
  const { lang: uiLang, t } = useLanguage();
  const languageLabel = book.language === 'ru' ? t.cardLangRu : t.cardLangUz;
  const displayCategory =
    uiLang === 'ru' && book.categoryLabelRu ? book.categoryLabelRu : book.categoryLabel;

  return (
    <Link
      to={`/book/${book.id}`}
      state={{ book }}
      className="group flex flex-col bg-transparent transition-transform duration-200 ease-out hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded-lg"
    >
      <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-cover-frame)] transition-shadow duration-200 group-hover:shadow-md">
        <BookCover
          coverImage={book.coverImage}
          title={book.title}
          author={book.author}
          categoryLabel={displayCategory}
        />
      </div>

      <div className="mt-3.5 flex flex-1 flex-col">
        {/* Zero-pill quiet metadata line */}
        <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] tabular-nums truncate">
          <span className="truncate">{displayCategory}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[var(--accent-link)] font-medium shrink-0">
            {languageLabel}
          </span>
        </div>

        <h3 className="mt-1.5 font-serif text-lg font-semibold leading-snug text-[var(--text-primary)] line-clamp-2 group-hover:text-[var(--accent-link)] transition-colors">
          {book.title}
        </h3>

        <p className="mt-1 text-sm text-[var(--text-secondary)] truncate">
          {book.author || displayCategory}
        </p>
      </div>
    </Link>
  );
}
