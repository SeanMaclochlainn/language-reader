import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import "./api/restConfig";
import {
  ApolloClient,
  InMemoryCache,
  ApolloProvider,
  createHttpLink,
} from "@apollo/client";
import { setContext } from "@apollo/client/link/context";
import { getAuthToken } from "./api/auth";
import App from "./App.tsx";

export const apolloClient = new ApolloClient({
  link: setContext((_, { headers }) => {
    const token = getAuthToken();
    if (!token) {
      throw new Error("No auth token found in localStorage.");
    }
    return {
      headers: {
        ...headers,
        Authorization: `Bearer ${token}`,
      },
    };
  }).concat(
    createHttpLink({ uri: `${import.meta.env.VITE_API_URL}/graphql/` }),
  ),
  cache: new InMemoryCache(),
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ApolloProvider client={apolloClient}>
      <App />
    </ApolloProvider>
  </React.StrictMode>,
);
