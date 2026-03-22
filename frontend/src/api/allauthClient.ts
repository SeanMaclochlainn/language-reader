import { client as allauthClient } from "../generated/allauth/client.gen";
import { getCsrfToken } from "./csrf";

allauthClient.setConfig({
  baseUrl: import.meta.env.VITE_API_URL,
  credentials: "include",
});

allauthClient.interceptors.request.use((request) => {
  request.headers.set("X-CSRFToken", getCsrfToken());
  return request;
});

export { allauthClient };
