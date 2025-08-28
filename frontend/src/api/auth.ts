import { authTokenRefreshCreate } from "../generated/rest/sdk.gen";
import { assert } from "../utils";

const ACCESS_TOKEN_KEY = "authToken";
const REFRESH_TOKEN_KEY = "refreshToken";
const REFRESH_EARLY_MS = 60_000;

let refreshTimeoutId: number | null = null;

type JwtPayload = {
  exp?: number;
  [key: string]: unknown;
};

const decodeJwtPayload = (token: string): JwtPayload => {
  const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(
    base64.length + ((4 - (base64.length % 4)) % 4),
    "=",
  );
  return JSON.parse(atob(padded));
};

const scheduleRefresh = () => {
  if (refreshTimeoutId !== null) {
    clearTimeout(refreshTimeoutId);
    refreshTimeoutId = null;
  }

  const access_token = getAuthToken();
  if (!access_token) throw new Error("Missing access token");

  const { exp } = decodeJwtPayload(access_token);
  if (!exp) throw new Error("Access token has no expiry");

  const delay = Math.max(0, exp * 1000 - Date.now() - REFRESH_EARLY_MS);

  refreshTimeoutId = window.setTimeout(async () => {
    const currentRefresh = getRefreshToken();
    if (!currentRefresh) throw new Error("Missing refresh token");
    const resp = await authTokenRefreshCreate({
      body: { refresh: currentRefresh },
      throwOnError: true,
    });
    const newAccess = resp.data.access;
    assert(typeof newAccess === "string");
    setAuthToken(newAccess);
    scheduleRefresh();
  }, delay);
};

const setAuthToken = (token: string) => {
  localStorage.setItem(ACCESS_TOKEN_KEY, token);
};

export const startAuthSession = (access: string, refresh: string) => {
  localStorage.setItem(ACCESS_TOKEN_KEY, access);
  localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
  scheduleRefresh();
};

export const getAuthToken = (): string | null => {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
};

export const getRefreshToken = (): string | null => {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
};

export const clearAuthSession = () => {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  if (refreshTimeoutId !== null) {
    clearTimeout(refreshTimeoutId);
    refreshTimeoutId = null;
  }
};

export const initAuth = () => {
  if (getAuthToken() && getRefreshToken()) {
    scheduleRefresh();
  }
};
