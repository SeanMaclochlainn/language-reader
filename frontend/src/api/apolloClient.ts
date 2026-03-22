import { ApolloClient, ApolloLink, InMemoryCache } from "@apollo/client";
import { HttpLink } from "@apollo/client/link/http";
import "./allauthClient";
import { getCsrfToken } from "./csrf";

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
