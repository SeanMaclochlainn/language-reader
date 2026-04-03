import type { JSX } from "react";
import { Link } from "react-router-dom";
import { GoogleSignInButton } from "./GoogleSignInButton";
import "./AuthPage.css";
import { startProviderRedirect } from "./startProviderRedirect";

export function LoginPage(): JSX.Element {
  return (
    <div className="auth-page">
      <h2>Sign in</h2>
      <GoogleSignInButton onClick={() => startProviderRedirect("google")} />
      <p className="auth-link">
        <Link to="/">Back to home</Link>
      </p>
    </div>
  );
}
