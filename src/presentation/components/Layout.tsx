import { Link, Outlet } from 'react-router-dom';
import { useScrollToTop } from '../app/useScrollToTop';
import { LanguageSwitcher, useI18n } from '../i18n';

export function Layout() {
  const { t } = useI18n();
  useScrollToTop();
  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden>
            ◆
          </span>
          CryptoLab <strong>3D</strong>
        </Link>
        <div className="topbar-actions">
          <LanguageSwitcher />
          <a className="topbar-link" href="https://github.com/eliotlastdance00-art/cryptolab-3d">
            GitHub
          </a>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="footer">{t('app.tagline')}</footer>
    </div>
  );
}
