import type { JSX } from "react";
import { GoogleSignInButton } from "./GoogleSignInButton";
import "./AuthPage.css";
import { startProviderRedirect } from "./startProviderRedirect";

export function LoginPage(): JSX.Element {
  return (
    <div className="auth-page">
      <h2>Welcome</h2>
      <GoogleSignInButton onClick={() => startProviderRedirect("google")} />
    </div>
  );
}
