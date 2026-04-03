import { redirect, type LoaderFunctionArgs } from "react-router-dom";
import { allauthClient } from "../../api/allauthClient";
import { getAllauthBrowserV1AuthSession } from "../../generated/allauth";

export async function providerCallbackLoader({
  request,
}: LoaderFunctionArgs): Promise<{ message: string } | Response> {
  if (new URL(request.url).searchParams.get("error")) {
    return { message: "Sign-in failed. Please try again." };
  }

  const result = await getAllauthBrowserV1AuthSession({
    client: allauthClient,
    signal: request.signal,
  });
  if (result.response.status === 200 && result.data?.meta.is_authenticated) {
    return redirect("/documents");
  }

  return { message: "We couldn't complete sign-in. Please try again." };
}
