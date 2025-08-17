import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authRegistrationCreate } from "../../generated/rest/sdk.gen";
import type { RegisterRequest } from "../../generated/rest/types.gen";
import "./RegisterForm.css";

export function RegisterForm() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<RegisterRequest>({
    username: "",
    email: "",
    password1: "",
    password2: "",
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev: RegisterRequest) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const response = await authRegistrationCreate({
      body: formData,
      throwOnError: true,
    });
    localStorage.setItem("authToken", response.data.access);
    navigate("/");
  };

  return (
    <form onSubmit={handleSubmit} className="register-form">
      <h2>Create Account</h2>

      <div className="form-group">
        <label htmlFor="username">Username</label>
        <input
          id="username"
          name="username"
          type="text"
          value={formData.username}
          onChange={handleInputChange}
          required
        />
      </div>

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
    </form>
  );
}
