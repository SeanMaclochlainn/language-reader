import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router-dom";

vi.mock("../../generated/allauth", () => ({
  getAllauthBrowserV1AuthSession: vi.fn(),
}));

import { getAllauthBrowserV1AuthSession } from "../../generated/allauth";
import { makeAuthenticatedResponse } from "../../../tests/helpers/authResponses";
import { ProviderCallback, ProviderCallbackPending } from "./ProviderCallback";
import { providerCallbackLoader } from "./providerCallbackLoader";

const mockGetSession = vi.mocked(getAllauthBrowserV1AuthSession);

function renderProviderCallback(initialEntry: string) {
  const router = createMemoryRouter(
    [
      {
        path: "/auth/provider/callback",
        loader: providerCallbackLoader,
        hydrateFallbackElement: <ProviderCallbackPending />,
        element: <ProviderCallback />,
      },
      { path: "/documents", element: <div>Documents</div> },
    ],
    { initialEntries: [initialEntry] },
  );

  return render(<RouterProvider router={router} />);
}

describe("ProviderCallback", () => {
  beforeEach(() => {
    mockGetSession.mockReset();
  });

  it("redirects to documents when the callback resolves to an authenticated session", async () => {
    mockGetSession.mockResolvedValue({
      data: makeAuthenticatedResponse(),
      error: undefined,
      request: new Request("http://localhost/auth/provider/callback"),
      response: new Response(null, { status: 200 }),
    });

    renderProviderCallback("/auth/provider/callback");

    await waitFor(() => {
      expect(screen.getByText("Documents")).toBeInTheDocument();
    });
  });

  it("shows an error message when the callback URL contains an error", async () => {
    renderProviderCallback("/auth/provider/callback?error=access_denied");

    await waitFor(() => {
      expect(
        screen.getByText("Sign-in failed. Please try again."),
      ).toBeInTheDocument();
    });

    expect(mockGetSession).not.toHaveBeenCalled();
  });

  it("shows a fallback error when no authenticated session is available", async () => {
    mockGetSession.mockResolvedValue({
      data: undefined,
      error: {
        status: 401,
        data: { flows: [] },
        meta: { is_authenticated: false },
      },
      request: new Request("http://localhost/auth/provider/callback"),
      response: new Response(null, { status: 401 }),
    });

    renderProviderCallback("/auth/provider/callback");

    await waitFor(() => {
      expect(
        screen.getByText("We couldn't complete sign-in. Please try again."),
      ).toBeInTheDocument();
    });
  });
});
