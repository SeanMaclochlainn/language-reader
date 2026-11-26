import { redirect, type ActionFunctionArgs } from "react-router-dom";
import { allauthClient } from "../../api/allauthClient";
import { postAllauthBrowserV1AuthLogin } from "../../generated/allauth";

export async function studyLoginAction({
  request,
}: ActionFunctionArgs): Promise<Response | { error: string }> {
  const formData = await request.formData();
  const result = await postAllauthBrowserV1AuthLogin({
    client: allauthClient,
    body: {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    },
  });

  if (result.data?.meta.is_authenticated) {
    return redirect("/documents");
  }

  if (
    result.response.status === 429 ||
    (result.error?.status === 400 &&
      result.error.errors?.some(
        ({ code }) => code === "too_many_login_attempts",
      ))
  ) {
    return { error: "Too many sign-in attempts. Please wait and try again." };
  }

  if (result.response.status === 400) {
    return { error: "Check your study email and password and try again." };
  }

  return { error: "Could not sign in. Please try again." };
}
