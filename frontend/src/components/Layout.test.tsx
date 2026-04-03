import { ApolloClient, InMemoryCache } from "@apollo/client";
import { HttpLink } from "@apollo/client/link/http";
import { ApolloProvider } from "@apollo/client/react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./Layout";

const apolloClient = new ApolloClient({
  cache: new InMemoryCache(),
  link: new HttpLink({ uri: "/graphql/" }),
});

describe("Layout", () => {
  test("navigates home when Language Reader title is clicked", async () => {
    const user = userEvent.setup();

    render(
      <ApolloProvider client={apolloClient}>
        <MemoryRouter initialEntries={["/document/123"]}>
          <Routes>
            <Route
              path="/documents"
              element={
                <Layout>
                  <div>Documents Page</div>
                </Layout>
              }
            />
            <Route
              path="/document/:id"
              element={
                <Layout>
                  <div>Document Detail Page</div>
                </Layout>
              }
            />
          </Routes>
        </MemoryRouter>
      </ApolloProvider>,
    );

    expect(screen.getByText("Document Detail Page")).toBeInTheDocument();

    await user.click(screen.getByRole("heading", { name: "Language Reader" }));

    expect(screen.getByText("Documents Page")).toBeInTheDocument();
  });
});
