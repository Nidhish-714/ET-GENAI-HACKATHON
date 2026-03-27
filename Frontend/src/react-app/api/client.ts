import axios, { AxiosError, AxiosInstance, AxiosRequestConfig } from "axios";
import toast from "react-hot-toast";

export class ApiError extends Error {
  status: number;
  field_errors?: Record<string, string[]>;

  constructor(status: number, message: string, field_errors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.field_errors = field_errors;
  }
}

const api: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000",
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("auth_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; field_errors?: Record<string, string[]> }>) => {
    const status = error.response?.status ?? 500;
    const message = error.response?.data?.message || error.message || "Unexpected API error";
    const fieldErrors = error.response?.data?.field_errors;

    if (status === 401) {
      localStorage.removeItem("auth_token");
      window.location.href = "/login";
    }

    if (status >= 500) {
      toast.error("Server error. Please try again shortly.");
    }

    return Promise.reject(new ApiError(status, message, fieldErrors));
  }
);

async function request<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await api.request<T>(config);
  return response.data;
}

export const get = <T>(url: string, config?: AxiosRequestConfig) => request<T>({ ...config, method: "GET", url });
export const post = <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
  request<T>({ ...config, method: "POST", url, data });
export const put = <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
  request<T>({ ...config, method: "PUT", url, data });
export const del = <T>(url: string, config?: AxiosRequestConfig) => request<T>({ ...config, method: "DELETE", url });

export default api;
