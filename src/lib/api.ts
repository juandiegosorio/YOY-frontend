// API configuration
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Helper function to create authenticated headers
export const createAuthHeaders = (token?: string) => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  return headers;
};

// Enhanced fetch wrapper that handles token expiration automatically
export const apiRequest = async (url: string, options: RequestInit = {}): Promise<Response> => {
  const token = localStorage.getItem('access_token');
    // Create headers with auth token - properly typed to avoid TypeScript errors
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });    // Check if token is expired (401 or 403 status)
    if (response.status === 401 || response.status === 403) {
      console.log('🔒 Token expired, clearing storage and redirecting to login...');
      
      // Clear all auth data from localStorage
      localStorage.removeItem('access_token');
      localStorage.removeItem('auth_user');
      localStorage.removeItem('google_access_token');
      localStorage.removeItem('user_picture');
      localStorage.removeItem('user_name');
      
      // Show notification about token expiration only once
      if (!window.location.pathname.includes('/login') && !sessionStorage.getItem('tokenExpiredShown')) {
        sessionStorage.setItem('tokenExpiredShown', 'true');
        setTimeout(() => {
          import('sonner').then(({ toast }) => {
            toast.error('Sesión expirada', {
              description: 'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.',
              duration: 5000,
            });
          });
        }, 100);
      }
      
      // Redirect to login page only if not already there
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
      
      throw new Error('Token expired. User needs to log in again.');
    }

    return response;
  } catch (error) {
    // If it's a network error or other non-auth error, throw it normally
    if (error instanceof Error && error.message.includes('Token expired')) {
      throw error;
    }
    
    // For other fetch errors, check if it might be a network issue
    console.error('API Request Error:', error);
    throw error;
  }
};

// Convenience method for GET requests that returns parsed JSON
export const apiGet = async <T = unknown>(endpoint: string): Promise<T> => {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  const response = await apiRequest(url, { method: 'GET' });
  return response.json() as Promise<T>;
};

// Convenience method for POST requests that returns parsed JSON
export const apiPost = async <T = unknown>(endpoint: string, data?: unknown): Promise<T> => {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  const response = await apiRequest(url, {
    method: 'POST',
    body: data ? JSON.stringify(data) : undefined,
  });
  return response.json() as Promise<T>;
};

// Convenience method for PUT requests that returns parsed JSON
export const apiPut = async <T = unknown>(endpoint: string, data?: unknown): Promise<T> => {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  const response = await apiRequest(url, {
    method: 'PUT',
    body: data ? JSON.stringify(data) : undefined,
  });
  return response.json() as Promise<T>;
};

// Convenience method for DELETE requests that returns parsed JSON
export const apiDelete = async <T = unknown>(endpoint: string): Promise<T> => {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  const response = await apiRequest(url, { method: 'DELETE' });
  return response.json() as Promise<T>;
};

// Helper function to format date for API
export const formatDateForAPI = (dateString: string): string => {
  console.log('formatDateForAPI input:', dateString);
  
  // If the date is already in YYYY-MM-DD format from date input
  if (dateString.includes('T')) {
    // Already in ISO format
    console.log('formatDateForAPI output (already ISO):', dateString);
    return dateString;
  }
  
  // Convert YYYY-MM-DD to ISO string (keeping the date as provided, adding midnight UTC time)
  const date = new Date(dateString + 'T00:00:00.000Z');
  const isoString = date.toISOString();
  console.log('formatDateForAPI output (converted):', isoString);
  return isoString;
};
