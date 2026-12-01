
const API_URL = process.env.REACT_APP_BACKEND_API_URL;
const KEY = "intervia.session.v1";

let refreshPromise = null;

async function refreshAccessToken() {
  if (!refreshPromise) {
    const currentPromise = (async () => {
      const response = await fetch(
        `${API_URL}/api/v1/auth/refresh`,
        {
          method: "POST",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.message || "Session expired. Please log in again."
        );
      }

      const session = JSON.parse(
        localStorage.getItem(KEY) || "null"
      );

      if (!session) {
        throw new Error("User session not found");
      }

      localStorage.setItem(
        KEY,
        JSON.stringify({
          ...session,
          user: {
            ...session.user,
            token: data.token,
          },
        })
      );

      return data.token;
    })();

    refreshPromise = currentPromise;
  }

  const currentPromise = refreshPromise;

  try {
    return await currentPromise;
  } catch (error) {
    localStorage.removeItem(KEY);
    window.location.href = "/login";
    throw error;
  } finally {
    if (refreshPromise === currentPromise) {
      refreshPromise = null;
    }
  }
}

export async function apiRequest(
  endpoint,
  options = {},
  type = "authenticated",
  accessToken = null
) {
  const { _retry, ...fetchOptions } = options;

  const session = JSON.parse(
    localStorage.getItem(KEY) || "null"
  );

  const token =
    accessToken ||
    (type !== "public" ? session?.user?.token : null);

  const headers = {
    ...(fetchOptions.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" }),
    ...(token && {
      Authorization: `Bearer ${token}`,
    }),
    ...(type === "tenant" &&
      session?.orgId && {
        "x-tenant-id": session.orgId,
      }),
    ...fetchOptions.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...fetchOptions,
    headers,
    credentials: type === "public" ? "omit" : "include",
  });

  const data = await response.json();
  if (
    response.status === 401 &&
    data.message === "Token has expired." &&
    !_retry &&
    type !== "public"
  ) {
    console.log("reach")
    const latestSession = JSON.parse(
      localStorage.getItem(KEY) || "null"
    );

    const latestToken = latestSession?.user?.token;

    const newToken =
      latestToken && latestToken !== token
        ? latestToken
        : await refreshAccessToken();
    return apiRequest(
      endpoint,
      {
        ...fetchOptions,
        _retry: true,
      },
      type,
      newToken
    );
  }

  if (!response.ok) {
    throw new Error(
      data?.message || "Something went wrong"
    );
  }

  return data;
}

export const tenantRequest = (endpoint, options = {}) =>
  apiRequest(endpoint, options, "tenant");

export const authenticatedRequest = (endpoint, options = {}) =>
  apiRequest(endpoint, options, "authenticated");

export const publicRequest = (endpoint, options = {}) =>
  apiRequest(endpoint, options, "public");
