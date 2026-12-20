import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

vi.mock("react-router-dom", () => ({
  useNavigate: vi.fn(),
}));

vi.mock("../../generated/allauth", () => ({
  deleteAllauthBrowserV1AuthSession: vi.fn(),
}));

vi.mock("@apollo/client/react", () => ({
  useApolloClient: () => ({ clearStore: () => Promise.resolve() }),
}));

import { useNavigate } from "react-router-dom";
import { deleteAllauthBrowserV1AuthSession } from "../../generated/allauth";
import { LogoutButton } from "./LogoutButton";

const mockNavigate = vi.fn();
const mockUseNavigate = vi.mocked(useNavigate);
const mockLogout = vi.mocked(deleteAllauthBrowserV1AuthSession);
mockUseNavigate.mockReturnValue(mockNavigate);

describe("LogoutButton", () => {
  it("calls logout and redirects to login", async () => {
    render(<LogoutButton />);

    fireEvent.click(screen.getByRole("button", { name: "Log out" }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/login");
    });

    expect(mockLogout).toHaveBeenCalled();
  });
});
