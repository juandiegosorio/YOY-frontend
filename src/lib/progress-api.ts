import { apiGet, apiPatch } from './api';
import { 
  ExerciseCompletionUpdate, 
  PatientExerciseWithCompletion, 
  UnifiedExercise,
  ModuleProgress, 
  PatientProgress 
} from '@/types/progress';

// Exercise completion API functions
export const markExerciseCompleted = async (
  pacienteId: string, 
  ejercicioId: number, 
  data: ExerciseCompletionUpdate
): Promise<PatientExerciseWithCompletion> => {
  return apiPatch(`/paciente-ejercicios/pacientes/${pacienteId}/ejercicios/${ejercicioId}/completar`, data);
};

export const unmarkExerciseCompleted = async (
  pacienteId: string, 
  ejercicioId: number
): Promise<PatientExerciseWithCompletion> => {
  return apiPatch(`/paciente-ejercicios/pacientes/${pacienteId}/ejercicios/${ejercicioId}/desmarcar`);
};

export const getPatientExerciseProgress = async (
  pacienteId: string
): Promise<PatientExerciseWithCompletion[]> => {
  return apiGet(`/paciente-ejercicios/pacientes/${pacienteId}/ejercicios/progreso`);
};

export const getUnifiedPatientExercises = async (
  pacienteId: string
): Promise<UnifiedExercise[]> => {
  const url = `/paciente-ejercicios/pacientes/${pacienteId}/ejercicios/unified`;
  
  try {
    const result = await apiGet<UnifiedExercise[]>(url);
    return result;
  } catch (error) {
    console.error('API call failed:', error);
    throw error;
  }
};

export const getModuleProgress = async (
  pacienteId: string, 
  moduloId: number
): Promise<ModuleProgress> => {
  return apiGet(`/paciente-ejercicios/pacientes/${pacienteId}/modulos/${moduloId}/progreso`);
};

export const getAllModuleProgress = async (
  pacienteId: string
): Promise<PatientProgress> => {
  return apiGet(`/paciente-ejercicios/pacientes/${pacienteId}/modulos/progreso`);
};

// Helper function to toggle exercise completion
export const toggleExerciseCompletion = async (
  pacienteId: string,
  ejercicioId: number,
  completed: boolean,
  notas?: string
): Promise<PatientExerciseWithCompletion> => {
  if (completed) {
    return markExerciseCompleted(pacienteId, ejercicioId, { 
      completado: true, 
      notas_paciente: notas 
    });
  } else {
    return unmarkExerciseCompleted(pacienteId, ejercicioId);
  }
}; 