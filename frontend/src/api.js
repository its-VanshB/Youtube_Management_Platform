const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");
const ACCESS_TOKEN_KEY = "streamly_access_token";
const REFRESH_TOKEN_KEY = "streamly_refresh_token";

let refreshPromise = null;

function readStorage(key) {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function writeStorage(key, value) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export function setAuthTokens({ accessToken, refreshToken } = {}) {
  if (accessToken !== undefined) writeStorage(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken !== undefined) writeStorage(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearAuthTokens() {
  writeStorage(ACCESS_TOKEN_KEY, "");
  writeStorage(REFRESH_TOKEN_KEY, "");
}

async function attemptTokenRefresh() {
  if (!refreshPromise) {
    const storedRefresh = readStorage(REFRESH_TOKEN_KEY);
    refreshPromise = fetch(`${API_BASE}/api/v1/users/refresh-token`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(storedRefresh ? { refreshToken: storedRefresh } : {})
    })
      .then(async (res) => {
        if (!res.ok) {
          clearAuthTokens();
          return false;
        }
        const payload = await res.json().catch(() => ({}));
        if (payload?.data?.accessToken || payload?.data?.refreshToken) {
          setAuthTokens(payload.data);
        }
        return true;
      })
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

  const storedAccess = readStorage(ACCESS_TOKEN_KEY);
  if (storedAccess && !headers.Authorization) {
    headers.Authorization = `Bearer ${storedAccess}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}/api/v1${path}`, {
      credentials: "include",
      ...options,
      headers
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new Error("Unable to reach the Streamly API server. Please try again shortly.");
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
        ? "Backend API server is temporarily unavailable. Please try again in a moment."
        : `Request failed (${response.status})`;
    const error = new Error(payload.message || fallback);
    error.status = response.status;
    throw error;
  }

  if (
    (path.startsWith("/users/login") ||
      path.startsWith("/users/register") ||
      path.startsWith("/users/refresh-token")) &&
    (payload?.data?.accessToken || payload?.data?.refreshToken)
  ) {
    setAuthTokens({
      accessToken: payload.data.accessToken,
      refreshToken: payload.data.refreshToken
    });
  }

  if (path.startsWith("/users/logout")) {
    clearAuthTokens();
  }

  return payload.data;
}
