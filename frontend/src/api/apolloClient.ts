import { ApolloClient, ApolloLink, InMemoryCache } from "@apollo/client";
import { HttpLink } from "@apollo/client/link/http";
import { client as allauthClient } from "../generated/allauth/client.gen";

const getCsrfToken = () => {
  const token = document.cookie
    .split("; ")
    .find((row) => row.startsWith("csrftoken="))
    ?.split("=")[1];
  if (!token) {
    throw new Error("CSRF token not found");
  }
  return token;
};

allauthClient.setConfig({
  baseUrl: import.meta.env.VITE_API_URL,
  credentials: "include",
});

allauthClient.interceptors.request.use((request) => {
  request.headers.set("X-CSRFToken", getCsrfToken());
  return request;
});

const csrfLink = new ApolloLink((operation, forward) => {
  operation.setContext(({ headers = {} }) => ({
    headers: {
      ...headers,
      "X-CSRFToken": getCsrfToken(),
    },
  }));
  return forward(operation);
});

export const apolloClient = new ApolloClient({
  link: csrfLink.concat(
    new HttpLink({
      uri: `${import.meta.env.VITE_API_URL}/graphql/`,
      credentials: "include",
    }),
  ),
  cache: new InMemoryCache(),
});
