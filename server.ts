import express from 'express';
import JSZip from 'jszip';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ZIYOUZ_ORIGIN = 'https://ziyouz.com';
const ILIBRARY_ORIGIN = 'https://ilibrary.ru';
const ILIBRARY_ID_OFFSET = 1_000_000;
const CATALOG_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours
const PORT = Number(process.env.PORT) || 3000;

const COVER_IMAGES = {
  uzbekProse: '/src/assets/images/cover_uzbek_prose_1796119773488.jpg',
  classicalNavoiy: '/src/assets/images/cover_classical_navoiy_1796119773114.jpg',
  worldLiterature: '/src/assets/images/cover_world_literature_1796119775420.jpg',
  historyScience: '/src/assets/images/cover_history_science_1796119775547.jpg',
  folkloreChildren: '/src/assets/images/cover_folklore_children_1796119775696.jpg',
} as const;

const COVER_IMAGE_LIST = [
  COVER_IMAGES.uzbekProse,
  COVER_IMAGES.classicalNavoiy,
  COVER_IMAGES.worldLiterature,
  COVER_IMAGES.historyScience,
  COVER_IMAGES.folkloreChildren,
];

type BookLanguage = 'uz' | 'ru';
type BookSourceFormat = 'EPUB' | 'PDF' | 'TEXT';

interface ZiyouzBook {
  id: number;
  slug: string;
  rawTitle: string;
  title: string;
  author: string;
  categorySlug: string;
  categoryLabel: string;
  categoryLabelRu: string;
  downloadPath: string;
  coverImage: string;
  language: BookLanguage;
  sourceFormat: BookSourceFormat;
  ilibraryTextId?: number;
}

interface ZiyouzCategory {
  slug: string;
  label: string;
  labelRu: string;
  count: number;
  language: BookLanguage;
}

interface WriterDefinition {
  id: string;
  nameUz: string;
  nameRu: string;
  group: 'uz' | 'ru';
  matchers: string[];
}

interface WriterPreset {
  id: string;
  nameUz: string;
  nameRu: string;
  group: 'uz' | 'ru';
  count: number;
  uzCount: number;
  ruCount: number;
}

interface ZiyouzBookDetail extends ZiyouzBook {
  fileUrl?: string;
  fileName?: string;
  fileFormat: string;
  fileSizeBytes?: number;
  lastModified?: string;
  ziyouzPageUrl: string;
}

interface BookJsonPage {
  pageNumber: number;
  chapterTitle?: string;
  paragraphs: string[];
}

