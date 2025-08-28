import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authRegistrationCreate } from "../../generated/rest/sdk.gen";
import { startAuthSession } from "../../api/auth";
import "./RegisterForm.css";

export function RegisterForm() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: "",
    password1: "",
    password2: "",
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const response = await authRegistrationCreate({
      body: {
        ...formData,
        username: formData.email,
      },
      throwOnError: true,
    });
    startAuthSession(response.data.access, response.data.refresh);
    navigate("/");
  };

  return (
    <form onSubmit={handleSubmit} className="register-form">
      <h2>Create Account</h2>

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

      <button type="submit">Register</button>

      <div className="auth-link">
        Already have an account? <a href="/login">Sign in</a>
      </div>
    </form>
  );
}
