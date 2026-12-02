import type {
  BookDetail,
  BookJsonContent,
  BookLanguageFilter,
  BookSortOption,
  BookSummary,
  SearchBooksResponse,
} from '../types/book';

export const PAGE_SIZE = 16;

export interface FeaturedCategoryTab {
  slug: string;
  labelUz: string;
  labelRu: string;
  language: 'all' | 'uz' | 'ru';
}

export const FEATURED_CATEGORIES: FeaturedCategoryTab[] = [
  { slug: 'all', labelUz: 'Barchasi', labelRu: 'Все', language: 'all' },
  {
    slug: '171-e-readerlar-uchun-epub-kitoblar',
    labelUz: 'O‘zbek adabiyoti (EPUB)',
    labelRu: 'Узбекская литература (EPUB)',
    language: 'uz',
  },
  {
    slug: '39-o-zbek-mumtoz-adabiyoti',
    labelUz: 'O‘zbek mumtoz adabiyoti',
    labelRu: 'Узбекская классика',
    language: 'uz',
  },
  {
    slug: '40-alisher-navoiy-asarlari',
    labelUz: 'Alisher Navoiy',
    labelRu: 'Алишер Навои',
    language: 'uz',
  },
  {
    slug: '41-o-zbek-nasri',
    labelUz: 'O‘zbek nasri',
    labelRu: 'Узбекская проза',
    language: 'uz',
  },
  {
    slug: 'ru-klassicheskaya-proza',
    labelUz: 'Rus mumtoz nasri',
    labelRu: 'Русская классическая проза',
    language: 'ru',
  },
  {
    slug: 'ru-klassicheskaya-literatura',
    labelUz: 'Rus mumtoz adabiyoti',
    labelRu: 'Русская классика',
    language: 'ru',
  },
  {
    slug: 'ru-poeziya',
    labelUz: 'Rus she’riyati',
    labelRu: 'Русская поэзия',
    language: 'ru',
  },
  {
    slug: '86-uzbekskaya-klassicheskaya-literatura',
    labelUz: 'O‘zbek mumtoz (Ruscha)',
    labelRu: 'Узбекская классика (Ziyouz)',
    language: 'ru',
  },
  {
    slug: '87-uzbekskaya-sovremennaya-proza',
    labelUz: 'Zamonaviy nasr (Ruscha)',
    labelRu: 'Современная проза',
    language: 'ru',
  },
  {
    slug: '92-russkoyazychnaya-proza-uzbekistana',
    labelUz: 'Rus tilidagi nasr',
    labelRu: 'Русскоязычная проза',
    language: 'ru',
  },
  {
    slug: '93-russkoyazychnaya-poeziya-uzbekistana',
    labelUz: 'Rus tilidagi she’riyat',
    labelRu: 'Русскоязычная поэзия',
    language: 'ru',
  },
];

export function getZiyouzReadUrl(id: number): string {
  return `/api/ziyouz/read/${id}`;
}

export function getZiyouzDownloadUrl(id: number): string {
  return `/api/ziyouz/download/${id}`;
}

export function getBookJsonDownloadUrl(id: number): string {
  return `/api/ziyouz/books/${id}/json?download=1`;
}

export function formatFileSize(bytes?: number, unknownLabel = 'Aniqlanmoqda'): string {
  if (!bytes || bytes <= 0) return unknownLabel;
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export interface SearchBooksParams {
  query?: string;
  category?: string;
  lang?: BookLanguageFilter;
  writer?: string;
  sort?: BookSortOption;
  page?: number;
  limit?: number;
  signal?: AbortSignal;
}

const detailClientCache = new Map<number, BookDetail>();
const jsonClientCache = new Map<number, BookJsonContent>();

export async function searchBooks({
  query = '',
  category = 'all',
  lang = 'all',
  writer = 'all',
  sort = 'default',
  page = 1,
  limit = PAGE_SIZE,
  signal,
}: SearchBooksParams): Promise<SearchBooksResponse> {
  const params = new URLSearchParams({
    page: String(Math.max(1, page)),
    limit: String(limit),
  });

  if (query.trim()) params.set('q', query.trim());
  if (category && category !== 'all') params.set('category', category);
  if (lang && lang !== 'all') params.set('lang', lang);
  if (writer && writer !== 'all') params.set('writer', writer);
  if (sort && sort !== 'default') params.set('sort', sort);

  const response = await fetch(`/api/ziyouz/books?${params.toString()}`, { signal });
  if (!response.ok) {
    const errBody = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errBody?.error || `Ziyouz katalogi xatosi (${response.status})`);
  }

  return (await response.json()) as SearchBooksResponse;
}

export async function getBookById(
  id: number,
  signal?: AbortSignal,
): Promise<BookDetail> {
  if (!Number.isFinite(id) || id <= 0) {
    throw new Error('Noto‘g‘ri kitob identifikatori.');
  }

  const cached = detailClientCache.get(id);
  if (cached) return cached;

  const response = await fetch(`/api/ziyouz/books/${id}`, { signal });
  if (!response.ok) {
    const errBody = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errBody?.error || `Kitob topilmadi (${response.status})`);
  }

  const detail = (await response.json()) as BookDetail;
  detailClientCache.set(id, detail);
  return detail;
}

export async function getBookJson(
  id: number,
  signal?: AbortSignal,
): Promise<BookJsonContent> {
  if (!Number.isFinite(id) || id <= 0) {
    throw new Error('Noto‘g‘ri kitob identifikatori.');
  }

  const cached = jsonClientCache.get(id);
  if (cached) return cached;

  const response = await fetch(`/api/ziyouz/books/${id}/json`, { signal });
  if (!response.ok) {
    const errBody = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errBody?.error || `Kitob matnini yuklashda xatolik (${response.status})`);
  }

  const data = (await response.json()) as BookJsonContent;
  jsonClientCache.set(id, data);
  return data;
}

export function getCategoryShortLabel(book: BookSummary): string {
  return book.categoryLabel || 'Ziyouz kutubxonasi';
}
