import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { mockNavigate, mockAuthRegistrationCreate } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockAuthRegistrationCreate: vi.fn(),
}));

vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock("../../generated/rest/sdk.gen", () => ({
  authRegistrationCreate: mockAuthRegistrationCreate,
}));

import { RegisterForm } from "./RegisterForm";
import { makeAccessToken } from "../../test-utils/jwt";

describe("RegisterForm", () => {
  beforeEach(() => {
    localStorage.clear();
    mockNavigate.mockReset();
    mockAuthRegistrationCreate.mockReset();
  });

  it("stores tokens in localStorage and navigates home on submit", async () => {
    const access = makeAccessToken();
    const refresh = "refresh-token";

    mockAuthRegistrationCreate.mockResolvedValue({ data: { access, refresh } });

    render(<RegisterForm />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password123!" },
    });
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: "Password123!" },
    });

    fireEvent.click(screen.getByRole("button", { name: /register/i }));

    await waitFor(() => {
      expect(localStorage.getItem("authToken")).toBe(access);
      expect(localStorage.getItem("refreshToken")).toBe(refresh);
    });

    expect(mockNavigate).toHaveBeenCalledWith("/");
  });
});
