import { createBrowserRouter, RouterProvider } from 'react-router';
import { Layout } from './components/Layout.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { BookPage } from './pages/BookPage.tsx';
import { BooksPage } from './pages/BooksPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { LetterPage } from './pages/LetterPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { SearchPage } from './pages/SearchPage.tsx';

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/sok', element: <SearchPage /> },
      { path: '/bokstav/:letter', element: <LetterPage /> },
      { path: '/boker', element: <BooksPage /> },
      { path: '/bok/:id', element: <BookPage /> },
      { path: '/om', element: <AboutPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
