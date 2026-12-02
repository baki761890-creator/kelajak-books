export type BookLanguage = 'uz' | 'ru';
export type BookLanguageFilter = 'all' | 'uz' | 'ru';
export type BookSourceFormat = 'EPUB' | 'PDF' | 'TEXT';
export type WriterGroup = 'all' | 'uz' | 'ru';

export interface BookSummary {
  id: number;
  slug: string;
  rawTitle: string;
  title: string;
  author: string;
  categorySlug: string;
  categoryLabel: string;
  categoryLabelRu?: string;
  downloadPath: string;
  coverImage: string;
  language?: BookLanguage;
  sourceFormat?: BookSourceFormat;
}

export interface BookDetail extends BookSummary {
  fileUrl?: string;
  fileName?: string;
  fileFormat: string;
  fileSizeBytes?: number;
  lastModified?: string;
  ziyouzPageUrl: string;
}

export interface BookJsonPage {
  pageNumber: number;
  chapterTitle?: string;
  paragraphs: string[];
}

export interface BookJsonContent {
  id: number;
  slug: string;
  title: string;
  author: string;
  categorySlug: string;
  categoryLabel: string;
  categoryLabelRu?: string;
  coverImage: string;
  language?: BookLanguage;
  sourceFormat?: BookSourceFormat;
  fileFormat: string;
  fileSizeBytes?: number;
  description?: string;
  ziyouzPageUrl: string;
  totalPages: number;
  wordCount: number;
  estimatedReadMinutes: number;
  hasTextLayer: boolean;
  pages: BookJsonPage[];
}

export interface ZiyouzCategory {
  slug: string;
  label: string;
  labelRu?: string;
  count: number;
  language?: BookLanguage;
}

export interface WriterPreset {
  id: string;
  nameUz: string;
  nameRu: string;
  group: 'uz' | 'ru';
  count: number;
  uzCount: number;
  ruCount: number;
}

export interface CatalogStats {
  total: number;
  uzCount: number;
  ruCount: number;
  epubCount: number;
}

export interface SearchBooksResponse {
  books: BookSummary[];
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
  categories: ZiyouzCategory[];
  writers?: WriterPreset[];
  stats?: CatalogStats;
}

export type BookSortOption = 'default' | 'title' | 'author' | 'newest';
