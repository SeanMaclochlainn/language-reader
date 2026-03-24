import type { ProviderId } from "../../generated/allauth";
import { getCsrfToken } from "../../api/csrf";

export function startProviderRedirect(provider: ProviderId): void {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = new URL(
    `${import.meta.env.VITE_API_URL}/_allauth/browser/v1/auth/provider/redirect`,
    window.location.origin,
  ).toString();
  form.style.display = "none";

  for (const [name, value] of Object.entries({
    provider,
    process: "login",
    callback_url: new URL(
      "/auth/provider/callback",
      window.location.origin,
    ).toString(),
    csrfmiddlewaretoken: getCsrfToken(),
  })) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.append(input);
  }

  document.body.append(form);
  form.submit();
}
