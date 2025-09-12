import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import "./api/restConfig";
import { ApolloClient, InMemoryCache, createHttpLink } from "@apollo/client";
import { ApolloProvider } from "@apollo/client/react";
import { setContext } from "@apollo/client/link/context";
import { getAuthToken, initAuth } from "./api/auth";
import App from "./App.tsx";

initAuth();

export const apolloClient = new ApolloClient({
  link: setContext((_, { headers }) => {
    const token = getAuthToken();
    return {
      headers: {
        ...headers,
        ...(token && { Authorization: `Bearer ${token}` }),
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
