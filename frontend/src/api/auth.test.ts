import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as authModule from "./auth";

let refreshedAccessToken = "";
vi.mock("../generated/rest/sdk.gen", () => {
  type TokenRefreshResponse = { data: { access: string } };
  return {
    authTokenRefreshCreate: vi.fn(
      async (): Promise<TokenRefreshResponse> => ({
        data: { access: refreshedAccessToken },
      }),
    ),
  };
});

const b64url = (obj: Record<string, unknown>) =>
  btoa(JSON.stringify(obj))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

const makeJwt = (expSecFromNow: number) => {
  const header = b64url({ alg: "HS256", typ: "JWT" });
  const payload = b64url({
    exp: Math.floor(Date.now() / 1000) + expSecFromNow,
  });
  return `${header}.${payload}.sig`;
};

describe("auth token refresh", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    refreshedAccessToken = makeJwt(3600);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it("refreshes immediately when expiry is near", async () => {
    authModule.startAuthSession(makeJwt(2), "r1");

    await vi.runOnlyPendingTimersAsync();

    expect(localStorage.getItem("authToken")).toBe(refreshedAccessToken);
  });

  it("clears timers on logout/clear", async () => {
    const { authTokenRefreshCreate } = await import(
      "../generated/rest/sdk.gen"
    );

    authModule.startAuthSession(makeJwt(3600), "r2");
    authModule.clearAuthSession();

    await vi.advanceTimersByTimeAsync(3_600_000);

    expect(vi.mocked(authTokenRefreshCreate).mock.calls.length).toBe(0);
    expect(localStorage.getItem("authToken")).toBeNull();
    expect(localStorage.getItem("refreshToken")).toBeNull();
  });
});
