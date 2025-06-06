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
  tipo_servicio: "psicoterapia" | "psicodelicos" | "ambos" | null;
  fecha_creacion: string;
  terapeuta_id: string;
}

// For frontend use where ID is string
export interface PatientFrontend extends Omit<Patient, 'id' | 'terapeuta_id'> {
  id: string;
  terapeuta_id?: string;
}

// For creating new patients (without ID and automatic fields)
export interface CreatePatientRequest extends Omit<Patient, 'id' | 'fecha_creacion' | 'terapeuta_id' | 'tipo_servicio'> {
  // tipo_servicio removed - will be derived from sessions
}
