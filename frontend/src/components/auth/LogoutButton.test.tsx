import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { mockNavigate, mockLogout } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockLogout: vi.fn(),
}));

vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock("../../generated/allauth", () => ({
  deleteAllauthBrowserV1AuthSession: mockLogout,
}));

vi.mock("@apollo/client/react", () => ({
  useApolloClient: () => ({ clearStore: () => Promise.resolve() }),
}));

import { LogoutButton } from "./LogoutButton";

describe("LogoutButton", () => {
  it("calls logout and redirects to login", async () => {
    render(<LogoutButton />);

    fireEvent.click(screen.getByRole("button", { name: /logout/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/login");
    });

    expect(mockLogout).toHaveBeenCalled();
  });
});
