import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authLoginCreate } from "../../generated/rest/sdk.gen";
import { startAuthSession } from "../../api/auth";
import "./LoginForm.css";

export function LoginForm() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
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
    const response = await authLoginCreate({
      body: {
        username: formData.email,
        password: formData.password,
      },
      throwOnError: true,
    });
    startAuthSession(response.data.access, response.data.refresh);
    navigate("/");
  };

  return (
    <form onSubmit={handleSubmit} className="login-form">
      <h2>Sign In</h2>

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

      <button type="submit">Sign In</button>

      <div className="auth-link">
        Don't have an account? <a href="/register">Create one</a>
      </div>
    </form>
  );
}
