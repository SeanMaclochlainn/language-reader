import { Link } from "react-router-dom";
import { LogoutButton } from "./auth/LogoutButton";
import "./Layout.css";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="layout">
      <header className="layout-header">
        <div className="header-content">
          <h1>Language Reader</h1>
          <nav className="header-nav">
            <Link to="/" className="nav-link">
              Documents
            </Link>
            <Link to="/upload" className="nav-link">
              Upload
            </Link>
            <LogoutButton />
          </nav>
        </div>
      </header>
      <main className="layout-main">{children}</main>
    </div>
  );
}
