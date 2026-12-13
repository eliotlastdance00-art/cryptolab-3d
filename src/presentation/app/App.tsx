import { HashRouter, Route, Routes } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { HomePage } from '../pages/HomePage';
import { LabPage } from '../pages/LabPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { StoryPage } from '../story/StoryPage';

/** HashRouter keeps deep links working on static hosting (GitHub Pages, Capacitor). */
export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="lab/:id" element={<LabPage />} />
          <Route path="story/genesis" element={<StoryPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
