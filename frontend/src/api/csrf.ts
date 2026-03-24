export function getCsrfToken(): string {
  const token = document.cookie
    .split("; ")
    .find((row) => row.startsWith("csrftoken="))
    ?.split("=")[1];
  if (!token) {
    throw new Error("CSRF token not found");
  }
  return token;
}
