import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { SiteProvider } from './context/SiteContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { JamSummitPage } from './pages/JamSummitPage';
import { MerchPage } from './pages/MerchPage';
import { MediaPage } from './pages/MediaPage';
import { ExecutivesPage } from './pages/ExecutivesPage';
import { RegisterPage } from './pages/RegisterPage';
import { AdminPage } from './pages/AdminPage';

export default function App() {
  return (
    <SiteProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/admin" element={<AdminPage />} />
          <Route
            path="*"
            element={
              <Layout>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/jamsummit" element={<JamSummitPage />} />
                  <Route path="/merch" element={<MerchPage />} />
                  <Route path="/media" element={<MediaPage />} />
                  <Route path="/executives" element={<ExecutivesPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                </Routes>
              </Layout>
            }
          />
        </Routes>
      </BrowserRouter>
    </SiteProvider>
  );
}
