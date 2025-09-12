import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { mockNavigate, mockAuthLoginCreate } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockAuthLoginCreate: vi.fn(),
}));

vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock("../../generated/rest/sdk.gen", () => ({
  authLoginCreate: mockAuthLoginCreate,
}));

import { LoginForm } from "./LoginForm";
import { makeAccessToken } from "../../test-utils/jwt";

describe("LoginForm", () => {
  beforeEach(() => {
    localStorage.clear();
    mockNavigate.mockReset();
    mockAuthLoginCreate.mockReset();
  });

  it("stores tokens in localStorage and navigates home on submit", async () => {
    const access = makeAccessToken();
    const refresh = "refresh-token";

    mockAuthLoginCreate.mockResolvedValue({
      data: { access, refresh },
      error: undefined,
      response: new Response(null, { status: 200 }),
    });

    render(<LoginForm />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "Password123!" },
    });

    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(localStorage.getItem("authToken")).toBe(access);
      expect(localStorage.getItem("refreshToken")).toBe(refresh);
    });

    expect(mockNavigate).toHaveBeenCalledWith("/");
  });
});
