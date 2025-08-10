export interface Patient {
  id: string;
  nombre: string;
  apellido: string;
  edad: number | null;
  estado_civil: string | null;
  profesion_ocupacion: string | null;
  nivel_escolaridad: string | null;
  ha_hecho_terapia: boolean | null;
  ha_hecho_psicodelicos: boolean | null;
  ha_hecho_constelaciones: boolean | null;
  propuesta_terapia: string | null;
  whatsapp_mensajeria_consentimiento?: boolean | null;
  tipo_servicio: "psicoterapia" | "psicodelicos" | "ambos" | null;
  fecha_creacion: string;
  terapeuta_id: string;
}

// For frontend use where ID is string
export interface PatientFrontend extends Omit<Patient, 'id' | 'terapeuta_id'> {
  id: string;
  terapeuta_id?: string;
}

// Unified patient interface combining user and patient data
export interface UnifiedPatient {
  // Patient record info
  id: string; // paciente.id
  fecha_creacion: string;
  
  // User info
  user_id: string;
  email: string;
  
  // Personal information from users table
  nombre: string;
  apellido: string;
  edad: number | null;
  estado_civil: string | null;
  profesion_ocupacion: string | null;
  nivel_escolaridad: string | null;
  ha_hecho_terapia: boolean | null;
  ha_hecho_psicodelicos: boolean | null;
  ha_hecho_constelaciones: boolean | null;
  propuesta_terapia: string | null;
  tipo_servicio: "psicoterapia" | "psicodelicos" | "ambos" | null;
  telefono_paciente: string | null;
  
  // Personal information from paciente table
  telefono: string | null;
  whatsapp_mensajeria_consentimiento?: boolean | null;
  fecha_nacimiento: string | null;
  
  // Therapy-specific information from paciente table
  fecha_ingreso: string | null;
  estado_terapia: string | null;
  notas_terapeuticas: string | null;
  objetivos_terapia: string | null;
  plan_tratamiento: string | null;
  total_sesiones: number;
  total_tiempo_minutos: number;
  ultima_sesion: string | null;
  proxima_cita: string | null;
}

// For creating new unified patients
export interface CreateUnifiedPatientRequest {
  // Required fields
  email: string; // Will be used for patient login
  telefono_paciente: string; // Required phone number
  
  // Patient personal information
  nombre: string;
  apellido: string;
  edad: number | null;
  estado_civil: string | null;
  profesion_ocupacion: string | null;
  nivel_escolaridad: string | null;
  ha_hecho_terapia: boolean | null;
  ha_hecho_psicodelicos: boolean | null;
  ha_hecho_constelaciones: boolean | null;
  propuesta_terapia: string | null;
  tipo_servicio: string | null;
  telefono: string | null;
  whatsapp_mensajeria_consentimiento?: boolean; // send false if unchecked
  fecha_nacimiento: string | null;
  
  // Therapy-specific information
  fecha_ingreso?: string | null;
  estado_terapia?: string;
  notas_terapeuticas?: string | null;
  objetivos_terapia?: string | null;
  plan_tratamiento?: string | null;
}

// Response from patient creation
export interface PatientCreationResponse {
  patient_id: string;
  user_id: string;
  email: string;
  temporary_password: string;
  message: string;
}

// Legacy interfaces for backward compatibility
// For creating new patients (without ID and automatic fields)
export interface CreatePatientRequest extends Omit<Patient, 'id' | 'fecha_creacion' | 'terapeuta_id' | 'tipo_servicio'> {
  // tipo_servicio removed - will be derived from sessions
}

export interface Invitation {
  id: string;
  email: string;
  status: 'pending' | 'accepted' | 'expired' | 'cancelled';
  created_at: string;
  expires_at: string;
  used_at?: string;
}

export interface InvitationCreate {
  email: string;
}

export interface InvitationResponse {
  id: string;
  email: string;
  status: string;
  created_at: string;
  expires_at: string;
  message: string;
}

export interface ValidateInvitationResponse {
  valid: boolean;
  email: string;
  therapist_name: string;
  message: string;
}
