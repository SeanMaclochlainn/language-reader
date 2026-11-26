import type { JSX } from "react";
import { Form, useActionData, useNavigation } from "react-router-dom";
import type { studyLoginAction } from "./studyLoginAction";
import "./AuthPage.css";
import "./StudyLoginPage.css";

export function StudyLoginPage(): JSX.Element {
  const result = useActionData<typeof studyLoginAction>();
  const isSigningIn = useNavigation().state !== "idle";

  return (
    <div className="auth-page">
      <h2>Study sign-in</h2>
      <p>
        Use the study email and password you were provided, not your personal
        email.
      </p>
      {result?.error && <div className="auth-error">{result.error}</div>}
      <Form method="post" className="study-login-form">
        <label htmlFor="study-email">Study email</label>
        <input
          id="study-email"
          name="email"
          type="email"
          autoComplete="username"
          required
        />
        <label htmlFor="study-password">Password</label>
        <input
          id="study-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <button type="submit" disabled={isSigningIn}>
          {isSigningIn ? "Signing in…" : "Sign in"}
        </button>
      </Form>
    </div>
  );
}
