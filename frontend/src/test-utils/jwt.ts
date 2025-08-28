export function makeAccessToken(expSecondsFromNow = 3600): string {
  const payload = { exp: Math.floor(Date.now() / 1000) + expSecondsFromNow };
  const base64Url = btoa(JSON.stringify(payload))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  return `x.${base64Url}.y`;
}
