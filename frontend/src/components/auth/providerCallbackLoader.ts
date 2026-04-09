import { redirect, type LoaderFunctionArgs } from "react-router-dom";
import { hasAuthenticatedSession } from "../../auth/session";

export async function providerCallbackLoader({
  request,
}: LoaderFunctionArgs): Promise<{ message: string } | Response> {
  if (new URL(request.url).searchParams.get("error")) {
    return { message: "Sign-in failed. Please try again." };
  }

  if (await hasAuthenticatedSession()) {
    return redirect("/documents");
  }

  return { message: "We couldn't complete sign-in. Please try again." };
}
