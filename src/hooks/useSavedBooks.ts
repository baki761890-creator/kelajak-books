import { useCallback, useEffect, useState } from 'react';
import type { BookSummary } from '../types/book';

const STORAGE_KEY = 'kelajak_books_ziyouz_saved_v1';

function readSavedBooks(): BookSummary[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(
          (b): b is BookSummary =>
            typeof b === 'object' &&
            b !== null &&
            typeof b.id === 'number' &&
            typeof b.title === 'string',
        )
      : [];
  } catch {
    return [];
  }
}

export function useSavedBooks() {
  const [savedBooks, setSavedBooks] = useState<BookSummary[]>(() => readSavedBooks());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedBooks));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedBooks]);

  const isSaved = useCallback(
    (id: number) => savedBooks.some((b) => b.id === id),
    [savedBooks],
  );

  const toggleSave = useCallback((book: BookSummary) => {
    setSavedBooks((prev) => {
      const exists = prev.some((b) => b.id === book.id);
      if (exists) {
        return prev.filter((b) => b.id !== book.id);
      }
      return [book, ...prev];
    });
  }, []);

  const removeSaved = useCallback((id: number) => {
    setSavedBooks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  return {
    savedBooks,
    isSaved,
    toggleSave,
    removeSaved,
  };
}
