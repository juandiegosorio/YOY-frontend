// Session Type Management
export interface CampoSesion {
  nombre: string;
  tipo: 'text' | 'textarea' | 'number' | 'select' | 'checkbox';
  requerido: boolean;
  opciones?: string[];
  placeholder?: string;
}

export interface TipoSesion {
  id: string;
  nombre: string;
  descripcion?: string;
  terapeuta_id: string;
  campos: CampoSesion[];
  activo: boolean;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

// Session Management
export interface Session {
  id: string; // Changed to UUID
  tipo_sesion_id: string; // Required field - foreign key to tipo_sesion table
  tipo_sesion_data?: TipoSesion; // Populated session type data
  paciente_id: string;
  terapeuta_id: string;
  fecha: string;
  numero_sesion?: number; // Now optional - assigned by database
  created_at: string;
  video_url?: string;
  transcripcion?: string;
  num_voces?: number;
  analisis_ia?: string;
  analisis_ia_paciente?: string;
  duracion_minutos?: number;
  
  // Dynamic fields for custom session types
  campos_datos?: Record<string, any>;
  
  // Legacy fields for backward compatibility
  notas?: string;
  temas_importantes?: string;
  intencion?: string;
  observaciones?: string;
}

export interface SessionCreate {
  tipo_sesion_id: string; // Required field - foreign key to tipo_sesion table
  paciente_id: string;
  terapeuta_id: string;
  fecha: string;
  numero_sesion?: number; // Now optional - assigned by database
  video_url?: string;
  transcripcion?: string;
  num_voces?: number;
  analisis_ia?: string; // AI-generated session analysis
  analisis_ia_paciente?: string; // Patient-friendly version of AI analysis
  duracion_minutos?: number;
  
  // Dynamic fields for custom session types
  campos_datos?: Record<string, any>;
  
  // Legacy fields for backward compatibility
  notas?: string;
  temas_importantes?: string;
  intencion?: string;
  observaciones?: string;
}

// Available session type for UI selection
export interface SessionTypeOption {
  value: string;
  label: string;
  isCustom?: boolean;
  tipoSesion?: TipoSesion;
} 