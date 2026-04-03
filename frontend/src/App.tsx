import type { JSX } from "react";
import {
  createBrowserRouter,
  createRoutesFromElements,
  Outlet,
  Route,
  RouterProvider,
} from "react-router-dom";
import DocumentList from "./DocumentList";
import DocumentDetail from "./DocumentDetail";
import DocumentUploader from "./DocumentUploader";
import { LandingPage } from "./LandingPage";
import { LoginPage } from "./components/auth/LoginPage";
import {
  ProviderCallback,
  ProviderCallbackPending,
} from "./components/auth/ProviderCallback";
import { providerCallbackLoader } from "./components/auth/providerCallbackLoader";
import { Layout } from "./components/Layout";
import "./App.css";

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route
      element={
        <div className="app">
          <Outlet />
        </div>
      }
    >
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/auth/provider/callback"
        loader={providerCallbackLoader}
        hydrateFallbackElement={<ProviderCallbackPending />}
        element={<ProviderCallback />}
      />
      <Route
        path="/documents"
        element={
          <Layout>
            <DocumentList />
          </Layout>
        }
      />
      <Route
        path="/document/:id"
        element={
          <Layout>
            <DocumentDetail />
          </Layout>
        }
      />
      <Route
        path="/upload"
        element={
          <Layout>
            <DocumentUploader />
          </Layout>
        }
      />
    </Route>,
  ),
);

function App(): JSX.Element {
  return <RouterProvider router={router} />;
}

export default App;
