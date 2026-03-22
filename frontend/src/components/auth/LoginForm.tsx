import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { postAllauthBrowserV1AuthLogin } from "../../generated/allauth";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { startProviderRedirect } from "./startProviderRedirect";
import "./LoginForm.css";

export function LoginForm() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await postAllauthBrowserV1AuthLogin({
        body: { email: formData.email, password: formData.password },
        throwOnError: true,
      });
      navigate("/");
    } catch (err) {
      console.error("Login failed", err);
      setError("We couldn't sign you in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="login-form">
      <h2>Sign In</h2>
      <GoogleSignInButton onClick={() => startProviderRedirect("google")} />
      <div className="auth-divider">
        <span>or</span>
      </div>
      {error && <div className="form-error">{error}</div>}

      <div className="form-group">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          value={formData.email}
          onChange={handleInputChange}
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          value={formData.password}
          onChange={handleInputChange}
          required
        />
      </div>

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Signing In…" : "Sign In"}
      </button>

      <div className="auth-link">
        Don't have an account? <a href="/register">Create one</a>
      </div>
    </form>
  );
}
