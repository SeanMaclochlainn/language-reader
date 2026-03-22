import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

vi.mock("react-router-dom", () => ({
  useNavigate: vi.fn(),
}));

vi.mock("../../generated/allauth", () => ({
  postAllauthBrowserV1AuthLogin: vi.fn(),
}));

vi.mock("./startProviderRedirect", () => ({
  startProviderRedirect: vi.fn(),
}));

import { useNavigate } from "react-router-dom";
import { postAllauthBrowserV1AuthLogin } from "../../generated/allauth";
import { makeAuthenticatedResponse } from "../../../tests/helpers/authResponses";
import { LoginForm } from "./LoginForm";
import { startProviderRedirect } from "./startProviderRedirect";

const mockNavigate = vi.fn();
const mockUseNavigate = vi.mocked(useNavigate);
const mockLogin = vi.mocked(postAllauthBrowserV1AuthLogin);
const mockStartProviderRedirect = vi.mocked(startProviderRedirect);

describe("LoginForm", () => {
  beforeEach(() => {
    mockNavigate.mockReset();
    mockUseNavigate.mockReturnValue(mockNavigate);
    mockLogin.mockReset();
    mockStartProviderRedirect.mockReset();
  });

  it("navigates home on successful login", async () => {
    mockLogin.mockResolvedValue({
      data: makeAuthenticatedResponse(),
      request: new Request("http://localhost/login"),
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
      expect(mockNavigate).toHaveBeenCalledWith("/");
    });
  });

  it("shows error on failed login", async () => {
    mockLogin.mockRejectedValue(new Error("Invalid credentials"));

    render(<LoginForm />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "wrong" },
    });

    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(
        screen.getByText("We couldn't sign you in. Please try again."),
      ).toBeInTheDocument();
    });

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("starts the Google provider redirect flow", () => {
    render(<LoginForm />);

    fireEvent.click(
      screen.getByRole("button", { name: /continue with google/i }),
    );

    expect(mockStartProviderRedirect).toHaveBeenCalledWith("google");
    expect(mockLogin).not.toHaveBeenCalled();
  });
});
