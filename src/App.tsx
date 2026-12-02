import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { useSavedBooks } from './hooks/useSavedBooks';
import { LanguageProvider } from './i18n/LanguageContext';
import { BookDetailPage } from './pages/BookDetailPage';
import { HomePage } from './pages/HomePage';
import { ReadBookPage } from './pages/ReadBookPage';
import { SavedBooksPage } from './pages/SavedBooksPage';
import { ThemeProvider } from './theme/ThemeContext';

export default function App() {
  const { savedBooks, isSaved, toggleSave, removeSaved } = useSavedBooks();

  return (
    <ThemeProvider>
      <LanguageProvider>
        <BrowserRouter>
          <Layout savedCount={savedBooks.length}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/catalog" element={<HomePage />} />
              <Route
                path="/book/:bookId"
                element={<BookDetailPage isSaved={isSaved} onToggleSave={toggleSave} />}
              />
              <Route
                path="/read/:bookId"
                element={<ReadBookPage isSaved={isSaved} onToggleSave={toggleSave} />}
              />
              <Route
                path="/saved"
                element={<SavedBooksPage savedBooks={savedBooks} onRemove={removeSaved} />}
              />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  );
}
