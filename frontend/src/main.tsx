import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import DocumentUploader from "./DocumentUploader.tsx";
import {
  ApolloClient,
  InMemoryCache,
  ApolloProvider,
  createHttpLink,
} from "@apollo/client";
import { setContext } from "@apollo/client/link/context";

const client = new ApolloClient({
  link: setContext((_, { headers }) => ({
    headers: {
      ...headers,
      Authorization: `Token 63e69fb0de90ee6235c80fbb0c4404b8a4024213`,
    },
  })).concat(createHttpLink({ uri: "http://localhost:8000/graphql/" })),
  cache: new InMemoryCache(),
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ApolloProvider client={client}>
      <DocumentUploader />
    </ApolloProvider>
  </React.StrictMode>,
);
