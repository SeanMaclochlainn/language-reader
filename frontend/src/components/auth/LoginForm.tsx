import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authLoginCreate } from "../../generated/rest/sdk.gen";
import { startAuthSession } from "../../api/auth";
import "./LoginForm.css";

export function LoginForm() {
  const navigate = useNavigate();
  const GENERIC_LOGIN_ERROR = "We couldn't sign you in. Please try again.";
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  type WithSingleNonFieldError = { non_field_errors: [string] };
  const hasSingleNonFieldError = (v: unknown): v is WithSingleNonFieldError => {
    if (typeof v !== "object" || v === null || !("non_field_errors" in v)) {
      return false;
    }
    const nfe = (v as Record<string, unknown>).non_field_errors;
    return Array.isArray(nfe) && nfe.length === 1 && typeof nfe[0] === "string";
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const result = await authLoginCreate({
        body: {
          username: formData.email,
          password: formData.password,
        },
      });

      const status = result.response.status;
      if (status === 200 && result.data) {
        startAuthSession(result.data.access, result.data.refresh);
        navigate("/");
        return;
      }

      let message = GENERIC_LOGIN_ERROR;
      if (status === 400 && hasSingleNonFieldError(result.error)) {
        message = result.error.non_field_errors[0];
      } else {
        console.error("Login failed (unexpected response)", {
          status,
          error: result.error,
        });
      }
      setError(message);
    } catch (err) {
      console.error("Login failed", err);
      setError(GENERIC_LOGIN_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="login-form">
      <h2>Sign In</h2>
      {error && (
        <div role="alert" className="form-error">
          {error}
        </div>
      )}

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
