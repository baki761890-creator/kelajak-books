import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export type UiLanguage = 'uz' | 'ru';

const UI_LANG_STORAGE_KEY = 'kelajak_ui_language_v1';

const DICTIONARY = {
  uz: {
    brandSubtitle: 'Kelajak Markazi · Raqamli Kutubxona',
    navHome: 'Bosh sahifa',
    navCatalog: 'Katalog',
    navWriters: 'Yozuvchilar',
    navSaved: 'Saqlanganlar',
    navSearch: 'Qidirish',
    navSearchBooks: 'Kitob qidirish',
    navMenuOpen: 'Menyuni ochish',
    navMenuClose: 'Menyuni yopish',
    langSwitchLabel: 'Русский',
    langSwitchAria: 'Tilni rus tiliga o‘zgartirish',
    contrastGroupLabel: 'Kontrast:',
    contrastGroupAria: 'Rang kontrastini sozlash',
    contrastPaper: 'Yorug‘',
    contrastSepia: 'Sepiya',
    contrastNight: 'Tungi',

    heroEyebrow: 'Kelajak Markazi · Raqamli Kutubxona',
    heroTitle: 'O‘zbek va rus adabiyoti xazinasi bir maskanda',
    heroSubtitle:
      'Ziyouz elektron kutubxonasidagi o‘zbek va rus adabiyotining sara asarlarini qidiring, buyuk adiblar ijodi bilan tanishing va haqiqiy kitob sahifasidek qulay mutolaa qiling.',
    heroCtaCatalog: 'Katalogni ko‘rish',
    heroCtaSaved: 'Saqlangan kitoblar',
    heroCaption:
      'Kelajak Markazi o‘quv zali — Ziyouz.com o‘zbek va rus adabiyoti jamg‘armasi',

    statTotalLabel: 'Umumiy kitob fondi',
    statEpubLabel: 'To‘liq matnli kitoblar',
    statRuLabel: 'Rus tilidagi nashrlar',
    statFreeLabel: 'Ochiq onlayn mutolaa',
    statFreeValue: 'Bepul',
    statEpubUnit: 'ta asar',
    statRuUnit: 'ta kitob',

    catalogTitle: 'Kitoblar katalogi',
    catalogSubtitle:
      'Barcha o‘zbekcha matnlar lotin alifbosiga moslashtirilgan. Asar nomi, muallif yoki bo‘lim bo‘yicha tanlang.',
    foundCountPrefix: 'Jami',
    foundCountSuffix: 'ta kitob topildi',

    filterLanguageLabel: 'Kitob tili:',
    langAll: 'Barcha tillar',
    langUz: 'O‘zbek adabiyoti',
    langRu: 'Rus adabiyoti',

    writersSectionTitle: 'Buyuk yozuvchilar:',
    writersGroupAll: 'Barchasi',
    writersGroupUz: 'O‘zbek yozuvchilari',
    writersGroupRu: 'Rus yozuvchilari',
    writersReset: 'Barcha mualliflar',

    searchPlaceholder:
      'Kitob nomi yoki muallif (Navoiy, Qodiriy, Cho‘lpon, Pushkin, Tolstoy)...',
    searchAria: 'Kitoblarni qidirish',
    searchClear: 'Qidiruvni tozalash',
    searchButton: 'Qidirish',

    categoryLabel: 'Bo‘lim:',
    allCategories: 'Barcha bo‘limlar',
    sortLabel: 'Saralash:',
    sortDefault: 'O‘qishga tayyor (Tavsiya)',
    sortTitle: 'Sarlavha (A–Z)',
    sortAuthor: 'Muallif (A–Z)',
    sortNewest: 'Yangi qo‘shilganlar',

    loadingBooksAria: 'Kitoblar yuklanmoqda',
    errorTitle: 'Ma’lumotlarni yuklab bo‘lmadi',
    retryButton: 'Qaytadan urinish',
    emptyTitle: 'So‘rovingiz bo‘yicha kitob topilmadi',
    emptySubtitle:
      'Boshqa kalit so‘z kiriting yoki barcha bo‘lim va mualliflar bo‘yicha qidiruvni tiklang.',
    showAllBooks: 'Barcha kitoblarni ko‘rsatish',

    cardLangUz: 'O‘zbekcha',
    cardLangRu: 'Ruscha',

    paginationAria: 'Sahifalar bo‘yicha navigatsiya',
    pageWord: 'Sahifa',
    prevPage: 'Oldingi',
    nextPage: 'Keyingi',

    backToCatalog: 'Katalogga qaytish',
    backShort: 'Orqaga',
    openInZiyouz: 'Ziyouz.com’da ochish',
    authorLabel: 'Muallif',
    authorUnknown: 'Ko‘rsatilmagan',
    readNowButton: 'Mutolaa qilish',
    downloadJsonButton: 'Matnni yuklab olish',
    saveForLater: 'Keyinroq o‘qish',
    savedButton: 'Saqlangan',
    metaLanguage: 'Nashr tili',
    metaLangUzValue: 'O‘zbek tili (Lotin)',
    metaLangRuValue: 'Rus tili',
    metaFormat: 'Mutolaa formati',
    metaFormatValue: 'Kitob matni',
    metaCategory: 'Bo‘lim',
    metaSize: 'Manba hajmi',
    metaSizeDetecting: 'Aniqlanmoqda...',
    metaSizeUnknown: 'Ko‘rsatilmagan',
    metaFileName: 'Asl fayl nomi',
    aboutEditionTitle: 'Nashr haqida',
    aboutEditionBodyStart: 'asari Ziyouz elektron kutubxonasining',
    aboutEditionBodyEnd:
      'bo‘limidan olinib, qulay kitob sahifasi ko‘rinishiga moslashtirildi. «Mutolaa qilish» tugmasi orqali kitobni ochib o‘qishingiz mumkin.',
    bookNotFoundTitle: 'Kitob ma’lumotlari topilmadi',
    goHomeButton: 'Bosh sahifaga o‘tish',

    readerBackToBook: 'Kitob sahifasi',
    readerLoadingTitle: 'Kitob sahifalari tayyorlanmoqda',
    readerLoadingSubtitle:
      'Matn va boblar tuzilmasi ochilmoqda, iltimos bir necha soniya kuting...',
    readerErrorTitle: 'Mutolaa sahifasi yuklanmadi',
    readerFontSmaller: 'Shriftni kichraytirish',
    readerFontLarger: 'Shriftni kattalashtirish',
    readerThemeGroupAria: 'O‘qish mavzusi',
    readerThemePaper: 'Oq qog‘oz',
    readerThemeSepia: 'Sarg‘ish qog‘oz',
    readerThemeNight: 'Tungi o‘qish',
    readerSearchPlaceholder: 'Kitob matni ichidan qidirish...',
    readerSearchEmpty: 'so‘zi bo‘yicha matn topilmadi',
    readerSearchReset: 'Barcha sahifalarni ko‘rsatish',
    readerPagesCount: 'sahifa',
    readerWordsCount: 'so‘z',
    readerMinutesCount: 'daqiqa mutolaa',
    readerFoundPages: 'Topilgan sahifalar',
    readerGoToPage: 'Sahifaga o‘tish:',
    readerGoButton: 'O‘tish',
    readerTurnPrev: 'Oldingi sahifa',
    readerTurnNext: 'Keyingi sahifa',
    readerSpreadHint: 'Klaviatura ← → tugmalari orqali ham sahifa varaqlash mumkin',
    readerEndOfBook: 'Kitob yakuniga yetdingiz',
    readerBookPass: 'Tuzilmani ko‘rish',
    readerScannedNotice:
      'Ushbu eski nashr skanerlangan sahifa tasvirlaridan iborat. Quyidagi ko‘ruv oynasida mutolaa qilishingiz yoki to‘liq matnli kitoblarga o‘tishingiz mumkin.',
    readerOpenNewTab: 'Yangi oynada ochish',
    readerDownloadSource: 'Asl faylni yuklab olish',
    readerSwitchToEpub: 'Matnli kitoblarga o‘tish',

    savedShelfEyebrow: 'Shaxsiy javon',
    savedPageTitle: 'Saqlangan kitoblar',
    savedEmptyTitle: 'Saqlangan kitoblar hozircha yo‘q',
    savedEmptySubtitle:
      'Katalogdan o‘zingizga yoqqan kitoblarni tanlab, keyinroq qaytib o‘qish uchun saqlab qo‘yishingiz mumkin.',
    savedRemoveAria: 'kitobini saqlanganlardan o‘chirish',

    footerDesc:
      'Kelajak Markazi raqamli kutubxonasi · Ma’lumotlar Ziyouz.com elektron kutubxonasi orqali taqdim etiladi.',
    footerCatalog: 'Katalog',
    footerSaved: 'Saqlanganlar',
    footerRights: '© 2026 Kelajak Books',
  },
  ru: {
    brandSubtitle: 'Kelajak Markazi · Цифровая библиотека',
    navHome: 'Главная',
    navCatalog: 'Каталог',
    navWriters: 'Писатели',
    navSaved: 'Сохранённые',
    navSearch: 'Поиск',
    navSearchBooks: 'Поиск книг',
    navMenuOpen: 'Открыть меню',
    navMenuClose: 'Закрыть меню',
    langSwitchLabel: 'O‘zbekcha',
    langSwitchAria: 'Переключить язык интерфейса на узбекский',
    contrastGroupLabel: 'Контраст:',
    contrastGroupAria: 'Настройка цветового контраста',
    contrastPaper: 'Светлая',
    contrastSepia: 'Сепия',
    contrastNight: 'Тёмная',

    heroEyebrow: 'Kelajak Markazi · Цифровая библиотека',
    heroTitle: 'Сокровищница узбекской и русской литературы в одном месте',
    heroSubtitle:
      'Находите произведения узбекских и русских классиков из библиотеки Ziyouz, знакомьтесь с наследием великих писателей и читайте книги как в настоящем печатном издании.',
    heroCtaCatalog: 'Смотреть каталог',
    heroCtaSaved: 'Сохранённые книги',
    heroCaption:
      'Читальный зал Kelajak Markazi — фонд узбекской и русской литературы Ziyouz.com',

    statTotalLabel: 'Общий книжный фонд',
    statEpubLabel: 'Книги с полным текстом',
    statRuLabel: 'Издания на русском языке',
    statFreeLabel: 'Свободный доступ',
    statFreeValue: 'Бесплатно',
    statEpubUnit: 'книг',
    statRuUnit: 'книг',

    catalogTitle: 'Каталог книг',
    catalogSubtitle:
      'Выбирайте произведения по названию, разделу или имени великих узбекских и русских писателей.',
    foundCountPrefix: 'Всего найдено',
    foundCountSuffix: 'книг',

    filterLanguageLabel: 'Язык книги:',
    langAll: 'Все языки',
    langUz: 'Узбекская литература',
    langRu: 'Русская литература',

    writersSectionTitle: 'Великие писатели:',
    writersGroupAll: 'Все',
    writersGroupUz: 'Узбекские писатели',
    writersGroupRu: 'Русские писатели',
    writersReset: 'Все авторы',

    searchPlaceholder:
      'Название книги или автор (Навои, Кадыри, Чулпан, Пушкин, Толстой)...',
    searchAria: 'Поиск книг',
    searchClear: 'Очистить поиск',
    searchButton: 'Найти',

    categoryLabel: 'Раздел:',
    allCategories: 'Все разделы',
    sortLabel: 'Сортировка:',
    sortDefault: 'Готовые к чтению',
    sortTitle: 'Название (А–Я)',
    sortAuthor: 'Автор (А–Я)',
    sortNewest: 'Недавно добавленные',

    loadingBooksAria: 'Загрузка книг',
    errorTitle: 'Не удалось загрузить данные',
    retryButton: 'Повторить попытку',
    emptyTitle: 'По вашему запросу книги не найдены',
    emptySubtitle:
      'Введите другой запрос или сбросьте фильтры разделов и писателей.',
    showAllBooks: 'Показать все книги',

    cardLangUz: 'Узбекский',
    cardLangRu: 'Русский',

    paginationAria: 'Навигация по страницам',
    pageWord: 'Страница',
    prevPage: 'Назад',
    nextPage: 'Вперёд',

    backToCatalog: 'Вернуться в каталог',
    backShort: 'Назад',
    openInZiyouz: 'Открыть на Ziyouz.com',
    authorLabel: 'Автор',
    authorUnknown: 'Не указан',
    readNowButton: 'Читать книгу',
    downloadJsonButton: 'Скачать текст',
    saveForLater: 'Отложить чтение',
    savedButton: 'Сохранено',
    metaLanguage: 'Язык издания',
    metaLangUzValue: 'Узбекский (Латиница)',
    metaLangRuValue: 'Русский',
    metaFormat: 'Формат чтения',
    metaFormatValue: 'Книжный текст',
    metaCategory: 'Раздел',
    metaSize: 'Размер файла',
    metaSizeDetecting: 'Определяется...',
    metaSizeUnknown: 'Не указан',
    metaFileName: 'Исходный файл',
    aboutEditionTitle: 'Об издании',
    aboutEditionBodyStart: 'взято из электронной библиотеки Ziyouz (раздел',
    aboutEditionBodyEnd:
      ') и подготовлено для удобного чтения в формате книги. Нажмите «Читать книгу», чтобы открыть страницы.',
    bookNotFoundTitle: 'Информация о книге не найдена',
    goHomeButton: 'На главную',

    readerBackToBook: 'О книге',
    readerLoadingTitle: 'Подготовка страниц книги',
    readerLoadingSubtitle:
      'Загружаются главы и текстовые страницы, пожалуйста подождите...',
    readerErrorTitle: 'Не удалось открыть страницу чтения',
    readerFontSmaller: 'Уменьшить шрифт',
    readerFontLarger: 'Увеличить шрифт',
    readerThemeGroupAria: 'Тема чтения',
    readerThemePaper: 'Белая бумага',
    readerThemeSepia: 'Тёплая бумага',
    readerThemeNight: 'Ночной режим',
    readerSearchPlaceholder: 'Поиск по тексту книги...',
    readerSearchEmpty: 'по данному запросу ничего не найдено',
    readerSearchReset: 'Показать все страницы',
    readerPagesCount: 'стр.',
    readerWordsCount: 'слов',
    readerMinutesCount: 'мин. чтения',
    readerFoundPages: 'Найденные страницы',
    readerGoToPage: 'Перейти к стр.:',
    readerGoButton: 'Перейти',
    readerTurnPrev: 'Предыдущая страница',
    readerTurnNext: 'Следующая страница',
    readerSpreadHint: 'Листайте страницы кнопками ← и → на клавиатуре',
    readerEndOfBook: 'Конец книги',
    readerBookPass: 'Структура',
    readerScannedNotice:
      'Это архивное издание состоит из отсканированных страниц. Вы можете читать его в окне ниже или перейти к полнотекстовым книгам.',
    readerOpenNewTab: 'Открыть в новом окне',
    readerDownloadSource: 'Скачать оригинал',
    readerSwitchToEpub: 'Перейти к текстовым книгам',

    savedShelfEyebrow: 'Личная полка',
    savedPageTitle: 'Сохранённые книги',
    savedEmptyTitle: 'Сохранённых книг пока нет',
    savedEmptySubtitle:
      'Выберите понравившиеся книги в каталоге и сохраните их, чтобы вернуться к чтению позже.',
    savedRemoveAria: 'удалить книгу из сохранённых',

    footerDesc:
      'Цифровая библиотека Kelajak Markazi · Материалы предоставлены библиотекой Ziyouz.com.',
    footerCatalog: 'Каталог',
    footerSaved: 'Сохранённые',
    footerRights: '© 2026 Kelajak Books',
  },
} as const;

export type TranslationStrings = (typeof DICTIONARY)['uz'] | (typeof DICTIONARY)['ru'];

interface LanguageContextValue {
  lang: UiLanguage;
  setLang: (lang: UiLanguage) => void;
  toggleLang: () => void;
  t: TranslationStrings;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readInitialLang(): UiLanguage {
  try {
    const saved = localStorage.getItem(UI_LANG_STORAGE_KEY);
    if (saved === 'ru' || saved === 'uz') return saved;
  } catch {
    // Ignore storage issues
  }
  return 'uz';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<UiLanguage>(readInitialLang);

  const setLang = (next: UiLanguage) => {
    setLangState(next);
    try {
      localStorage.setItem(UI_LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage issues
    }
  };

  const toggleLang = () => {
    setLang(lang === 'uz' ? 'ru' : 'uz');
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        t: DICTIONARY[lang],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
