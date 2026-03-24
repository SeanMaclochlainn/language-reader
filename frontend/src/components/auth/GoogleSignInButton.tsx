import type { JSX } from "react";
import { FcGoogle } from "react-icons/fc";
import "./GoogleSignInButton.css";

type GoogleSignInButtonProps = {
  onClick?: () => void;
};

export function GoogleSignInButton({
  onClick,
}: GoogleSignInButtonProps): JSX.Element {
  return (
    <button type="button" className="google-sign-in-button" onClick={onClick}>
      <FcGoogle className="google-sign-in-button__icon" />
      <span>Continue with Google</span>
    </button>
  );
}
