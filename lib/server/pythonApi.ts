const DEFAULT_PYTHON_API_URL = "https://ratnalabala.vercel.app/api/main";

export function getPythonApiUrl(params: Record<string, string> = {}): string {
  const configuredUrl =
    process.env.PYTHON_API_URL ??
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}/api/main`
      : DEFAULT_PYTHON_API_URL);
  const apiUrl = new URL(configuredUrl);

  if (apiUrl.protocol !== "https:" && apiUrl.protocol !== "http:") {
    throw new Error("PYTHON_API_URL must use HTTP or HTTPS.");
  }
  if (!apiUrl.pathname.replace(/\/+$/, "").endsWith("/api/main")) {
    apiUrl.pathname = `${apiUrl.pathname.replace(/\/+$/, "")}/api/main`;
  }

  for (const [key, value] of Object.entries(params)) {
    apiUrl.searchParams.set(key, value);
  }

  return apiUrl.toString();
}