interface ZiyouzBookJson {
  id: number;
  slug: string;
  title: string;
  author: string;
  categorySlug: string;
  categoryLabel: string;
  categoryLabelRu: string;
  coverImage: string;
  language: BookLanguage;
  sourceFormat: BookSourceFormat;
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

// Verified digital-text Ziyouz Uzbek PDFs (no login locks, full extractable text layer)
const VERIFIED_UZBEK_TEXT_PDFS: Array<{
  id: number;
  slug: string;
  rawTitle: string;
  categorySlug: string;
}> = [
  {
    id: 6043,
    slug: 'zahiriddin-muhammad-bobur-boburnoma-tabdil',
    rawTitle: 'Zahiriddin Muhammad Bobur. Boburnoma (tabdil)',
    categorySlug: '39-o-zbek-mumtoz-adabiyoti',
  },
  {
    id: 6042,
    slug: 'zahiriddin-muhammad-bobur-boburnoma-akademik-nashr',
    rawTitle: 'Zahiriddin Muhammad Bobur. Boburnoma (akademik nashr)',
    categorySlug: '39-o-zbek-mumtoz-adabiyoti',
  },
  {
    id: 12552,
    slug: 'zahiriddin-muhammad-bobur-devoni-2004',
    rawTitle: 'Zahiriddin Muhammad Bobur. Devon',
    categorySlug: '39-o-zbek-mumtoz-adabiyoti',
  },
  {
    id: 13489,
    slug: 'alisher-navoiy-g-azallar-sharhlar-1991',
    rawTitle: 'Alisher Navoiy. G‘azallar va sharhlar',
    categorySlug: '40-alisher-navoiy-asarlari',
  },
  {
    id: 6179,
    slug: 'abbos-said-qariya-qissalar-hikoyalar',
    rawTitle: 'Abbos Said. Qariya (qissalar, hikoyalar)',
    categorySlug: '41-o-zbek-nasri',
  },
];

// Curated literary Russian categories from Ziyouz uzlib (all verified open, non-login)
const UZLIB_ALLOWED_CATEGORIES = new Set<string>([
  '85-uzbekskoe-ustnoe-narodnoe-tvorchestvo',
  '86-uzbekskaya-klassicheskaya-literatura',
  '87-uzbekskaya-sovremennaya-proza',
  '88-uzbekskaya-sovremennaya-poeziya',
  '89-uzbekskaya-dramaturgiya',
  '90-uzbekskaya-detskaya-literatura',
  '91-sborniki-po-uzbekskoj-literatury',
  '92-russkoyazychnaya-proza-uzbekistana',
  '93-russkoyazychnaya-poeziya-uzbekistana',
  '94-karakalpakskaya-literatura',
  '170-izbrannaya-lirika-vostoka',
]);

// Verified Russian classical authors on ilibrary.ru (100% full-text Russian literature)
const ILIBRARY_AUTHORS: Array<{
  slug: string;
  authorRu: string;
  categorySlug: string;
  limit: number;
}> = [
  { slug: 'pushkin', authorRu: 'Александр Пушкин', categorySlug: 'ru-klassicheskaya-literatura', limit: 16 },
  { slug: 'dostoevski', authorRu: 'Фёдор Достоевский', categorySlug: 'ru-klassicheskaya-proza', limit: 14 },
  { slug: 'tolstoy', authorRu: 'Лев Толстой', categorySlug: 'ru-klassicheskaya-proza', limit: 16 },
  { slug: 'chekhov', authorRu: 'Антон Чехов', categorySlug: 'ru-klassicheskaya-proza', limit: 18 },
  { slug: 'gogol', authorRu: 'Николай Гоголь', categorySlug: 'ru-klassicheskaya-proza', limit: 14 },
  { slug: 'lermontov', authorRu: 'Михаил Лермонтов', categorySlug: 'ru-klassicheskaya-literatura', limit: 14 },
  { slug: 'turgenev', authorRu: 'Иван Тургенев', categorySlug: 'ru-klassicheskaya-proza', limit: 14 },
  { slug: 'bulgakov', authorRu: 'Михаил Булгаков', categorySlug: 'ru-klassicheskaya-proza', limit: 12 },
  { slug: 'gorky', authorRu: 'Максим Горький', categorySlug: 'ru-klassicheskaya-proza', limit: 14 },
  { slug: 'esenin', authorRu: 'Сергей Есенин', categorySlug: 'ru-poeziya', limit: 14 },
  { slug: 'a-a-akhmatova', authorRu: 'Анна Ахматова', categorySlug: 'ru-poeziya', limit: 12 },
  { slug: 'bunin', authorRu: 'Иван Бунин', categorySlug: 'ru-klassicheskaya-proza', limit: 12 },
  { slug: 'kuprin', authorRu: 'Александр Куприн', categorySlug: 'ru-klassicheskaya-proza', limit: 12 },
  { slug: 'goncharov', authorRu: 'Иван Гончаров', categorySlug: 'ru-klassicheskaya-proza', limit: 6 },
];

const GREAT_WRITER_DEFINITIONS: WriterDefinition[] = [
  // Buyuk o‘zbek yozuvchilari va mutafakkirlari
  {
    id: 'navoiy',
    nameUz: 'Alisher Navoiy',
    nameRu: 'Алишер Навои',
    group: 'uz',
    matchers: ['alisher navoiy', 'navoiy', 'алишер навои'],
  },
  {
    id: 'bobur',
    nameUz: 'Zahiriddin Bobur',
    nameRu: 'Захириддин Бабур',
    group: 'uz',
    matchers: ['bobur', 'babur', 'бабур'],
  },
  {
    id: 'qodiriy',
    nameUz: 'Abdulla Qodiriy',
    nameRu: 'Абдулла Кадыри',
    group: 'uz',
    matchers: ['abdulla qodiriy', 'qodiriy'],
  },
  {
    id: 'cholpon',
    nameUz: 'Abdulhamid Cho‘lpon',
    nameRu: 'Абдулхамид Чулпан',
    group: 'uz',
    matchers: ['cholpon', 'chulpon'],
  },
  {
    id: 'qahhor',
    nameUz: 'Abdulla Qahhor',
    nameRu: 'Абдулла Каххар',
    group: 'uz',
    matchers: ['abdulla qahhor', 'qahhor', 'kahhar'],
  },
  {
    id: 'oybek',
    nameUz: 'Oybek',
    nameRu: 'Айбек',
    group: 'uz',
    matchers: ['oybek', 'ajbek'],
  },
  {
    id: 'qodirov',
    nameUz: 'Pirimqul Qodirov',
    nameRu: 'Пиримкул Кадыров',
    group: 'uz',
    matchers: ['pirimqul qodirov', 'pirimkul', 'кадыров'],
  },
  {
    id: 'togay-murod',
    nameUz: 'Tog‘ay Murod',
    nameRu: 'Тогай Мурод',
    group: 'uz',
    matchers: ['togay murod'],
  },
  {
    id: 'tohir-malik',
    nameUz: 'Tohir Malik',
    nameRu: 'Тахир Малик',
    group: 'uz',
    matchers: ['tohir malik'],
  },
  {
    id: 'vohidov',
    nameUz: 'Erkin Vohidov',
    nameRu: 'Эркин Вахидов',
    group: 'uz',
    matchers: ['erkin vohidov'],
  },
  {
    id: 'oripov',
    nameUz: 'Abdulla Oripov',
    nameRu: 'Абдулла Арипов',
    group: 'uz',
    matchers: ['abdulla oripov'],
  },
  // Buyuk rus yozuvchilari va shoirlari
  {
    id: 'pushkin',
    nameUz: 'Aleksandr Pushkin',
    nameRu: 'Александр Пушкин',
    group: 'ru',
    matchers: ['aleksandr pushkin', 'александр пушкин', 'пушкин'],
  },
  {
    id: 'dostoyevskiy',
    nameUz: 'Fyodor Dostoyevskiy',
    nameRu: 'Фёдор Достоевский',
    group: 'ru',
    matchers: ['dostoyevskiy', 'dostoevskiy', 'достоевский'],
  },
  {
    id: 'tolstoy',
    nameUz: 'Lev Tolstoy',
    nameRu: 'Лев Толстой',
    group: 'ru',
    matchers: ['lev tolstoy', 'лев толстой'],
  },
  {
    id: 'chexov',
    nameUz: 'Anton Chexov',
    nameRu: 'Антон Чехов',
    group: 'ru',
    matchers: ['anton chexov', 'антон чехов', 'чехов'],
  },
  {
    id: 'gogol',
    nameUz: 'Nikolay Gogol',
    nameRu: 'Николай Гоголь',
    group: 'ru',
    matchers: ['gogol', 'николай гоголь', 'гоголь'],
  },
  {
    id: 'lermontov',
    nameUz: 'Mixail Lermontov',
    nameRu: 'Михаил Лермонтов',
    group: 'ru',
    matchers: ['lermontov', 'михаил лермонтов', 'лермонтов'],
  },
  {
    id: 'turgenev',
    nameUz: 'Ivan Turgenev',
    nameRu: 'Иван Тургенев',
    group: 'ru',
    matchers: ['turgenev', 'иван тургенев', 'тургенев'],
  },
  {
    id: 'bulgakov',
    nameUz: 'Mixail Bulgakov',
    nameRu: 'Михаил Булгаков',
    group: 'ru',
    matchers: ['bulgakov', 'михаил булгаков', 'булгаков'],
  },
  {
    id: 'gorkiy',
    nameUz: 'Maksim Gorkiy',
    nameRu: 'Максим Горький',
    group: 'ru',
    matchers: ['gorkiy', 'максим горький', 'горький'],
  },
  {
    id: 'esenin',
    nameUz: 'Sergey Yesenin',
    nameRu: 'Сергей Есенин',
    group: 'ru',
    matchers: ['yesenin', 'сергей есенин', 'есенин'],
  },
];

const CATEGORY_LABELS_UZ: Record<string, string> = {
  '171-e-readerlar-uchun-epub-kitoblar': 'O‘zbek adabiyoti',
  '39-o-zbek-mumtoz-adabiyoti': 'O‘zbek mumtoz adabiyoti',
  '40-alisher-navoiy-asarlari': 'Alisher Navoiy asarlari',
  '41-o-zbek-nasri': 'O‘zbek nasri',
  'ru-klassicheskaya-proza': 'Rus mumtoz nasri',
  'ru-klassicheskaya-literatura': 'Rus mumtoz adabiyoti',
  'ru-poeziya': 'Rus she’riyati',
  '85-uzbekskoe-ustnoe-narodnoe-tvorchestvo': 'Xalq og‘zaki ijodi (Rus tilida)',
  '86-uzbekskaya-klassicheskaya-literatura': 'Mumtoz adabiyot (Rus tilida)',
  '87-uzbekskaya-sovremennaya-proza': 'Zamonaviy nasr (Rus tilida)',
  '88-uzbekskaya-sovremennaya-poeziya': 'Zamonaviy she’riyat (Rus tilida)',
  '89-uzbekskaya-dramaturgiya': 'Dramaturgiya (Rus tilida)',
  '90-uzbekskaya-detskaya-literatura': 'Bolalar adabiyoti (Rus tilida)',
  '91-sborniki-po-uzbekskoj-literatury': 'Adabiy to‘plamlar (Rus tilida)',
  '92-russkoyazychnaya-proza-uzbekistana': 'Rus tilidagi nasr',
  '93-russkoyazychnaya-poeziya-uzbekistana': 'Rus tilidagi she’riyat',
  '94-karakalpakskaya-literatura': 'Qoraqalpoq adabiyoti (Rus tilida)',
  '170-izbrannaya-lirika-vostoka': 'Sharq lirikasi (Rus tilida)',
};

const CATEGORY_LABELS_RU: Record<string, string> = {
  '171-e-readerlar-uchun-epub-kitoblar': 'Узбекская литература',
  '39-o-zbek-mumtoz-adabiyoti': 'Узбекская классика',
  '40-alisher-navoiy-asarlari': 'Произведения Алишера Навои',
  '41-o-zbek-nasri': 'Узбекская проза',
  'ru-klassicheskaya-proza': 'Русская классическая проза',
  'ru-klassicheskaya-literatura': 'Русская классика',
  'ru-poeziya': 'Русская поэзия',
  '85-uzbekskoe-ustnoe-narodnoe-tvorchestvo': 'Узбекский фольклор',
  '86-uzbekskaya-klassicheskaya-literatura': 'Узбекская классическая литература',
  '87-uzbekskaya-sovremennaya-proza': 'Узбекская современная проза',
  '88-uzbekskaya-sovremennaya-poeziya': 'Узбекская поэзия',
  '89-uzbekskaya-dramaturgiya': 'Узбекская драматургия',
  '90-uzbekskaya-detskaya-literatura': 'Детская литература',
  '91-sborniki-po-uzbekskoj-literatury': 'Литературные сборники',
  '92-russkoyazychnaya-proza-uzbekistana': 'Русскоязычная проза Узбекистана',
  '93-russkoyazychnaya-poeziya-uzbekistana': 'Русскоязычная поэзия Узбекистана',
  '94-karakalpakskaya-literatura': 'Каракалпакская литература',
  '170-izbrannaya-lirika-vostoka': 'Избранная лирика Востока',
};

const CYRILLIC_CHAR_RE = /[А-Яа-яЁёЎўҚқҒғҲҳ]/;
const CYRILLIC_VOWELS = new Set([
  'а', 'е', 'ё', 'и', 'о', 'у', 'ы', 'э', 'ю', 'я', 'ў',
  'А', 'Е', 'Ё', 'И', 'О', 'У', 'Ы', 'Э', 'Ю', 'Я', 'Ў',
]);
const CYRILLIC_LETTERS_RE = /[А-Яа-яЁёЎўҚқҒғҲҳ]/;
const CYRILLIC_UPPER_RE = /[А-ЯЁЎҚҒҲ]/;

const SINGLE_CYRILLIC_MAP: Record<string, string> = {
  а: 'a', А: 'A',
  б: 'b', Б: 'B',
  в: 'v', В: 'V',
  г: 'g', Г: 'G',
  д: 'd', Д: 'D',
  ж: 'j', Ж: 'J',
  з: 'z', З: 'Z',
  и: 'i', И: 'I',
  й: 'y', Й: 'Y',
  к: 'k', К: 'K',
  л: 'l', Л: 'L',
  м: 'm', М: 'M',
  н: 'n', Н: 'N',
  о: 'o', О: 'O',
  п: 'p', П: 'P',
  р: 'r', Р: 'R',
  с: 's', С: 'S',
  т: 't', Т: 'T',
  у: 'u', У: 'U',
  ф: 'f', Ф: 'F',
  х: 'x', Х: 'X',
  ы: 'i', Ы: 'I',
  э: 'e', Э: 'E',
  қ: 'q', Қ: 'Q',
  ҳ: 'h', Ҳ: 'H',
  ў: 'o‘', Ў: 'O‘',
  ғ: 'g‘', Ғ: 'G‘',
  ъ: '’', Ъ: '’',
  ь: '', Ь: '',
};

const DIGRAPH_CYRILLIC_MAP: Record<string, [string, string]> = {
  ё: ['yo', 'yo'],
  Ё: ['Yo', 'YO'],
  ш: ['sh', 'sh'],
  Ш: ['Sh', 'SH'],
  ч: ['ch', 'ch'],
  Ч: ['Ch', 'CH'],
  ю: ['yu', 'yu'],
  Ю: ['Yu', 'YU'],
  я: ['ya', 'ya'],
  Я: ['Ya', 'YA'],
};

function cyrillToUzbekLatin(input: string): string {
  if (!input || !CYRILLIC_CHAR_RE.test(input)) return input;

  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const prev = i > 0 ? input[i - 1] : '';
    const next = i + 1 < input.length ? input[i + 1] : '';
    const isAllCapsContext =
      CYRILLIC_UPPER_RE.test(next) ||
      (prev && CYRILLIC_UPPER_RE.test(prev) && !CYRILLIC_LETTERS_RE.test(next));

    if (DIGRAPH_CYRILLIC_MAP[ch]) {
      const [titleForm, upperForm] = DIGRAPH_CYRILLIC_MAP[ch];
      out += isAllCapsContext ? upperForm : titleForm;
      continue;
    }

    if (ch === 'е' || ch === 'Е') {
      const atWordStart = !prev || !CYRILLIC_LETTERS_RE.test(prev);
      const afterVowelOrSign =
        CYRILLIC_VOWELS.has(prev) || prev === 'ъ' || prev === 'Ъ' || prev === 'ь' || prev === 'Ь';
      if (atWordStart || afterVowelOrSign) {
        if (ch === 'Е') {
          out += isAllCapsContext ? 'YE' : 'Ye';
        } else {
          out += 'ye';
        }
      } else {
        out += ch === 'Е' ? 'E' : 'e';
      }
      continue;
    }

    if (ch === 'ц' || ch === 'Ц') {
      const afterVowel = prev && CYRILLIC_VOWELS.has(prev);
      if (afterVowel) {
        out += ch === 'Ц' ? (isAllCapsContext ? 'TS' : 'Ts') : 'ts';
      } else {
        out += ch === 'Ц' ? 'S' : 's';
      }
      continue;
    }

    if (ch === 'щ' || ch === 'Щ') {
      out += ch === 'Щ' ? (isAllCapsContext ? 'SHCH' : 'Shch') : 'shch';
      continue;
    }

    if (ch in SINGLE_CYRILLIC_MAP) {
      out += SINGLE_CYRILLIC_MAP[ch];
      continue;
    }

    out += ch;
  }

