import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { postAllauthBrowserV1AuthSignup } from "../../generated/allauth";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { startProviderRedirect } from "./startProviderRedirect";
import "./RegisterForm.css";

export function RegisterForm() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: "",
    password1: "",
    password2: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (formData.password1 !== formData.password2) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      await postAllauthBrowserV1AuthSignup({
        body: {
          email: formData.email,
          username: formData.email,
          password: formData.password1,
        },
        throwOnError: true,
      });
      navigate("/");
    } catch (err) {
      console.error("Registration failed", err);
      setError("We couldn't create your account. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="register-form">
      <h2>Create Account</h2>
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
        <label htmlFor="password1">Password</label>
        <input
          id="password1"
          name="password1"
          type="password"
          value={formData.password1}
          onChange={handleInputChange}
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="password2">Confirm Password</label>
        <input
          id="password2"
          name="password2"
          type="password"
          value={formData.password2}
          onChange={handleInputChange}
          required
        />
      </div>

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Creating Account…" : "Register"}
      </button>

      <div className="auth-link">
        Already have an account? <a href="/login">Sign in</a>
      </div>
    </form>
  );
}
