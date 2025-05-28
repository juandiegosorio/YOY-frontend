// Alternative implementation using Axios interceptors for automatic token expiration handling
import axios, { AxiosResponse, AxiosError } from 'axios';

// API configuration
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Create axios instance with base configuration
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token expiration
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    // Return successful responses as-is
    return response;
  },
  (error: AxiosError) => {
    // Check if the error is due to token expiration (401 or 403)
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      console.log('🔒 Token expired, clearing storage and redirecting to login...');
      
      // Clear all auth data from localStorage
      localStorage.removeItem('access_token');
      localStorage.removeItem('auth_user');
      localStorage.removeItem('google_access_token');
      localStorage.removeItem('user_picture');
      localStorage.removeItem('user_name');
      
      // Show notification about token expiration
      if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
        // Only show toast if not already on login page
        setTimeout(() => {
          import('sonner').then(({ toast }) => {
            toast.error('Sesión expirada', {
              description: 'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.',
              duration: 5000,
            });
          });
        }, 100);
      }
      
      // Redirect to login page
      window.location.href = '/login';
      
      return Promise.reject(new Error('Token expired. Redirecting to login...'));
    }
    
    // For other errors, reject normally
    return Promise.reject(error);
  }
);

// Convenience methods that return response.data directly
export const axiosGet = async <T = unknown>(endpoint: string): Promise<T> => {
  const response = await apiClient.get<T>(endpoint);
  return response.data;
};

export const axiosPost = async <T = unknown>(endpoint: string, data?: unknown): Promise<T> => {
  const response = await apiClient.post<T>(endpoint, data);
  return response.data;
};

export const axiosPut = async <T = unknown>(endpoint: string, data?: unknown): Promise<T> => {
  const response = await apiClient.put<T>(endpoint, data);
  return response.data;
};

export const axiosDelete = async <T = unknown>(endpoint: string): Promise<T> => {
  const response = await apiClient.delete<T>(endpoint);
  return response.data;
};

// Export the axios instance for advanced usage
export default apiClient;

// Usage example:
/*
// Import the methods:
import { axiosGet, axiosPost, axiosPut, axiosDelete } from '@/lib/axios-api';

// Use in components:
const exercises = await axiosGet<Exercise[]>('ejercicios/');
const newExercise = await axiosPost<Exercise>('ejercicios/', exerciseData);
const updatedExercise = await axiosPut<Exercise>(`ejercicios/${id}`, updateData);
await axiosDelete(`ejercicios/${id}`);
*/
