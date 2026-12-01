let refreshPromise = null;

async function attemptTokenRefresh() {
  if (!refreshPromise) {
    refreshPromise = fetch("/api/v1/users/refresh-token", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: "{}"
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function api(path, options = {}, { retryOnAuth = true } = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { "Content-Type": "application/json", ...(options.headers || {}) };

  let response;
  try {
    response = await fetch(`/api/v1${path}`, {
      credentials: "include",
      ...options,
      headers
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new Error("Unable to connect to the server. Make sure the backend is running.");
  }

  if (
    response.status === 401 &&
    retryOnAuth &&
    !path.startsWith("/users/login") &&
    !path.startsWith("/users/register") &&
    !path.startsWith("/users/refresh-token")
  ) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      return api(path, options, { retryOnAuth: false });
    }
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const fallback =
      response.status >= 502
        ? "Backend API server is unreachable. Start it with `npm run dev`."
        : `Request failed (${response.status})`;
    const error = new Error(payload.message || fallback);
    error.status = response.status;
    throw error;
  }

  return payload.data;
}
