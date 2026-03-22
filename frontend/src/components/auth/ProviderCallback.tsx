import { Link, useLoaderData } from "react-router-dom";
import "./LoginForm.css";
import "./ProviderCallback.css";

export function ProviderCallbackPending() {
  return (
    <div className="login-form">
      <h2>Completing sign-in</h2>
      <p className="provider-callback__message">Checking your account…</p>
    </div>
  );
}

export function ProviderCallback() {
  const { message } = useLoaderData() as { message: string };

  return (
    <div className="login-form">
      <h2>Sign-in</h2>
      <div className="form-error">{message}</div>
      <div className="auth-link">
        <Link to="/login">Back to sign in</Link>
      </div>
    </div>
  );
}
