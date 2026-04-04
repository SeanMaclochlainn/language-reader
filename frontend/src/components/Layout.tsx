import type { JSX } from "react";
import { Link } from "react-router-dom";
import { LogoutButton } from "./auth/LogoutButton";
import "./Layout.css";

export function Layout({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  return (
    <div className="layout">
      <header className="layout-header">
        <div className="header-content">
          <Link to="/documents">
            <h1>Language Reader</h1>
          </Link>
          <nav className="header-nav">
            <Link to="/documents" className="nav-link">
              Documents
            </Link>
            <Link to="/upload" className="nav-link">
              Upload
            </Link>
            <a href="mailto:support@languagebreakdown.com" className="nav-link">
              Email support
            </a>
            <LogoutButton />
          </nav>
        </div>
      </header>
      <main className="layout-main">
        {children}
      </main>
    </div>
  );
}
