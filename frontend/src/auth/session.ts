import { allauthClient } from "../api/allauthClient";
import { getAllauthBrowserV1AuthSession } from "../generated/allauth";

export async function hasAuthenticatedSession(): Promise<boolean> {
  const result = await getAllauthBrowserV1AuthSession({
    client: allauthClient,
  });

  return (
    result.response.status === 200 &&
    result.data?.meta.is_authenticated === true
  );
}
