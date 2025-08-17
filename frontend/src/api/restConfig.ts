import { client } from "../generated/rest/client.gen";

client.setConfig({
  baseUrl: import.meta.env.VITE_API_URL,
});

client.interceptors.request.use((request, _) => {
  const token = localStorage.getItem("authToken");
  if (token) {
    request.headers.set("Authorization", `Bearer ${token}`);
  }
  return request;
});
