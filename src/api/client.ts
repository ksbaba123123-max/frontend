/**
 * Centralized HTTP client for /api/v1.
 * Attaches JWT Bearer token from localStorage when present.
 */

import type { ApiError, ApiSuccess } from "./types";

const TOKEN_KEY = "rb_auth_token";
const USER_KEY = "rb_auth_user";

export const getApiBaseUrl = (): string => {
  const fromEnv = import.meta.env.VITE_API_BASE_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  return "/api/v1";
};

export function getToken(): string | null {
  try {
    const current = localStorage.getItem(TOKEN_KEY);
    if (current) return current;
    // Migrate legacy key used by older AuthModal fetches
    const legacy = localStorage.getItem("token");
    if (legacy) {
      localStorage.setItem(TOKEN_KEY, legacy);
      localStorage.removeItem("token");
      return legacy;
    }
    return null;
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.removeItem("token");
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem("token");
    }
  } catch {
    /* ignore */
  }
}

export function getStoredUser<T = unknown>(): T | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user: unknown | null): void {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch {
    /* ignore */
  }
}

export function clearAuth(): void {
  setToken(null);
  setStoredUser(null);
}

export class ApiClientError extends Error {
  status: number;
  payload: ApiError | null;

  constructor(message: string, status: number, payload: ApiError | null = null) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.payload = payload;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  auth?: boolean;
  query?: Record<string, string | number | boolean | undefined | null>;
};

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const base = getApiBaseUrl();
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${base}${normalized}`, window.location.origin);

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value === undefined || value === null || value === "") return;
      url.searchParams.set(key, String(value));
    });
  }

  // Return path+search when using relative base (Vite proxy)
  if (base.startsWith("/")) {
    return `${url.pathname}${url.search}`;
  }
  return url.toString();
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiSuccess<T>["data"]> {
  const { body, auth = true, query, headers, ...rest } = options;
  const finalHeaders = new Headers(headers || {});

  if (body !== undefined && !finalHeaders.has("Content-Type")) {
    finalHeaders.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = getToken();
    if (token) finalHeaders.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(buildUrl(path, query), {
    ...rest,
    headers: finalHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let json: ApiSuccess<T> | ApiError | null = null;
  try {
    json = (await response.json()) as ApiSuccess<T> | ApiError;
  } catch {
    json = null;
  }

  if (!response.ok || !json || json.success === false) {
    const message =
      (json && "message" in json && json.message) ||
      `Request failed with status ${response.status}`;

    if (response.status === 401) {
      clearAuth();
    }

    throw new ApiClientError(
      message,
      response.status,
      json && json.success === false ? json : null
    );
  }

  return json.data;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "GET" }),

  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "POST", body }),

  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "PUT", body }),

  delete: <T>(path: string, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};
