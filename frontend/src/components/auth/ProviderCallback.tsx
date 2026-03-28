import type { JSX } from "react";
import { Link, useLoaderData } from "react-router-dom";
import "./AuthPage.css";
import "./ProviderCallback.css";

export function ProviderCallbackPending(): JSX.Element {
  return (
    <div className="auth-page">
      <h2>Completing sign-in</h2>
      <p className="provider-callback__message">Checking your account…</p>
    </div>
  );
}

export function ProviderCallback(): JSX.Element {
  const { message } = useLoaderData() as { message: string };

  return (
    <div className="auth-page">
      <h2>Sign-in</h2>
      <div className="auth-error">{message}</div>
      <div className="auth-link">
        <Link to="/login">Back to sign in</Link>
      </div>
    </div>
  );
}
