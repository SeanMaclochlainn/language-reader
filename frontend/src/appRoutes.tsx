import {
  createRoutesFromElements,
  Outlet,
  redirect,
  Route,
} from "react-router-dom";
import { hasAuthenticatedSession } from "./auth/session";
import { AppRouteError } from "./AppRouteError";
import DocumentList from "./DocumentList";
import DocumentDetail from "./DocumentDetail";
import DocumentUploader from "./DocumentUploader";
import { LandingPage } from "./LandingPage";
import { LoginPage } from "./components/auth/LoginPage";
import { StudyLoginPage } from "./components/auth/StudyLoginPage";
import { studyLoginAction } from "./components/auth/studyLoginAction";
import {
  ProviderCallback,
  ProviderCallbackPending,
} from "./components/auth/ProviderCallback";
import { providerCallbackLoader } from "./components/auth/providerCallbackLoader";
import { Layout } from "./components/Layout";
import "./App.css";

const redirectIfAuthenticated = async (): Promise<Response | null> =>
  (await hasAuthenticatedSession()) ? redirect("/documents") : null;

export const appRoutes = createRoutesFromElements(
  <Route
    element={
      <div className="app">
        <Outlet />
      </div>
    }
    errorElement={<AppRouteError />}
    hydrateFallbackElement={<div className="app-loading">Loading…</div>}
  >
    <Route
      path="/"
      loader={redirectIfAuthenticated}
      element={<LandingPage />}
    />
    <Route path="/login" element={<LoginPage />} />
    <Route
      path="/study"
      loader={redirectIfAuthenticated}
      action={studyLoginAction}
      element={<StudyLoginPage />}
    />
    <Route
      path="/auth/provider/callback"
      loader={providerCallbackLoader}
      hydrateFallbackElement={<ProviderCallbackPending />}
      element={<ProviderCallback />}
    />
    <Route
      loader={async () =>
        (await hasAuthenticatedSession()) ? null : redirect("/login")
      }
    >
      <Route
        path="/documents"
        element={
          <Layout>
            <DocumentList />
          </Layout>
        }
      />
      <Route path="/d/:id" element={<DocumentDetail />} />
      <Route
        path="/upload"
        element={
          <Layout>
            <DocumentUploader />
          </Layout>
        }
      />
    </Route>
  </Route>,
);
