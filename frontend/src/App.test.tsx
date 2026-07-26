import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router-dom";

vi.mock("./generated/allauth", () => ({
  getAllauthBrowserV1AuthSession: vi.fn(),
}));

import { getAllauthBrowserV1AuthSession } from "./generated/allauth";
import { makeAuthenticatedResponse } from "../tests/helpers/authResponses";
import { appRoutes } from "./appRoutes";

const mockGetSession = vi.mocked(getAllauthBrowserV1AuthSession);
type AuthSessionResult = Awaited<
  ReturnType<typeof getAllauthBrowserV1AuthSession>
>;

function makeAuthenticatedSessionResult(): AuthSessionResult {
  return {
    data: makeAuthenticatedResponse(),
    error: undefined,
    request: new Request("http://localhost"),
    response: new Response(null, { status: 200 }),
  };
}

function makeUnauthenticatedSessionResult(): AuthSessionResult {
  return {
    data: undefined,
    error: {
      status: 401 as const,
      data: { flows: [] },
      meta: { is_authenticated: false as const },
    },
    request: new Request("http://localhost"),
    response: new Response(null, { status: 401 }),
  };
}

describe("App auth routing", () => {
  beforeEach(() => {
    mockGetSession.mockReset();
  });

  it("redirects authenticated visitors from the landing page", async () => {
    mockGetSession.mockResolvedValue(makeAuthenticatedSessionResult());

    const router = createMemoryRouter(appRoutes, { initialEntries: ["/"] });

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/documents");
    });
  });

  it("renders the login page at /login", async () => {
    const router = createMemoryRouter(appRoutes, {
      initialEntries: ["/login"],
    });

    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole("button", { name: "Continue with Google" }),
    ).toBeInTheDocument();
    expect(mockGetSession).not.toHaveBeenCalled();
  });

  it("redirects unauthenticated visitors away from protected routes", async () => {
    mockGetSession.mockResolvedValue(makeUnauthenticatedSessionResult());

    const router = createMemoryRouter(appRoutes, {
      initialEntries: ["/documents"],
    });

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/login");
    });
  });

  it("keeps authenticated visitors on protected routes", async () => {
    mockGetSession.mockResolvedValue(makeAuthenticatedSessionResult());

    const router = createMemoryRouter(appRoutes, {
      initialEntries: ["/documents"],
    });

    await waitFor(() => {
      expect(router.state.initialized).toBe(true);
    });

    expect(router.state.location.pathname).toBe("/documents");
  });

  it("shows the error page when a route fails to load", async () => {
    // Suppress the expected route error in test output.
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mockGetSession.mockRejectedValue(new Error("CSRF token not found"));

    const router = createMemoryRouter(appRoutes, {
      initialEntries: ["/"],
    });

    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    });

    consoleError.mockRestore();
  });
});
