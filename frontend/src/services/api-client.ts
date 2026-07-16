import axios from "axios";

export const API_BASE_URL = "http://localhost:8000/api/v1";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Crucial for parsing HttpOnly refresh cookies
  headers: {
    "Content-Type": "application/json",
  },
});

// Outbound request interceptor for injection of access tokens
apiClient.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("nova_access_token");
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle session timeouts and trigger refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // Check if unauthorized and request was not already a retry
    if (
      error.response &&
      error.response.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url.includes("/auth/login") &&
      !originalRequest.url.includes("/auth/refresh")
    ) {
      originalRequest._retry = true;
      
      try {
        // Run token refresh operation
        const refreshResponse = await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        );
        
        if (refreshResponse.status === 200 && refreshResponse.data.access_token) {
          const newToken = refreshResponse.data.access_token;
          localStorage.setItem("nova_access_token", newToken);
          
          // Retry original request with new access token
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return apiClient(originalRequest);
        }
      } catch (refreshError) {
        // Redirection client cleanup if refresh fails
        if (typeof window !== "undefined") {
          localStorage.removeItem("nova_access_token");
          localStorage.removeItem("nova_user_role");
          localStorage.removeItem("nova_user_name");
          localStorage.removeItem("nova_user_email");
          window.location.href = "/login";
        }
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
