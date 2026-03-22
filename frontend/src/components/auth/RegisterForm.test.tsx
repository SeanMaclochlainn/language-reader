import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

vi.mock("react-router-dom", () => ({
  useNavigate: vi.fn(),
}));

vi.mock("../../generated/allauth", () => ({
  postAllauthBrowserV1AuthSignup: vi.fn(),
}));

vi.mock("./startProviderRedirect", () => ({
  startProviderRedirect: vi.fn(),
}));

import { useNavigate } from "react-router-dom";
import { postAllauthBrowserV1AuthSignup } from "../../generated/allauth";
import { makeAuthenticatedResponse } from "../../../tests/helpers/authResponses";
import { RegisterForm } from "./RegisterForm";
import { startProviderRedirect } from "./startProviderRedirect";

const mockNavigate = vi.fn();
const mockUseNavigate = vi.mocked(useNavigate);
const mockSignup = vi.mocked(postAllauthBrowserV1AuthSignup);
const mockStartProviderRedirect = vi.mocked(startProviderRedirect);

describe("RegisterForm", () => {
  beforeEach(() => {
    mockNavigate.mockReset();
    mockUseNavigate.mockReturnValue(mockNavigate);
    mockSignup.mockReset();
    mockStartProviderRedirect.mockReset();
  });

  it("navigates home on successful registration", async () => {
    mockSignup.mockResolvedValue({
      data: makeAuthenticatedResponse(),
      request: new Request("http://localhost/register"),
      response: new Response(null, { status: 200 }),
    });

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
      expect(mockNavigate).toHaveBeenCalledWith("/");
    });
  });

  it("shows error when passwords do not match", async () => {
    render(<RegisterForm />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password123!" },
    });
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: "Different456!" },
    });

    fireEvent.click(screen.getByRole("button", { name: /register/i }));

    await waitFor(() => {
      expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
    });

    expect(mockSignup).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("shows error on failed registration", async () => {
    mockSignup.mockRejectedValue(new Error("Email already exists"));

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
      expect(
        screen.getByText("We couldn't create your account. Please try again."),
      ).toBeInTheDocument();
    });

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("starts the Google provider redirect flow", () => {
    render(<RegisterForm />);

    fireEvent.click(
      screen.getByRole("button", { name: /continue with google/i }),
    );

    expect(mockStartProviderRedirect).toHaveBeenCalledWith("google");
    expect(mockSignup).not.toHaveBeenCalled();
  });
});
