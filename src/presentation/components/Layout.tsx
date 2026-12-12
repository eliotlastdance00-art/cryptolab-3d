import { Link, Outlet } from 'react-router-dom';

export function Layout() {
  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden>
            ◆
          </span>
          CryptoLab <strong>3D</strong>
        </Link>
        <a className="topbar-link" href="https://github.com/eliotlastdance00-art/cryptolab-3d">
          GitHub
        </a>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="footer">Blokçeýniň matematikasy, göz bilen.</footer>
    </div>
  );
}
