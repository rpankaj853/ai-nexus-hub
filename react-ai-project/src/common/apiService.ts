import axios from "axios";
import type { AxiosRequestConfig, AxiosResponse } from "axios";

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

const client = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
});

export const TOKEN_KEYS = {
  access: "access_token",
  refresh: "refresh_token",
} as const;

export function clearSessionAndRedirect() {
  localStorage.clear();
  window.location.replace("/login");
}

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEYS.access);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error?.response?.status;
    const data = error?.response?.data ?? {};
    const msg: string = data.message ?? data.detail ?? "";
    // Only force-logout when a token already exists and the server rejects it
    const hasToken = !!localStorage.getItem(TOKEN_KEYS.access);
    if (hasToken && (status === 401 || msg === "Invalid access token")) {
      clearSessionAndRedirect();
    }
    return Promise.reject(error);
  }
);

interface ApiResponse<R> {
  status: "success" | "error";
  message: string;
  data: R;
}

export interface ApiOptions<P = unknown, B = unknown> {
  endpoint: string;
  params?: P;          // query params  (?key=value)
  payload?: B;         // request body  (POST / PUT / PATCH)
  config?: AxiosRequestConfig;
}

async function request<R, P = unknown, B = unknown>(
  method: "get" | "post" | "put" | "patch" | "delete",
  { endpoint, params, payload, config }: ApiOptions<P, B>
): Promise<R> {
  const response: AxiosResponse<ApiResponse<R>> = await client.request({
    method,
    url: endpoint,
    params,
    data: payload,
    ...config,
  });
  return response.data.data;
}

export const apiService = {
  get: <R, P = unknown>(options: Omit<ApiOptions<P>, "payload">) =>
    request<R, P>("get", options),

  post: <R, B = unknown>(options: Omit<ApiOptions<unknown, B>, "params">) =>
    request<R, unknown, B>("post", options),

  put: <R, B = unknown>(options: Omit<ApiOptions<unknown, B>, "params">) =>
    request<R, unknown, B>("put", options),

  patch: <R, B = unknown>(options: Omit<ApiOptions<unknown, B>, "params">) =>
    request<R, unknown, B>("patch", options),

  delete: <R, P = unknown>(options: Omit<ApiOptions<P>, "payload">) =>
    request<R, P>("delete", options),
};
