import type { JSX } from "react";
import { Link, useRouteError } from "react-router-dom";
import "./AppRouteError.css";

export function AppRouteError(): JSX.Element {
  const error = useRouteError();
  console.error("Unhandled route error", error);

  return (
    <div className="app-route-error">
      <div className="app-route-error__panel">
        <h2>Something went wrong</h2>
        <p>Refresh the page or go back to sign in.</p>
        <div className="app-route-error__actions">
          <button
            className="app-route-error__button"
            type="button"
            onClick={() => window.location.reload()}
          >
            Refresh page
          </button>
          <Link className="app-route-error__link" to="/login">
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