  return out;
}

function cleanUzbekTitle(rawLabel: string, language: BookLanguage): string {
  if (language === 'ru') return rawLabel;
  return cyrillToUzbekLatin(rawLabel)
    .replace(/\s*\(cyr\)\s*/gi, ' ')
    .replace(/\s*\(kir\.?\)\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function selectCoverForBook(
  categorySlug: string,
  id: number,
  rawTitle = '',
): string {
  const slug = categorySlug.toLowerCase();
  const titleLower = rawTitle.toLowerCase();

  if (
    slug.includes('mumtoz') ||
    slug.includes('navoiy') ||
    slug.includes('klassicheskaya') ||
    slug.includes('lirika-vostoka') ||
    titleLower.includes('navoi') ||
    titleLower.includes('навои') ||
    titleLower.includes('bobur') ||
    titleLower.includes('бабур')
  ) {
    return COVER_IMAGES.classicalNavoiy;
  }
  if (
    slug.includes('bolalar') ||
    slug.includes('detskaya') ||
    slug.includes('narodnoe-tvorchestvo')
  ) {
    return COVER_IMAGES.folkloreChildren;
  }
  if (
    slug.startsWith('ru-') ||
    slug.includes('russkoyazychnaya') ||
    slug.includes('karakalpakskaya')
  ) {
    return COVER_IMAGES.worldLiterature;
  }
  if (slug.includes('poeziya') || slug.includes('epub') || slug.includes('proza') || slug.includes('nasr')) {
    return COVER_IMAGES.uzbekProse;
  }
  return COVER_IMAGE_LIST[id % COVER_IMAGE_LIST.length];
}

const CP1251_ENTITY_MAP: Record<number, string> = {
  133: '…',
  145: '‘',
  146: '’',
  147: '“',
  148: '”',
  149: '•',
  150: '–',
  151: '—',
  171: '«',
  187: '»',
};

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&lsquo;|&#8216;/g, '‘')
    .replace(/&rsquo;|&#8217;/g, '’')
    .replace(/&ldquo;|&#8220;/g, '“')
    .replace(/&rdquo;|&#8221;/g, '”')
    .replace(/&laquo;/g, '«')
    .replace(/&raquo;/g, '»')
    .replace(/&ndash;|&#8211;/g, '–')
    .replace(/&mdash;|&#8212;/g, '—')
    .replace(/&hellip;|&#8230;/g, '…')
    .replace(/&nbsp;|&#160;|&#8239;/g, ' ')
    .replace(/&eacute;/g, 'é')
    .replace(/&egrave;/g, 'è')
    .replace(/&agrave;/g, 'à')
    .replace(/&bdquo;/g, '„')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      if (CP1251_ENTITY_MAP[code]) return CP1251_ENTITY_MAP[code];
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function slugToCategoryLabelUz(slug: string): string {
  if (CATEGORY_LABELS_UZ[slug]) return CATEGORY_LABELS_UZ[slug];
  const cleaned = slug.replace(/^\d+-/, '').replace(/-/g, ' ');
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function slugToCategoryLabelRu(slug: string): string {
  if (CATEGORY_LABELS_RU[slug]) return CATEGORY_LABELS_RU[slug];
  return slugToCategoryLabelUz(slug);
}

function splitAuthorAndTitle(rawTitle: string): { author: string; title: string } {
  const dotIdx = rawTitle.indexOf('. ');
  if (dotIdx > 2 && dotIdx < 48) {
    const candidateAuthor = rawTitle.slice(0, dotIdx).trim();
    const restTitle = rawTitle.slice(dotIdx + 2).trim();
    const wordCount = candidateAuthor.split(/\s+/).length;
    if (wordCount <= 5 && restTitle.length > 0) {
      return { author: candidateAuthor, title: restTitle };
    }
  }
  return { author: '', title: rawTitle };
}

function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[‘’`´ʻʼ']/g, "'")
    .replace(/o'/g, 'o')
    .replace(/g'/g, 'g')
    .replace(/\s+/g, ' ')
    .trim();
}

function bookMatchesWriter(book: ZiyouzBook, writerDef: WriterDefinition): boolean {
  const haystack = normalizeSearchText(`${book.rawTitle} ${book.author} ${book.title}`);
  return writerDef.matchers.some((m) => haystack.includes(normalizeSearchText(m)));
}

function parseZiyouzBooksFromHtml(
  html: string,
  options: {
    language: BookLanguage;
    sourceFormat: BookSourceFormat;
    defaultCategorySlug?: string;
    allowedCategories?: Set<string>;
  },
): ZiyouzBook[] {
  const linkRe =
    /href="(\/kutubxona\/category\/([^"?]+)\?download=(\d+):([^"]+))"\s*>([^<]+)<\/a>/g;
  const parsed: ZiyouzBook[] = [];
  const seen = new Set<number>();

  let match: RegExpExecArray | null;
  while ((match = linkRe.exec(html)) !== null) {
    const [, downloadPath, categorySlug, idStr, slug, rawLabel] = match;
    const id = Number(idStr);
    if (!Number.isFinite(id) || seen.has(id)) continue;

    if (options.allowedCategories && !options.allowedCategories.has(categorySlug)) {
      continue;
    }

    const decoded = decodeHtmlEntities(rawLabel).trim();
    if (!decoded || decoded.toLowerCase() === 'saqlash') continue;

    seen.add(id);

    const isCyrVariant = /\(cyr\)|\(kir\.?\)/i.test(decoded);
    const cleanLabel = cleanUzbekTitle(decoded, options.language);
    if (!cleanLabel) continue;

    const effectiveCategory = options.defaultCategorySlug || categorySlug;
    const { author, title } = splitAuthorAndTitle(cleanLabel);
    const categoryLabel = slugToCategoryLabelUz(effectiveCategory);
    const categoryLabelRu = slugToCategoryLabelRu(effectiveCategory);
    const coverImage = selectCoverForBook(effectiveCategory, id, cleanLabel);

    parsed.push({
      id,
      slug,
      rawTitle: cleanLabel,
      title,
      author,
      categorySlug: effectiveCategory,
      categoryLabel,
      categoryLabelRu,
      downloadPath,
      coverImage,
      language: options.language,
      sourceFormat: options.sourceFormat,
      ...(isCyrVariant ? { _isCyrVariant: true } : {}),
    } as ZiyouzBook);
  }

  return parsed;
}

async function fetchIlibraryHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'KelajakBooks/1.0 (+https://ilibrary.ru)' },
  });
  if (!res.ok) {
    throw new Error(`ilibrary.ru javob bermadi (${res.status})`);
  }
  const buf = await res.arrayBuffer();
  return new TextDecoder('windows-1251').decode(buf);
}

async function fetchIlibraryBooksForAuthor(authorInfo: {
  slug: string;
  authorRu: string;
  categorySlug: string;
  limit: number;
}): Promise<ZiyouzBook[]> {
  try {
    const html = await fetchIlibraryHtml(
      `${ILIBRARY_ORIGIN}/author/${authorInfo.slug}/index.html`,
    );
    const workRe = /href="\/text\/(\d+)\/(?:p\.1\/)?index\.html"[^>]*>([^<]+)<\/a>/g;
    const seen = new Set<number>();
    const books: ZiyouzBook[] = [];

    let match: RegExpExecArray | null;
    while ((match = workRe.exec(html)) !== null) {
      const textId = Number(match[1]);
      if (!Number.isFinite(textId) || seen.has(textId)) continue;
      seen.add(textId);

      const title = decodeHtmlEntities(match[2]).replace(/\s+/g, ' ').trim();
      if (!title || title.length < 2) continue;

      const bookId = ILIBRARY_ID_OFFSET + textId;
      const rawTitle = `${authorInfo.authorRu}. ${title}`;

      books.push({
        id: bookId,
        slug: `ilibrary-${textId}`,
        rawTitle,
        title,
        author: authorInfo.authorRu,
        categorySlug: authorInfo.categorySlug,
        categoryLabel: slugToCategoryLabelUz(authorInfo.categorySlug),
        categoryLabelRu: slugToCategoryLabelRu(authorInfo.categorySlug),
        downloadPath: `/text/${textId}/index.html`,
        coverImage: selectCoverForBook(authorInfo.categorySlug, bookId, rawTitle),
        language: 'ru',
        sourceFormat: 'TEXT',
        ilibraryTextId: textId,
      });

      if (books.length >= authorInfo.limit) break;
    }

    return books;
  } catch {
    return [];
  }
}

interface ZiyouzCatalogCache {
  books: ZiyouzBook[];
  categories: ZiyouzCategory[];
  writers: WriterPreset[];
  byId: Map<number, ZiyouzBook>;
  stats: {
    total: number;
    uzCount: number;
    ruCount: number;
    epubCount: number;
  };
  fetchedAt: number;
}

let catalogCache: ZiyouzCatalogCache | null = null;
let catalogPromise: Promise<ZiyouzCatalogCache> | null = null;
const detailCache = new Map<number, ZiyouzBookDetail>();
const jsonBookCache = new Map<number, ZiyouzBookJson>();

function setJsonCache(id: number, data: ZiyouzBookJson) {
  if (jsonBookCache.size >= 60) {
    const firstKey = jsonBookCache.keys().next().value;
    if (typeof firstKey === 'number') {
      jsonBookCache.delete(firstKey);
    }
  }
  jsonBookCache.set(id, data);
}

async function fetchHtml(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'KelajakBooks/1.0 (+https://ziyouz.com)',
      Accept: 'text/html,application/xhtml+xml',
    },
  });
  if (!response.ok) {
    throw new Error(`Kutubxona javob bermadi (${response.status})`);
  }
  return response.text();
}

async function loadZiyouzCatalog(): Promise<ZiyouzCatalogCache> {
  const now = Date.now();
  if (catalogCache && now - catalogCache.fetchedAt < CATALOG_TTL_MS) {
    return catalogCache;
  }

  if (catalogPromise) {
    return catalogPromise;
  }

  catalogPromise = (async (): Promise<ZiyouzCatalogCache> => {
    const epubStarts = [0, 100, 200, 300, 400];
    const epubPromises = epubStarts.map((start) =>
      fetchHtml(
        `${ZIYOUZ_ORIGIN}/kutubxona/category/171-e-readerlar-uchun-epub-kitoblar?start=${start}`,
      ).catch(() => ''),
    );

    const ilibraryPromises = ILIBRARY_AUTHORS.map((authorInfo) =>
      fetchIlibraryBooksForAuthor(authorInfo),
    );

    const [uzlibHtml, epubPagesHtml, ilibraryLists] = await Promise.all([
      fetchHtml(`${ZIYOUZ_ORIGIN}/kutubxona/uzlib?showall=1`).catch(() => ''),
      Promise.all(epubPromises),
      Promise.all(ilibraryPromises),
    ]);

    const rawEpubBooks: Array<ZiyouzBook & { _isCyrVariant?: boolean }> = [];
    for (const pageHtml of epubPagesHtml) {
      if (!pageHtml) continue;
      rawEpubBooks.push(
        ...(parseZiyouzBooksFromHtml(pageHtml, {
          language: 'uz',
          sourceFormat: 'EPUB',
          defaultCategorySlug: '171-e-readerlar-uchun-epub-kitoblar',
        }) as Array<ZiyouzBook & { _isCyrVariant?: boolean }>),
      );
    }

    // Deduplicate EPUBs: prefer native Latin copy over "(cyr)" duplicate
    const nativeLatinKeys = new Set<string>();
    for (const b of rawEpubBooks) {
      if (!b._isCyrVariant) {
        nativeLatinKeys.add(normalizeSearchText(b.rawTitle));
      }
    }

    const byId = new Map<number, ZiyouzBook>();
    const uzBooks: ZiyouzBook[] = [];

    // Add curated verified Uzbek digital-text PDF classics first (e.g. Boburnoma, Bobur Devoni, Navoiy)
    for (const v of VERIFIED_UZBEK_TEXT_PDFS) {
      if (byId.has(v.id)) continue;
      const { author, title } = splitAuthorAndTitle(v.rawTitle);
      const book: ZiyouzBook = {
        id: v.id,
        slug: v.slug,
        rawTitle: v.rawTitle,
        title,
        author,
        categorySlug: v.categorySlug,
        categoryLabel: slugToCategoryLabelUz(v.categorySlug),
        categoryLabelRu: slugToCategoryLabelRu(v.categorySlug),
        downloadPath: `/kutubxona/category/${v.categorySlug}?download=${v.id}:${v.slug}`,
        coverImage: selectCoverForBook(v.categorySlug, v.id, v.rawTitle),
        language: 'uz',
        sourceFormat: 'PDF',
      };
      byId.set(book.id, book);
      uzBooks.push(book);
    }

    // Add native Latin EPUBs
    for (const b of rawEpubBooks) {
      if (b._isCyrVariant || byId.has(b.id)) continue;
      const cleanBook: ZiyouzBook = {
        id: b.id,
        slug: b.slug,
        rawTitle: b.rawTitle,
        title: b.title,
        author: b.author,
        categorySlug: b.categorySlug,
        categoryLabel: b.categoryLabel,
        categoryLabelRu: b.categoryLabelRu,
        downloadPath: b.downloadPath,
        coverImage: b.coverImage,
        language: 'uz',
        sourceFormat: 'EPUB',
      };
      byId.set(cleanBook.id, cleanBook);
      uzBooks.push(cleanBook);
    }

    // Add unique (cyr)-only EPUBs (transliterated into Uzbek Latin!)
    for (const b of rawEpubBooks) {
      if (!b._isCyrVariant || byId.has(b.id)) continue;
      const key = normalizeSearchText(b.rawTitle);
      if (nativeLatinKeys.has(key)) continue;
      nativeLatinKeys.add(key);
      const cleanBook: ZiyouzBook = {
        id: b.id,
        slug: b.slug,
        rawTitle: b.rawTitle,
        title: b.title,
        author: b.author,
        categorySlug: b.categorySlug,
        categoryLabel: b.categoryLabel,
        categoryLabelRu: b.categoryLabelRu,
        downloadPath: b.downloadPath,
        coverImage: b.coverImage,
        language: 'uz',
        sourceFormat: 'EPUB',
      };
      byId.set(cleanBook.id, cleanBook);
      uzBooks.push(cleanBook);
    }

    // Russian books: interleave ilibrary.ru Russian classics across authors first
    const ruBooks: ZiyouzBook[] = [];
    const maxPerAuthor = Math.max(0, ...ilibraryLists.map((list) => list.length));
    for (let i = 0; i < maxPerAuthor; i += 1) {
      for (const authorList of ilibraryLists) {
        const item = authorList[i];
        if (item && !byId.has(item.id)) {
          byId.set(item.id, item);
          ruBooks.push(item);
        }
      }
    }

    // Append curated Ziyouz uzlib literary works in Russian (Navoiy, Bobur, Qahhor, etc.)
    if (uzlibHtml) {
      const parsedUzlib = parseZiyouzBooksFromHtml(uzlibHtml, {
        language: 'ru',
        sourceFormat: 'PDF',
        allowedCategories: UZLIB_ALLOWED_CATEGORIES,
      });
      for (const b of parsedUzlib) {
        if (!byId.has(b.id)) {
          byId.set(b.id, b);
          ruBooks.push(b);
        }
      }
    }

    // Interleave Uzbek & Russian books in combined 'all' mode
    const books: ZiyouzBook[] = [];
    let uzIdx = 0;
    let ruIdx = 0;
    while (uzIdx < uzBooks.length || ruIdx < ruBooks.length) {
      if (uzIdx < uzBooks.length) books.push(uzBooks[uzIdx++]);
      if (uzIdx < uzBooks.length) books.push(uzBooks[uzIdx++]);
      if (ruIdx < ruBooks.length) books.push(ruBooks[ruIdx++]);
    }

    const catCount = new Map<
      string,
      { count: number; language: BookLanguage; label: string; labelRu: string }
    >();
    for (const b of books) {
      const existing = catCount.get(b.categorySlug);
      if (existing) {
        existing.count += 1;
      } else {
        catCount.set(b.categorySlug, {
          count: 1,
          language: b.language,
          label: b.categoryLabel,
          labelRu: b.categoryLabelRu,
        });
      }
    }

    const categories: ZiyouzCategory[] = Array.from(catCount.entries())
      .map(([slug, info]) => ({
        slug,
        label: info.label,
        labelRu: info.labelRu,
        count: info.count,
        language: info.language,
      }))
      .sort((a, b) => b.count - a.count);

    const writers: WriterPreset[] = GREAT_WRITER_DEFINITIONS.map((def) => {
      let uzCount = 0;
      let ruCount = 0;
      for (const b of books) {
        if (bookMatchesWriter(b, def)) {
          if (b.language === 'ru') ruCount += 1;
          else uzCount += 1;
        }
      }
      return {
        id: def.id,
        nameUz: def.nameUz,
        nameRu: def.nameRu,
        group: def.group,
        count: uzCount + ruCount,
        uzCount,
        ruCount,
      };
    }).filter((w) => w.count > 0);

    const fullTextCount = books.filter(
      (b) =>
        b.sourceFormat === 'EPUB' ||
        b.sourceFormat === 'TEXT' ||
        VERIFIED_UZBEK_TEXT_PDFS.some((p) => p.id === b.id),
    ).length;

    catalogCache = {
      books,
      categories,
      writers,
      byId,
      stats: {
        total: books.length,
        uzCount: uzBooks.length,
        ruCount: ruBooks.length,
        epubCount: fullTextCount,
      },
      fetchedAt: Date.now(),
    };
    return catalogCache;
  })();

  try {
    return await catalogPromise;
  } finally {
    catalogPromise = null;
  }
}

function detectFormatFromPath(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.epub')) return 'EPUB';
  if (lower.endsWith('.pdf')) return 'PDF';
  if (lower.endsWith('.txt')) return 'TXT';
  return 'PDF';
}

async function resolveZiyouzBookDetail(book: ZiyouzBook): Promise<ZiyouzBookDetail> {
  const cached = detailCache.get(book.id);
  if (cached) return cached;

  if (book.ilibraryTextId) {
    const detail: ZiyouzBookDetail = {
      ...book,
      fileUrl: `${ILIBRARY_ORIGIN}/text/${book.ilibraryTextId}/index.html`,
      fileName: `${book.rawTitle}.html`,
      fileFormat: 'TEXT',
      ziyouzPageUrl: `${ILIBRARY_ORIGIN}/text/${book.ilibraryTextId}/index.html`,
    };
    detailCache.set(book.id, detail);
    return detail;
  }

  const ziyouzPageUrl = `${ZIYOUZ_ORIGIN}/kutubxona/category/${book.categorySlug}`;
  let fileUrl: string | undefined;
  let fileName: string | undefined;
  let fileFormat: string = book.sourceFormat;
  let fileSizeBytes: number | undefined;
  let lastModified: string | undefined;

  try {
    const res = await fetch(`${ZIYOUZ_ORIGIN}${book.downloadPath}`, {
      method: 'GET',
      redirect: 'manual',
      headers: { 'User-Agent': 'KelajakBooks/1.0' },
    });

    const locationHeader = res.headers.get('location');
    if (locationHeader) {
      const resolvedUrl = locationHeader.startsWith('http')
        ? locationHeader
        : `${ZIYOUZ_ORIGIN}${locationHeader.startsWith('/') ? '' : '/'}${locationHeader}`;
      const parsed = new URL(resolvedUrl);
      parsed.pathname = parsed.pathname
        .split('/')
        .map((seg) => encodeURIComponent(decodeURIComponent(seg)))
        .join('/');
      fileUrl = parsed.toString();
      fileName = decodeURIComponent(parsed.pathname.split('/').pop() ?? '') || undefined;
      if (fileName) {
        fileFormat = detectFormatFromPath(fileName);
      }

      const headRes = await fetch(fileUrl, { method: 'HEAD' });
      if (headRes.ok) {
        const len = headRes.headers.get('content-length');
        if (len && Number.isFinite(Number(len))) {
          fileSizeBytes = Number(len);
        }
        lastModified = headRes.headers.get('last-modified') ?? undefined;
        const cType = headRes.headers.get('content-type') ?? '';
        if (cType.includes('epub')) fileFormat = 'EPUB';
        else if (cType.includes('pdf')) fileFormat = 'PDF';
      }
    } else if (res.ok) {
      const cType = res.headers.get('content-type') ?? '';
      if (cType.includes('epub')) fileFormat = 'EPUB';
      else if (cType.includes('pdf')) fileFormat = 'PDF';
      fileUrl = `${ZIYOUZ_ORIGIN}${book.downloadPath}`;
      const len = res.headers.get('content-length');
      if (len && Number.isFinite(Number(len))) {
        fileSizeBytes = Number(len);
      }
    }
  } catch {
    // Keep graceful fallback metadata
  }

  const detail: ZiyouzBookDetail = {
    ...book,
    fileUrl,
    fileName,
    fileFormat,
    fileSizeBytes,
    lastModified,
    ziyouzPageUrl,
  };

  detailCache.set(book.id, detail);
  return detail;
}

function isBoilerplateLine(line: string): boolean {
  const lower = line.toLowerCase();
  return (
    /^www\.ziyouz\.com(\s+kutubxonasi(\s+taqdim\s+etadi)?)?$/i.test(line) ||
    lower.includes('библиотека www.ziyouz.com') ||
    lower.includes('www.ziyouz.uz/ru') ||
    lower === 'ziyouz.com' ||
    lower === 'www.ziyouz.uz'
  );
}

function buildParagraphsFromTextItems(
  items: Array<{ str?: string; transform?: number[]; hasEOL?: boolean }>,
  language: BookLanguage,
): string[] {
  const lines: string[] = [];
  let currentLine = '';
  let lastY: number | null = null;

  for (const item of items) {
    const str = typeof item.str === 'string' ? item.str : '';
    const y =
      Array.isArray(item.transform) && typeof item.transform[5] === 'number'
        ? item.transform[5]
        : null;

    if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
      const cleaned = currentLine.replace(/\s+/g, ' ').trim();
      if (cleaned) lines.push(cleaned);
      if (Math.abs(y - lastY) > 16) {
        lines.push('');
      }
      currentLine = str;
    } else {
      currentLine +=
        (currentLine && str && !currentLine.endsWith(' ') && !str.startsWith(' ')
          ? ' '
          : '') + str;
    }

    if (item.hasEOL) {
      const cleaned = currentLine.replace(/\s+/g, ' ').trim();
      if (cleaned) lines.push(cleaned);
      currentLine = '';
      lastY = null;
    } else if (y !== null) {
      lastY = y;
    }
  }

  const tail = currentLine.replace(/\s+/g, ' ').trim();
  if (tail) lines.push(tail);

  const paragraphs: string[] = [];
  let buffer: string[] = [];

  const flushBuffer = () => {
    if (buffer.length === 0) return;
    let joined = '';
    for (const part of buffer) {
      if (!joined) {
        joined = part;
      } else if (/[-\u2010\u00AD]$/.test(joined) && !/\s[-\u2010]$/.test(joined)) {
        joined = joined.slice(0, -1) + part;
      } else {
        joined += ' ' + part;
      }
    }
    let normalized = joined
      .replace(/\s+/g, ' ')
      .replace(/\s+([.,!?;:])/g, '$1')
      .trim();
    if (language === 'uz') {
      normalized = cyrillToUzbekLatin(normalized);
    }
    if (normalized) {
      paragraphs.push(normalized);
    }
    buffer = [];
  };

  for (const line of lines) {
    if (isBoilerplateLine(line)) continue;
    if (/^\d{1,4}$/.test(line)) continue;
    if (line === '') {
      flushBuffer();
    } else {
      buffer.push(line);
    }
  }

  flushBuffer();
  return paragraphs.filter(Boolean);
}

function stripTagsToText(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' '),
  ).trim();
}

function extractParagraphsFromXhtml(
  html: string,
  language: BookLanguage,
): {
  chapterTitle?: string;
  paragraphs: string[];
} {
  const bodyMatch = /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(html);
  let content = bodyMatch ? bodyMatch[1] : html;

  content = content
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|xml|svg)[^>]*>[\s\S]*?<\/\1>/gi, '');

  let chapterTitle: string | undefined;
  const headingMatch = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i.exec(content);
  if (headingMatch) {
    const candidate = stripTagsToText(headingMatch[1]);
    if (candidate && candidate.length <= 140 && !isBoilerplateLine(candidate)) {
      chapterTitle = language === 'uz' ? cyrillToUzbekLatin(candidate) : candidate;
    }
  }

  const withBreaks = content
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|tr|blockquote|section|article)>/gi, '\n')
    .replace(/<[^>]+>/g, '');

  const decoded = decodeHtmlEntities(withBreaks).replace(/\u00a0/g, ' ');
  const rawLines = decoded.split(/\r?\n+/);

  const paragraphs: string[] = [];
  for (const rawLine of rawLines) {
    let cleaned = rawLine.replace(/\s+/g, ' ').trim();
    if (!cleaned || isBoilerplateLine(cleaned)) continue;
    if (language === 'uz') {
      cleaned = cyrillToUzbekLatin(cleaned);
    }
    paragraphs.push(cleaned);
  }

  return { chapterTitle, paragraphs };
}

function resolveZipPath(baseDir: string, relativeHref: string): string {
  const cleanHref = decodeURIComponent(relativeHref.split('#')[0]);
  if (!baseDir) return cleanHref.replace(/^\/+/, '');
  return path.posix.normalize(`${baseDir}/${cleanHref}`).replace(/^\/+/, '');
}

function paginateSections(
  sections: Array<{ chapterTitle?: string; paragraphs: string[] }>,
): { pages: BookJsonPage[]; totalWords: number } {
  const pages: BookJsonPage[] = [];
  let totalWords = 0;
  const MAX_WORDS_PER_PAGE = 250;
  const MAX_PARAGRAPHS_PER_PAGE = 14;

  for (const sec of sections) {
    let chunk: string[] = [];
    let chunkWords = 0;
    let isFirstChunkOfSection = true;

    for (const para of sec.paragraphs) {
      const w = para.split(/\s+/).filter(Boolean).length;
      totalWords += w;

      if (
        chunk.length > 0 &&
        (chunkWords + w > MAX_WORDS_PER_PAGE ||
          (chunk.length >= MAX_PARAGRAPHS_PER_PAGE && chunkWords >= 110))
      ) {
        pages.push({
          pageNumber: pages.length + 1,
          chapterTitle: isFirstChunkOfSection ? sec.chapterTitle : undefined,
          paragraphs: chunk,
        });
        isFirstChunkOfSection = false;
        chunk = [];
        chunkWords = 0;
      }

      chunk.push(para);
      chunkWords += w;
    }

    if (chunk.length > 0) {
      pages.push({
        pageNumber: pages.length + 1,
        chapterTitle: isFirstChunkOfSection ? sec.chapterTitle : undefined,
        paragraphs: chunk,
      });
    }
  }

  return { pages, totalWords };
}

function extractIlibraryPart(
  html: string,
  includeTitleHeader: boolean,
): { chapterTitle?: string; paragraphs: string[] } {
  const startIdx = html.indexOf('<div id="text"');
  if (startIdx === -1) return { paragraphs: [] };

  let endIdx = html.indexOf('<div id="bnav"', startIdx);
  if (endIdx === -1) endIdx = html.indexOf('<div id="bn2"', startIdx);
  if (endIdx === -1) endIdx = html.length;

  let block = html.slice(startIdx, endIdx);

  // Strip scripts, styles, footnote markers, top breadcrumb bar
  block = block
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<fn\b[^>]*>[\s\S]*?<\/fn>/gi, '')
    .replace(/<div id="thdr"[^>]*>[\s\S]*?<\/div>/gi, '');

  if (!includeTitleHeader) {
    block = block
      .replace(/<div class="author"[^>]*>[\s\S]*?<\/div>/gi, '')
      .replace(/<div class="title"[^>]*>[\s\S]*?<\/div>/gi, '');
  }

  // Extract chapter heading from <h2> or <h3>
  const headingMatches = [...block.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi)];
  let chapterTitle: string | undefined;
  if (headingMatches.length > 0) {
    const parts = headingMatches
      .map((m) => stripTagsToText(m[1]))
      .filter(Boolean);
    if (parts.length > 0) {
      chapterTitle = parts.join(' — ');
    }
  }

  const withBreaks = block
    .replace(/<\/v>/gi, '\n')
    .replace(/<\/(z|p|h[1-6]|div)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '');

  const decoded = decodeHtmlEntities(withBreaks).replace(/\u00a0/g, ' ');
  const paragraphs = decoded
    .split(/\r?\n+/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0 && line !== chapterTitle);

  return { chapterTitle, paragraphs };
}

async function convertIlibraryToJson(detail: ZiyouzBookDetail): Promise<ZiyouzBookJson> {
  const textId = detail.ilibraryTextId!;
  const indexHtml = await fetchIlibraryHtml(`${ILIBRARY_ORIGIN}/text/${textId}/index.html`);

  const descMatch = /<META NAME="Description" CONTENT=['"]([^'"]+)['"]/i.exec(indexHtml);
  const description = descMatch ? decodeHtmlEntities(descMatch[1]).trim() : undefined;

  const partNums = [
    ...new Set(
      [
        ...indexHtml.matchAll(new RegExp(`/text/${textId}/p\\.(\\d+)/index\\.html`, 'g')),
      ].map((m) => Number(m[1])),
    ),
  ].sort((a, b) => a - b);

  const partsToFetch = (partNums.length > 0 ? partNums : [1]).slice(0, 45);
  const sections: Array<{ chapterTitle?: string; paragraphs: string[] }> = [];

  const BATCH_SIZE = 10;
  for (let i = 0; i < partsToFetch.length; i += BATCH_SIZE) {
    const batch = partsToFetch.slice(i, i + BATCH_SIZE);
    const htmlList = await Promise.all(
      batch.map((pNum) =>
        fetchIlibraryHtml(`${ILIBRARY_ORIGIN}/text/${textId}/p.${pNum}/index.html`).catch(
          () => '',
        ),
      ),
    );
    htmlList.forEach((partHtml, idx) => {
      if (!partHtml) return;
      const parsed = extractIlibraryPart(partHtml, i === 0 && idx === 0);
      if (parsed.paragraphs.length > 0) {
        sections.push(parsed);
      }
    });
  }

  const { pages, totalWords } = paginateSections(sections);
  return {
    id: detail.id,
    slug: detail.slug,
    title: detail.title,
    author: detail.author,
    categorySlug: detail.categorySlug,
    categoryLabel: detail.categoryLabel,
    categoryLabelRu: detail.categoryLabelRu,
    coverImage: detail.coverImage,
    language: 'ru',
    sourceFormat: 'TEXT',
    fileFormat: 'TEXT',
    description,
    ziyouzPageUrl: detail.ziyouzPageUrl,
    totalPages: pages.length,
    wordCount: totalWords,
    estimatedReadMinutes: Math.max(1, Math.round(totalWords / 200)),
    hasTextLayer: pages.length > 0,
    pages,
  };
}

async function convertEpubToJson(
  detail: ZiyouzBookDetail,
  buffer: ArrayBuffer,
): Promise<ZiyouzBookJson> {
  const zip = await JSZip.loadAsync(buffer);

  let opfPath = '';
  const containerXml = await zip.file('META-INF/container.xml')?.async('string');
  if (containerXml) {
    const rootMatch = /full-path="([^"]+)"/i.exec(containerXml);
    if (rootMatch) opfPath = rootMatch[1];
  }

  if (!opfPath) {
    const foundOpf = Object.keys(zip.files).find((name) => name.toLowerCase().endsWith('.opf'));
    if (foundOpf) opfPath = foundOpf;
  }

  let description: string | undefined;
  let spinePaths: string[] = [];

  if (opfPath && zip.file(opfPath)) {
    const opfXml = await zip.file(opfPath)!.async('string');
    const opfDir = path.posix.dirname(opfPath);
    const normalizedBase = opfDir === '.' ? '' : opfDir;

    const descMatch = /<dc:description[^>]*>([\s\S]*?)<\/dc:description>/i.exec(opfXml);
    if (descMatch) {
      const rawDesc = decodeHtmlEntities(descMatch[1]);
      const cleanDesc = stripTagsToText(rawDesc);
      if (cleanDesc && cleanDesc.length > 20) {
        description = detail.language === 'uz' ? cyrillToUzbekLatin(cleanDesc) : cleanDesc;
      }
    }

    const manifest = new Map<string, { href: string; mediaType: string }>();
    const itemRe = /<item\b([^>]+)\/?>/gi;
    let itemMatch: RegExpExecArray | null;
    while ((itemMatch = itemRe.exec(opfXml)) !== null) {
      const attrs = itemMatch[1];
      const idM = /\bid="([^"]+)"/i.exec(attrs);
      const hrefM = /\bhref="([^"]+)"/i.exec(attrs);
      const typeM = /\bmedia-type="([^"]+)"/i.exec(attrs);
      if (idM && hrefM) {
        manifest.set(idM[1], {
          href: hrefM[1],
          mediaType: typeM ? typeM[1].toLowerCase() : '',
        });
      }
    }

    const itemrefRe = /<itemref\b[^>]*\bidref="([^"]+)"[^>]*\/?>/gi;
    let refMatch: RegExpExecArray | null;
    while ((refMatch = itemrefRe.exec(opfXml)) !== null) {
      const entry = manifest.get(refMatch[1]);
      if (!entry) continue;
      if (
        entry.mediaType.includes('html') ||
        /\.(xhtml|html|htm)$/i.test(entry.href)
      ) {
        spinePaths.push(resolveZipPath(normalizedBase, entry.href));
      }
    }
  }

  if (spinePaths.length === 0) {
    spinePaths = Object.keys(zip.files)
      .filter((name) => /\.(xhtml|html|htm)$/i.test(name))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }

  const sections: Array<{ chapterTitle?: string; paragraphs: string[] }> = [];
  for (const filePath of spinePaths) {
    const zipEntry = zip.file(filePath) ?? zip.file(decodeURIComponent(filePath));
    if (!zipEntry) continue;

    if (spinePaths.length > 1 && /titlepage|cover/i.test(path.posix.basename(filePath))) {
      const preview = await zipEntry.async('string');
      const { paragraphs } = extractParagraphsFromXhtml(preview, detail.language);
      if (paragraphs.length <= 2) continue;
    }

    const xhtml = await zipEntry.async('string');
    const extracted = extractParagraphsFromXhtml(xhtml, detail.language);
    if (extracted.paragraphs.length > 0) {
      sections.push(extracted);
    }
  }

  const { pages, totalWords } = paginateSections(sections);
  const hasTextLayer = pages.length > 0 && totalWords > 15;

  return {
    id: detail.id,
    slug: detail.slug,
    title: detail.title,
    author: detail.author,
    categorySlug: detail.categorySlug,
    categoryLabel: detail.categoryLabel,
    categoryLabelRu: detail.categoryLabelRu,
    coverImage: detail.coverImage,
    language: detail.language,
    sourceFormat: 'EPUB',
    fileFormat: 'EPUB',
    fileSizeBytes: detail.fileSizeBytes ?? buffer.byteLength,
    description,
    ziyouzPageUrl: detail.ziyouzPageUrl,
    totalPages: pages.length,
    wordCount: totalWords,
    estimatedReadMinutes: Math.max(1, Math.round(totalWords / 200)),
    hasTextLayer,
    pages,
  };
}

async function convertBookToJson(detail: ZiyouzBookDetail): Promise<ZiyouzBookJson> {
  const cached = jsonBookCache.get(detail.id);
  if (cached) return cached;

  if (detail.ilibraryTextId) {
    const result = await convertIlibraryToJson(detail);
    setJsonCache(detail.id, result);
    return result;
  }

  const targetUrl = detail.fileUrl ?? `${ZIYOUZ_ORIGIN}${detail.downloadPath}`;
  const isEpub = detail.fileFormat === 'EPUB' || detail.sourceFormat === 'EPUB';

  const res = await fetch(targetUrl, {
    headers: { 'User-Agent': 'KelajakBooks/1.0' },
  });

  if (!res.ok) {
    throw new Error(`Kitob manbasini yuklab bo‘lmadi (${res.status})`);
  }

  const arrayBuffer = await res.arrayBuffer();

  if (isEpub) {
    const result = await convertEpubToJson(detail, arrayBuffer);
    setJsonCache(detail.id, result);
    return result;
  }

  const buffer = new Uint8Array(arrayBuffer);
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({
    data: buffer,
    useSystemFonts: true,
    verbosity: 0,
  }).promise;

  const pages: BookJsonPage[] = [];
  let totalWords = 0;
  let totalChars = 0;

  for (let p = 1; p <= doc.numPages; p += 1) {
    const page = await doc.getPage(p);
    const textContent = await page.getTextContent();
    const paragraphs = buildParagraphsFromTextItems(
      textContent.items as Array<{ str?: string; transform?: number[]; hasEOL?: boolean }>,
      detail.language,
    );

    const pageText = paragraphs.join(' ');
    totalChars += pageText.length;
    if (pageText) {
      totalWords += pageText.split(/\s+/).filter(Boolean).length;
    }

    if (paragraphs.length > 0) {
      pages.push({
        pageNumber: pages.length + 1,
        paragraphs,
      });
    }
  }

  const hasTextLayer = totalChars > Math.max(120, doc.numPages * 20);
  const result: ZiyouzBookJson = {
    id: detail.id,
    slug: detail.slug,
    title: detail.title,
    author: detail.author,
    categorySlug: detail.categorySlug,
    categoryLabel: detail.categoryLabel,
    categoryLabelRu: detail.categoryLabelRu,
    coverImage: detail.coverImage,
    language: detail.language,
    sourceFormat: 'PDF',
    fileFormat: detail.fileFormat,
    fileSizeBytes: detail.fileSizeBytes ?? buffer.byteLength,
    ziyouzPageUrl: detail.ziyouzPageUrl,
    totalPages: hasTextLayer ? pages.length : doc.numPages,
    wordCount: totalWords,
    estimatedReadMinutes: Math.max(1, Math.round(totalWords / 200)),
    hasTextLayer,
    pages: hasTextLayer ? pages : [],
  };

  setJsonCache(detail.id, result);
  return result;
}

export async function createApp(serveFrontend = false) {
  const app = express();

  app.get('/api/ziyouz/books', async (req, res) => {
    try {
      const catalog = await loadZiyouzCatalog();

      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const category = typeof req.query.category === 'string' ? req.query.category : 'all';
      const lang = typeof req.query.lang === 'string' ? req.query.lang : 'all';
      const writerId = typeof req.query.writer === 'string' ? req.query.writer : 'all';
      const sort = typeof req.query.sort === 'string' ? req.query.sort : 'default';
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(48, Math.max(4, Number(req.query.limit) || 16));

      let filtered = catalog.books;

      if (lang === 'uz' || lang === 'ru') {
        filtered = filtered.filter((b) => b.language === lang);
      }

      if (category && category !== 'all') {
        filtered = filtered.filter((b) => b.categorySlug === category);
      }

      if (writerId && writerId !== 'all') {
        const writerDef = GREAT_WRITER_DEFINITIONS.find((w) => w.id === writerId);
        if (writerDef) {
          filtered = filtered.filter((b) => bookMatchesWriter(b, writerDef));
        }
      }

      if (q.trim()) {
        const normalizedQ = normalizeSearchText(cyrillToUzbekLatin(q));
        const rawNormalizedQ = normalizeSearchText(q);
        const termsUz = normalizedQ.split(' ').filter(Boolean);
        const termsRaw = rawNormalizedQ.split(' ').filter(Boolean);
        filtered = filtered.filter((book) => {
          const haystack = normalizeSearchText(
            `${book.rawTitle} ${book.categoryLabel} ${book.categoryLabelRu}`,
          );
          return (
            termsRaw.every((term) => haystack.includes(term)) ||
            termsUz.every((term) => haystack.includes(term))
          );
        });
      }

      const sorted = [...filtered];
      if (sort === 'title') {
        sorted.sort((a, b) => a.title.localeCompare(b.title, lang === 'ru' ? 'ru' : 'uz'));
      } else if (sort === 'author') {
        sorted.sort((a, b) =>
          (a.author || a.title).localeCompare(
            b.author || b.title,
            lang === 'ru' ? 'ru' : 'uz',
          ),
        );
      } else if (sort === 'newest') {
        sorted.sort((a, b) => b.id - a.id);
      }

      const totalCount = sorted.length;
      const totalPages = Math.max(1, Math.ceil(totalCount / limit));
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;
      const books = sorted.slice(start, start + limit);

      const categoriesForLang =
        lang === 'uz' || lang === 'ru'
          ? catalog.categories.filter((c) => c.language === lang)
          : catalog.categories;

      const writersForLang =
        lang === 'uz'
          ? catalog.writers
              .filter((w) => w.uzCount > 0)
              .map((w) => ({ ...w, count: w.uzCount }))
          : lang === 'ru'
            ? catalog.writers
                .filter((w) => w.ruCount > 0)
                .map((w) => ({ ...w, count: w.ruCount }))
            : catalog.writers;

      res.json({
        books,
        totalCount,
        page: safePage,
        limit,
        totalPages,
        categories: categoriesForLang,
        writers: writersForLang,
        stats: catalog.stats,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Kutubxona API xatosi';
      res.status(502).json({ error: message });
    }
  });

  app.get('/api/ziyouz/books/:id', async (req, res) => {
    try {
      const bookId = Number(req.params.id);
      if (!Number.isFinite(bookId) || bookId <= 0) {
        res.status(400).json({ error: 'Noto‘g‘ri kitob ID' });
        return;
      }

      const catalog = await loadZiyouzCatalog();
      const book = catalog.byId.get(bookId);
      if (!book) {
        res.status(404).json({ error: 'Kitob katalogda topilmadi' });
        return;
      }

      const detail = await resolveZiyouzBookDetail(book);
      res.json(detail);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Kitob ma’lumotlarini olishda xatolik';
      res.status(502).json({ error: message });
    }
  });

  app.get('/api/ziyouz/books/:id/json', async (req, res) => {
    try {
      const bookId = Number(req.params.id);
      if (!Number.isFinite(bookId) || bookId <= 0) {
        res.status(400).json({ error: 'Noto‘g‘ri kitob ID' });
        return;
      }

      const catalog = await loadZiyouzCatalog();
      const book = catalog.byId.get(bookId);
      if (!book) {
        res.status(404).json({ error: 'Kitob katalogda topilmadi' });
        return;
      }

      const detail = await resolveZiyouzBookDetail(book);
      const jsonBook = await convertBookToJson(detail);

      if (req.query.download === '1') {
        const safeName = `${book.slug || `book-${book.id}`}.json`;
        res.setHeader(
          'Content-Disposition',
          `attachment; filename*=UTF-8''${encodeURIComponent(safeName)}`,
        );
      }

      res.json(jsonBook);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Kitobni matn shakliga o‘tkazishda xatolik';
      res.status(502).json({ error: message });
    }
  });

  const handleFileProxy = async (
    req: express.Request,
    res: express.Response,
    disposition: 'inline' | 'attachment',
  ) => {
    try {
      const bookId = Number(req.params.id);
      if (!Number.isFinite(bookId) || bookId <= 0) {
        res.status(400).send('Noto‘g‘ri kitob ID');
        return;
      }

      const catalog = await loadZiyouzCatalog();
      const book = catalog.byId.get(bookId);
      if (!book) {
        res.status(404).send('Kitob topilmadi');
        return;
      }

      const detail = await resolveZiyouzBookDetail(book);
      const targetUrl = detail.fileUrl ?? `${ZIYOUZ_ORIGIN}${book.downloadPath}`;

      const upstreamHeaders: Record<string, string> = {
        'User-Agent': 'KelajakBooks/1.0',
      };
      if (typeof req.headers.range === 'string') {
        upstreamHeaders.Range = req.headers.range;
      }

      const upstream = await fetch(targetUrl, { headers: upstreamHeaders });
      if (!upstream.ok && upstream.status !== 206) {
        res.status(upstream.status).send('Faylni yuklab bo‘lmadi');
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'application/pdf';
      const contentLength = upstream.headers.get('content-length');
      const contentRange = upstream.headers.get('content-range');
      const acceptRanges = upstream.headers.get('accept-ranges');

      const safeFileName = (detail.fileName || `${book.slug}.pdf`).replace(/["\r\n]/g, '');

      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      res.setHeader(
        'Content-Disposition',
        `${disposition}; filename*=UTF-8''${encodeURIComponent(safeFileName)}`,
      );
      if (contentLength) res.setHeader('Content-Length', contentLength);
      if (contentRange) res.setHeader('Content-Range', contentRange);
      if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);
      res.setHeader('Cache-Control', 'public, max-age=3600');

      if (!upstream.body) {
        res.end();
        return;
      }

      const reader = upstream.body.getReader();
      req.on('close', () => {
        reader.cancel().catch(() => {});
      });

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          res.write(Buffer.from(value));
        }
      }
      res.end();
    } catch {
      if (!res.headersSent) {
        res.status(502).send('Fayl serveri bilan bog‘lanishda xatolik');
      }
    }
  };

  app.get('/api/ziyouz/read/:id', (req, res) => {
    void handleFileProxy(req, res, 'inline');
  });

  app.get('/api/ziyouz/download/:id', (req, res) => {
    void handleFileProxy(req, res, 'attachment');
  });

  if (serveFrontend) {
    if (process.env.NODE_ENV !== 'production') {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(__dirname, 'dist');
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}

async function startServer() {
  const app = await createApp(true);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kelajak Books server listening on http://localhost:${PORT}`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  void startServer();
}
