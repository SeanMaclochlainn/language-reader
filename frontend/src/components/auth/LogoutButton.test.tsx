import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const { mockNavigate } = vi.hoisted(() => ({ mockNavigate: vi.fn() }));

vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock("../../main", () => ({
  apolloClient: { clearStore: () => Promise.resolve() },
}));

import { LogoutButton } from "./LogoutButton";

describe("LogoutButton", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("clears tokens on click and redirects to login", async () => {
    localStorage.setItem("authToken", "access-token");
    localStorage.setItem("refreshToken", "refresh-token");

    render(<LogoutButton />);

    fireEvent.click(screen.getByRole("button", { name: /logout/i }));

    expect(localStorage.getItem("authToken")).toBeNull();
    expect(localStorage.getItem("refreshToken")).toBeNull();

    await Promise.resolve();
    expect(mockNavigate).toHaveBeenCalledWith("/login");
  });
});
