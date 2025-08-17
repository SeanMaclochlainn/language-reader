import { client } from "../generated/rest/client.gen";
import { getAuthToken } from "./auth";

client.setConfig({
  baseUrl: import.meta.env.VITE_API_URL,
});

client.interceptors.request.use((request, _) => {
  const token = getAuthToken();
  if (token) {
    request.headers.set("Authorization", `Bearer ${token}`);
  }
  return request;
});
