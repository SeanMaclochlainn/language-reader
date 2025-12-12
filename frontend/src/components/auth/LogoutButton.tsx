import { useNavigate } from "react-router-dom";
import { deleteAllauthBrowserV1AuthSession } from "../../generated/allauth";
import { apolloClient } from "../../main";
import "./LogoutButton.css";

export function LogoutButton() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await deleteAllauthBrowserV1AuthSession();
    await apolloClient.clearStore();
    navigate("/login");
  };

  return (
    <button onClick={handleLogout} className="logout-button">
      Logout
    </button>
  );
}
