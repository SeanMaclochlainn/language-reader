import { useNavigate } from "react-router-dom";
import { clearAuthSession } from "../../api/auth";
import { apolloClient } from "../../main";
import "./LogoutButton.css";

export function LogoutButton() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    clearAuthSession();
    await apolloClient.clearStore();
    navigate("/login");
  };

  return (
    <button onClick={handleLogout} className="logout-button">
      Logout
    </button>
  );
}
