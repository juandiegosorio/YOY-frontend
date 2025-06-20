export interface ExerciseCompletionUpdate {
  completado: boolean;
  notas_paciente?: string;
}

export interface PatientExerciseWithCompletion {
  id: number;
  titulo: string;
  descripcion?: string;
  categoria?: string;
  archivo_url?: string;
  fecha_creacion: string;
  asignado_en: string;
  completado: boolean;
  fecha_completado?: string;
  notas_paciente?: string;
}

export interface UnifiedExercise {
  id: number;
  titulo: string;
  descripcion?: string;
  categoria?: string;
  archivo_url?: string;
  completado: boolean;
  fecha_completado?: string;
  notas_paciente?: string;
  fecha_creacion: string;
  asignado_en: string;
  source: 'individual' | 'module';
  moduleId?: number;
  moduleName?: string;
  moduleOrder?: number;
}

export interface ModuleExercise {
  id: number;
  titulo: string;
  descripcion?: string;
  categoria?: string;
  archivo_url?: string;
  orden?: number;
  completado: boolean;
  fecha_completado?: string;
  notas_paciente?: string;
  asignado: boolean;
}

export interface ModuleProgress {
  modulo_id: number;
  modulo_titulo: string;
  total_ejercicios: number;
  ejercicios_completados: number;
  porcentaje_progreso: number;
  ejercicios?: ModuleExercise[];
}

export interface PatientProgress {
  total_ejercicios_asignados: number;
  total_ejercicios_completados: number;
  porcentaje_total: number;
  modulos_progreso: ModuleProgress[];
} 