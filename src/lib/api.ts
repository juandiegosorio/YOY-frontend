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

// ======================================
// SESSION DRAFT TYPES & API FUNCTIONS
// ======================================

export interface DatosSesionBorrador {
  titulo: string;
  descripcion?: string;
  tipo_sesion_id: string;
  fecha: string;
  numero_sesion?: number; // Now optional - assigned by database
  num_voces?: number;
  notas?: string;
  temas_importantes?: string;
  intencion?: string;
  observaciones?: string;
  campos_datos?: Record<string, any>;
}

export interface ArchivoVideoInfo {
  video_url?: string;
  upload_progress?: number;
  upload_url?: string;
  total_bytes?: number;
  uploaded_bytes?: number;
  estado_upload?: 'iniciando' | 'subiendo' | 'completado' | 'fallido' | 'borrador';
  file_key?: string;  // S3 file key (changed from file_id)
  file_name?: string;
  transcript?: string;  // Generated transcript
  script_text?: string;  // Formatted script with speaker diarization
  analisis_ia?: string;  // AI-generated analysis
}

export interface SesionBorradorCreate {
  paciente_id: string;
  datos_sesion: DatosSesionBorrador;
  archivo_video_info?: ArchivoVideoInfo;
}

export interface SesionBorradorUpdate {
  datos_sesion: DatosSesionBorrador;
  archivo_video_info?: ArchivoVideoInfo;
}

export interface ProgresoResponse {
  draft_id: string;
  estado: EstadoBorradorSesion;
  progreso: number;
  mensaje_error?: string;
  trabajo_actual?: string;
  archivo_video_info?: ArchivoVideoInfo;
  // Flattened fields for form population
  titulo?: string;
  descripcion?: string;
  tipo_sesion_id?: string;
  fecha?: string;
  numero_sesion?: number;
  num_voces?: number;
  notas?: string;
  temas_importantes?: string;
  intencion?: string;
  observaciones?: string;
  campos_datos?: Record<string, any>;
  created_at?: string;
  transcripcion?: string;
  analisis_ia?: string;
  analisis_ia_paciente?: string;
}

export interface BorradorListResponse {
  borradores: ProgresoResponse[];
  total: number;
}

export type EstadoBorradorSesion = 
  | "borrador"
  | "procesando"
  | "subiendo_video"
  | "transcribiendo"
  | "guardando"
  | "completado"
  | "fallido"
  | "cancelado";

// Session Draft API Functions
export const createSessionDraft = async (draftData: SesionBorradorCreate): Promise<ProgresoResponse> => {
  return apiPost<ProgresoResponse>('/sesiones-asincronas/drafts', draftData);
};

export const updateSessionDraft = async (draftId: string, draftData: SesionBorradorUpdate): Promise<ProgresoResponse> => {
  return apiPut<ProgresoResponse>(`/sesiones-asincronas/drafts/${draftId}`, draftData);
};

export const getPatientDrafts = async (patientId: string): Promise<BorradorListResponse> => {
  return apiGet<BorradorListResponse>(`/sesiones-asincronas/drafts/paciente/${patientId}`);
};

export const getProcessingProgress = async (draftId: string): Promise<ProgresoResponse> => {
  return apiGet<ProgresoResponse>(`/sesiones-asincronas/progress/${draftId}`);
};

export const cancelSessionDraft = async (draftId: string, preserveVideo: boolean = false): Promise<{ message: string }> => {
  const queryParams = preserveVideo ? `?preserve_video=true` : '';
  return apiDelete<{ message: string }>(`/sesiones-asincronas/drafts/${draftId}${queryParams}`);
};

export const startAsyncProcessing = async (draftId: string, file: File): Promise<{ message: string }> => {
  return apiPost<{ message: string }>(`/sesiones-asincronas/start-processing/${draftId}`, { file });
};

export const getResumeUploadInfo = async (draftId: string): Promise<{
  draft_id: string;
  can_resume: boolean;
  upload_url?: string;
  uploaded_bytes: number;
  total_bytes: number;
  estado_upload: string;
}> => {
  return apiGet(`/sesiones-asincronas/drafts/${draftId}/resume-upload`);
};

// Helper functions for draft status management
export const getProgressStatusMessage = (estado: EstadoBorradorSesion, progreso: number): string => {
  switch (estado) {
    case 'borrador':
      return 'Borrador guardado';
    case 'procesando':
      return 'Iniciando procesamiento...';
    case 'subiendo_video':
      return 'Subiendo video a Google Drive...';
    case 'transcribiendo':
      return 'Generando transcripción...';
    case 'guardando':
      return 'Guardando sesión...';
    case 'completado':
      return 'Procesamiento completado';
    case 'fallido':
      return 'Error en el procesamiento';
    case 'cancelado':
      return 'Procesamiento cancelado';
    default:
      return `Procesando... ${progreso}%`;
  }
};

export const getProgressColorClass = (estado: EstadoBorradorSesion): string => {
  switch (estado) {
    case 'completado':
      return 'text-green-600';
    case 'fallido':
      return 'text-red-600';
    case 'cancelado':
      return 'text-gray-600';
    default:
      return 'text-blue-600';
  }
};
