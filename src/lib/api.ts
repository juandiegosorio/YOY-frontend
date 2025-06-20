// API configuration
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Enhanced transcription types
export interface WordDetail {
  text: string;
  type: string;
  logprob?: number;
  start: number;
  end: number;
  speaker_id?: string;
}

export interface ElevenLabsResponse {
  language_code: string;
  language_probability: number;
  text: string;
  words: WordDetail[];
}

export interface ScriptSegment {
  speaker_id: string;
  speaker_label: string;
  start_time: string;
  end_time: string;
  text: string;
}

export interface EnhancedTranscriptionResponse {
  transcript: string;
  script_text: string;
  script_segments: ScriptSegment[];
  video_url: string;
  status: string;
  processing_time?: number;
  language_code?: string;
  language_probability?: number;
}

// Enhanced helper function to create headers with all necessary headers
export const createApiHeaders = (includeContentType: boolean = true, token?: string): Record<string, string> => {
  const headers: Record<string, string> = {};
  
  // Add Content-Type for JSON requests (not for FormData)
  if (includeContentType) {
    headers['Content-Type'] = 'application/json';
  }
  
  // Add ngrok header if using ngrok
  if (API_BASE_URL.includes('ngrok')) {
    headers['ngrok-skip-browser-warning'] = 'true';
  }
  
  // Add auth token
  const authToken = token || localStorage.getItem('access_token');
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  
  return headers;
};

// Keep the old function for backward compatibility
export const createAuthHeaders = (token?: string) => {
  return createApiHeaders(true, token);
};

// Helper for direct fetch calls in auth pages (no auth token)
export const createAuthFetchHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  
  // Add ngrok header if using ngrok
  if (API_BASE_URL.includes('ngrok')) {
    headers['ngrok-skip-browser-warning'] = 'true';
  }
  
  return headers;
};

// Enhanced fetch wrapper that handles token expiration automatically
export const apiRequest = async (url: string, options: RequestInit = {}): Promise<Response> => {
  // Use the centralized header creation function
  const headers: Record<string, string> = {
    ...createApiHeaders(true), // Include Content-Type and all other headers
    ...(options.headers as Record<string, string>), // Allow override
  };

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
  
  if (!response.ok) {
    let errorMessage = `HTTP error! status: ${response.status}`;
    try {
      const errorData = await response.json();
      if (errorData.detail) {
        errorMessage = errorData.detail;
      }
    } catch (e) {
      // If response is not JSON, use status text
      errorMessage = response.statusText || errorMessage;
    }
    throw new Error(errorMessage);
  }
  
  return response.json() as Promise<T>;
};

// Convenience method for POST requests that returns parsed JSON
export const apiPost = async <T = unknown>(endpoint: string, data?: unknown): Promise<T> => {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  const response = await apiRequest(url, {
    method: 'POST',
    body: data ? JSON.stringify(data) : undefined,
  });
  
  if (!response.ok) {
    let errorMessage = `HTTP error! status: ${response.status}`;
    try {
      const errorData = await response.json();
      if (errorData.detail) {
        errorMessage = errorData.detail;
      }
    } catch (e) {
      errorMessage = response.statusText || errorMessage;
    }
    throw new Error(errorMessage);
  }
  
  return response.json() as Promise<T>;
};

// Convenience method for PUT requests that returns parsed JSON
export const apiPut = async <T = unknown>(endpoint: string, data?: unknown): Promise<T> => {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  const response = await apiRequest(url, {
    method: 'PUT',
    body: data ? JSON.stringify(data) : undefined,
  });
  
  if (!response.ok) {
    let errorMessage = `HTTP error! status: ${response.status}`;
    try {
      const errorData = await response.json();
      if (errorData.detail) {
        errorMessage = errorData.detail;
      }
    } catch (e) {
      errorMessage = response.statusText || errorMessage;
    }
    throw new Error(errorMessage);
  }
  
  return response.json() as Promise<T>;
};

// Convenience method for PATCH requests that returns parsed JSON
export const apiPatch = async <T = unknown>(endpoint: string, data?: unknown): Promise<T> => {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  const response = await apiRequest(url, {
    method: 'PATCH',
    body: data ? JSON.stringify(data) : undefined,
  });
  
  if (!response.ok) {
    let errorMessage = `HTTP error! status: ${response.status}`;
    try {
      const errorData = await response.json();
      if (errorData.detail) {
        errorMessage = errorData.detail;
      }
    } catch (e) {
      errorMessage = response.statusText || errorMessage;
    }
    throw new Error(errorMessage);
  }
  
  return response.json() as Promise<T>;
};

// Convenience method for DELETE requests that returns parsed JSON
export const apiDelete = async <T = unknown>(endpoint: string): Promise<T> => {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  const response = await apiRequest(url, { method: 'DELETE' });
  
  if (!response.ok) {
    let errorMessage = `HTTP error! status: ${response.status}`;
    try {
      const errorData = await response.json();
      if (errorData.detail) {
        errorMessage = errorData.detail;
      }
    } catch (e) {
      errorMessage = response.statusText || errorMessage;
    }
    throw new Error(errorMessage);
  }
  
  return response.json() as Promise<T>;
};

// Convenience method for file uploads using FormData
export const apiUploadFile = async <T = unknown>(endpoint: string, formData: FormData): Promise<T> => {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  
  // Use centralized header creation (without Content-Type for FormData)
  const headers = createApiHeaders(false); // false = don't include Content-Type

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: formData,
    });

    // Handle token expiration the same way as other requests
    if (response.status === 401 || response.status === 403) {
      console.log('🔒 Token expired, clearing storage and redirecting to login...');
      
      localStorage.removeItem('access_token');
      localStorage.removeItem('auth_user');
      localStorage.removeItem('google_access_token');
      localStorage.removeItem('user_picture');
      localStorage.removeItem('user_name');
      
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
      
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
      
      throw new Error('Token expired. User needs to log in again.');
    }

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json() as Promise<T>;
  } catch (error) {
    console.error('File Upload Error:', error);
    throw error;
  }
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
