import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

vi.mock("./startProviderRedirect", () => ({
  startProviderRedirect: vi.fn(),
}));

import { LoginPage } from "./LoginPage";
import { startProviderRedirect } from "./startProviderRedirect";

const mockStartProviderRedirect = vi.mocked(startProviderRedirect);

describe("LoginPage", () => {
  it("shows a Google sign-in button", () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("button", { name: "Continue with Google" }),
    ).toBeVisible();
  });

  it("starts the Google provider redirect flow", () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    expect(mockStartProviderRedirect).toHaveBeenCalledWith("google");
  });
});
