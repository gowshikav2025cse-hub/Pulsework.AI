
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("pw_token");
  const isPublicAuthRoute = config.url?.startsWith("/auth/");

  if (token && !isPublicAuthRoute) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (config.headers?.delete) {
    config.headers.delete("Authorization");
  } else if (config.headers) {
    delete config.headers.Authorization;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("pw_user");
      localStorage.removeItem("pw_token");
      window.dispatchEvent(new Event("pulseworks:auth-expired"));
    }

    return Promise.reject(error);
  }
);

export default api;
