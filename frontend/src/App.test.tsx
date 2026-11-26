import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router-dom";

vi.mock("./generated/allauth", () => ({
  getAllauthBrowserV1AuthSession: vi.fn(),
  postAllauthBrowserV1AuthLogin: vi.fn(),
}));
vi.mock("./DocumentList", () => ({ default: () => null }));

import {
  getAllauthBrowserV1AuthSession,
  postAllauthBrowserV1AuthLogin,
} from "./generated/allauth";
import { makeAuthenticatedResponse } from "../tests/helpers/authResponses";
import { appRoutes } from "./appRoutes";

const mockGetSession = vi.mocked(getAllauthBrowserV1AuthSession);
type AuthSessionResult = Awaited<
  ReturnType<typeof getAllauthBrowserV1AuthSession>
>;

function makeAuthenticatedSessionResult(): Extract<
  AuthSessionResult,
  { error: undefined }
> {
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

  it("signs participants in with their study credentials without Google", async () => {
    const login = vi.mocked(postAllauthBrowserV1AuthLogin);
    mockGetSession.mockResolvedValue(makeUnauthenticatedSessionResult());
    login
      .mockResolvedValueOnce({
        data: undefined,
        error: { status: 400 },
        request: new Request("http://localhost"),
        response: new Response(null, { status: 400 }),
      })
      .mockResolvedValueOnce(makeAuthenticatedSessionResult());
    const router = createMemoryRouter(appRoutes, {
      initialEntries: ["/study"],
    });
    const user = userEvent.setup();

    render(<RouterProvider router={router} />);

    await user.type(
      await screen.findByLabelText("Study email"),
      "study-001@example.com",
    );
    expect(
      screen.queryByRole("button", { name: "Continue with Google" }),
    ).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(
      await screen.findByText(
        "Check your study email and password and try again.",
      ),
    ).toBeInTheDocument();

    mockGetSession.mockResolvedValue(makeAuthenticatedSessionResult());
    await user.clear(screen.getByLabelText("Password"));
    await user.type(screen.getByLabelText("Password"), "issued-password");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(login).toHaveBeenLastCalledWith(
      expect.objectContaining({
        body: { email: "study-001@example.com", password: "issued-password" },
      }),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/documents"),
    );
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
