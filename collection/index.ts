import axios, { AxiosError } from "axios";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export const TOKEN_KEY = "pressmoni_gwy-token";
export const USER_KEY = "pressmoni_user_gwy";
export const LOGIN_ROUTE = "/";

// Shape every backend response follows
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
}

// Save the session after a successful login
export function saveSession(token: string, user: unknown) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

// Wipe the saved session
export function clearSession() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

// Retrieve the saved user session
export function getUserSession<T = unknown>(): T | null {
  if (typeof window === "undefined") return null;
  const user = sessionStorage.getItem(USER_KEY);
  if (!user) return null;
  try {
    return JSON.parse(user) as T;
  } catch {
    return null;
  }
}

// Pull the backend's `message` out of any failed request
export function getErrorMessage(error: unknown): string {
  const err = error as AxiosError<{ message?: string | string[] }>;
  const msg = err?.response?.data?.message;
  if (Array.isArray(msg)) {
    return msg.join(", ");
  }
  if (typeof msg === "string") {
    return msg;
  }
  return (
    err?.request && !err?.response
      ? "Network error. Please check your connection."
      : "Something went wrong. Please try again."
  );
}

// Axios instance with auth (token is attached automatically)
export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Axios instance without auth (e.g. promo codes getAll)
export const apiNoAuth = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach the token from sessionStorage to every request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Auto logout: if the token is expired/invalid (401), clear it and go to login.
// Only fires when a token exists, so a wrong-password 401 on the login
// request itself never triggers a redirect.
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (
      typeof window !== "undefined" &&
      error.response?.status === 401 &&
      sessionStorage.getItem(TOKEN_KEY)
    ) {
      clearSession();
      if (window.location.pathname !== LOGIN_ROUTE) {
        window.location.href = LOGIN_ROUTE;
      }
    }
    return Promise.reject(error);
  }
);
