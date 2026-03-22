import type { AuthenticatedResponse } from "../../src/generated/allauth";

export function makeAuthenticatedResponse(): AuthenticatedResponse {
  return {
    status: 200,
    data: {
      user: {
        display: "User Example",
        email: "user@example.com",
        has_usable_password: true,
        username: "user@example.com",
      },
      methods: [],
    },
    meta: { is_authenticated: true },
  };
}
