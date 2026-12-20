import type { JSX } from "react";
import { useApolloClient } from "@apollo/client/react";
import { useNavigate } from "react-router-dom";
import { deleteAllauthBrowserV1AuthSession } from "../../generated/allauth";
import "./LogoutButton.css";

export function LogoutButton(): JSX.Element {
  const apolloClient = useApolloClient();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await deleteAllauthBrowserV1AuthSession();
    await apolloClient.clearStore();
    navigate("/login");
  };

  return (
    <button onClick={handleLogout} className="nav-link logout-button">
      Log out
    </button>
  );
}
