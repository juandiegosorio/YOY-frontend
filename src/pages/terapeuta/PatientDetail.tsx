import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  ArrowLeft, 
  Calendar, 
  FileText, 
  Brain, 
  Leaf, 
  Plus,
  Clock,
  Users,
  Save,
  Loader2,
  Trash2,
  BookOpen,
  ExternalLink,
  Video,
  Dumbbell,
  Settings,
  TrendingUp,
  BarChart3,
  CheckCircle,
  XCircle,
  Filter,
  X,
  Edit,
  User,
  Menu
} from 'lucide-react';
import { 
  apiGet, apiPost, apiDelete, apiPut, formatDateForAPI, ScriptSegment,
  // Async session processing imports
  SesionBorradorCreate, ProgresoResponse, BorradorListResponse, EstadoBorradorSesion,
  createSessionDraft, getPatientDrafts, getProcessingProgress, startAsyncProcessing, cancelSessionDraft,
  getProgressStatusMessage, getProgressColorClass, updateSessionDraft
} from '@/lib/api';
import { toast } from 'sonner';
import { UnifiedPatient } from '@/types/patient';
import { Session, SessionCreate, TipoSesion, SessionTypeOption } from '@/types/session';
import { format } from 'date-fns';
import { useAuth } from '@/hooks/useAuth';
import VideoUpload, { VideoUploadRef } from '@/components/VideoUpload';
import ExerciseFileUpload from '@/components/ExerciseFileUpload';
import FilePreview from '@/components/FilePreview';
import AIChat from '@/components/AIChat';
import { UnifiedExercise } from '@/types/progress';
import { getUnifiedPatientExercises } from '@/lib/progress-api';
import { Progress } from '@/components/ui/progress';



interface Exercise {
  id: number;
  titulo: string;
  descripcion?: string;
  categoria?: string;
  asignado_en: string;
  paciente_id?: string; // Changed from number
  archivo_url?: string;
  terapeuta_id?: string;
}

interface PacienteEjercicio {
  paciente_id: string; // Changed from number
  ejercicio_id: number;
  asignado_en: string;
}

interface Module {
  id: number;
  titulo: string;
  descripcion?: string;
  fecha_creacion: string;
  asignado_en?: string;
  paciente_id?: string; // Changed from number
  terapeuta_id?: string;
}

interface PacienteModulo {
  paciente_id: string; // Changed from number
  modulo_id: number;
  asignado_en: string;
}

interface ModuleExercise {
  modulo_id: number;
  ejercicio_id: number;
  orden: number | null;
}

// Legacy session type for backward compatibility
type SessionType = "psicoterapia" | "psicodelica" | string;

const PatientDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  // Ref for video upload component
  const videoUploadRef = useRef<VideoUploadRef>(null);
  const [videoDurationMinutes, setVideoDurationMinutes] = useState<number | null>(null);
  
  const [patient, setPatient] = useState<UnifiedPatient | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAssignExerciseOpen, setIsAssignExerciseOpen] = useState(false);
  const [isAssignModuleOpen, setIsAssignModuleOpen] = useState(false);
  const [availableExercises, setAvailableExercises] = useState<Exercise[]>([]);
  const [availableModules, setAvailableModules] = useState<Module[]>([]);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  
  // Session type management
  const [customSessionTypes, setCustomSessionTypes] = useState<TipoSesion[]>([]);
  const [selectedSessionType, setSelectedSessionType] = useState<TipoSesion | null>(null);
  const [dynamicFieldsData, setDynamicFieldsData] = useState<Record<string, any>>({});

  // Session edit/delete state
  const [isEditSessionOpen, setIsEditSessionOpen] = useState(false);
  const [isDeleteSessionOpen, setIsDeleteSessionOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [deletingSession, setDeletingSession] = useState<Session | null>(null);
  const [isSessionActionLoading, setIsSessionActionLoading] = useState(false);

  // Exercise detail state
  const [selectedExerciseDetail, setSelectedExerciseDetail] = useState<Exercise | null>(null);
  const [isExerciseDetailOpen, setIsExerciseDetailOpen] = useState(false);
  const [isCreateExerciseOpen, setIsCreateExerciseOpen] = useState(false);
  const [newExercise, setNewExercise] = useState({
    titulo: "",
    descripcion: "",
    categoria: "",
    archivo_url: [] as string[],
  });

  // Module detail state
  const [selectedModuleDetail, setSelectedModuleDetail] = useState<Module | null>(null);
  const [isModuleDetailOpen, setIsModuleDetailOpen] = useState(false);
  const [isCreateModuleOpen, setIsCreateModuleOpen] = useState(false);
  const [isEditModuleOpen, setIsEditModuleOpen] = useState(false);
  const [newModule, setNewModule] = useState({
    titulo: "",
    descripcion: "",
  });
  const [selectedExercisesForModule, setSelectedExercisesForModule] = useState<number[]>([]);
  const [moduleExercises, setModuleExercises] = useState<ModuleExercise[]>([]);
  const [moduleExerciseDetails, setModuleExerciseDetails] = useState<Exercise[]>([]);

  // New session form state (from original NuevaSesion)
  const [sessionFormLoading, setSessionFormLoading] = useState(false);
  const [sessionType, setSessionType] = useState<SessionType>("");
  const [fecha, setFecha] = useState(format(new Date(), "yyyy-MM-dd"));


  // General session fields
  const [notas, setNotas] = useState("");
  const [temasImportantes, setTemasImportantes] = useState("");
  const [intencion, setIntencion] = useState("");
  const [observaciones, setObservaciones] = useState("");
  
  // Video upload state
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [videoFileKey, setVideoFileKey] = useState<string>("");
  const [isVideoUploading, setIsVideoUploading] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcriptPreview, setTranscriptPreview] = useState<string>("");
  const [isTranscriptLoading, setIsTranscriptLoading] = useState(false);
  const [numSpeakers, setNumSpeakers] = useState<number>(2); // Number of speakers in the video

  // Exercise assignment state
  const [selectedExercise, setSelectedExercise] = useState("");
  const [selectedModule, setSelectedModule] = useState("");

  // AI Analysis state
  const [isGeneratingAnalysis, setIsGeneratingAnalysis] = useState(false);
  const [analysisPreview, setAnalysisPreview] = useState<string>("");
  const [patientAnalysisPreview, setPatientAnalysisPreview] = useState<string>("");

  // Progress report state
  const [unifiedExercises, setUnifiedExercises] = useState<UnifiedExercise[]>([]);
  const [loadingProgress, setLoadingProgress] = useState(false);
  const [progressFilter, setProgressFilter] = useState<'all' | 'completed' | 'pending'>('all');
  const [progressSourceFilter, setProgressSourceFilter] = useState<'all' | 'individual' | 'modules'>('all');

  // Exercises tab filtering state
  const [exerciseFilter, setExerciseFilter] = useState<'all' | 'individual' | 'modules'>('all');

  // ======================================
  // ASYNCHRONOUS SESSION DRAFT STATE
  // ======================================
  const [sessionDrafts, setSessionDrafts] = useState<ProgresoResponse[]>([]);
  const [isDraftsLoading, setIsDraftsLoading] = useState(false);
  const [currentDraftId, setCurrentDraftId] = useState<string | null>(null);
  const [loadingSessionTypes, setLoadingSessionTypes] = useState(true);
  const [asyncSessionTitle, setAsyncSessionTitle] = useState('');
  const [asyncSessionDescription, setAsyncSessionDescription] = useState('');
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [lastSaveTime, setLastSaveTime] = useState<Date | null>(null);
  const [isLoadingDraft, setIsLoadingDraft] = useState(false);
  
  // Store the last saved state to compare for changes
  const lastSavedState = useRef<any>(null);
  // Derived flag: show form only when a type is chosen or a draft is active
  const isFormVisible = Boolean(sessionType) || Boolean(currentDraftId);

  // Create a memoized object representing the current form state
  const currentFormState = useMemo(() => ({
    asyncSessionTitle,
    asyncSessionDescription,
    fecha,
    numSpeakers,
    notas,
    temasImportantes,
    intencion,
    observaciones,
    dynamicFieldsData,
    videoUrl,
    videoFileKey,
    transcriptPreview,
    analysisPreview,
    patientAnalysisPreview,
    sessionType
  }), [
    asyncSessionTitle, asyncSessionDescription, fecha, numSpeakers,
    notas, temasImportantes, intencion, observaciones,
    dynamicFieldsData, videoUrl, videoFileKey, transcriptPreview, analysisPreview, patientAnalysisPreview, sessionType
  ]);

  // Optimized deep comparison function for form state objects
  const deepEqual = (obj1: any, obj2: any): boolean => {
    if (obj1 === obj2) return true;
    if (obj1 == null || obj2 == null) return false;
    if (typeof obj1 !== 'object' || typeof obj2 !== 'object') return obj1 === obj2;

    const keys1 = Object.keys(obj1);
    const keys2 = Object.keys(obj2);

    if (keys1.length !== keys2.length) return false;

    // Quick check for common form fields (optimization for our use case)
    const quickCheckFields = ['asyncSessionTitle', 'asyncSessionDescription', 'fecha', 'numSpeakers', 'notas', 'sessionType'];
    for (const field of quickCheckFields) {
      if (obj1[field] !== obj2[field]) return false;
    }

    // Full comparison for remaining fields
    for (let key of keys1) {
      if (quickCheckFields.includes(key)) continue; // Already checked
      if (!keys2.includes(key)) return false;
      if (!deepEqual(obj1[key], obj2[key])) return false;
    }

    return true;
  };

  // Map raw backend error to a concise, user-friendly message
  const toUserFriendlyTranscriptionError = (raw?: string): string => {
    if (!raw) return 'La transcripción falló. Puedes intentar nuevamente.';
    const text = String(raw);
    if (/invalid_content|corrupt|corrupted|playable\s+audio|no\s+audio|audio\s+not\s+detected/i.test(text)) {
      return 'No se detectó audio válido en el video. Asegúrate de subir un video reproducible con audio claro e inténtalo de nuevo.';
    }
    return 'La transcripción falló. Puedes intentar nuevamente.';
  };

  // Check if form state has actually changed
  const hasFormChanged = () => {
    if (!lastSavedState.current) {
      return true; // First save
    }
    return !deepEqual(currentFormState, lastSavedState.current);
  };

  // Helper function to get session type information for display
  const getSessionTypeInfo = (session: Session) => {
    // Find the session type data from our available types
    const sessionTypeData = customSessionTypes.find(type => type.id === session.tipo_sesion_id);
    
    return {
      name: sessionTypeData?.nombre || 'Tipo desconocido',
      icon: ['psicoterapia'].includes(sessionTypeData?.nombre.toLowerCase() || '') ? 'brain' : 'leaf',
      isLegacy: ['psicoterapia', 'psicodelica'].includes(sessionTypeData?.nombre.toLowerCase() || '')
    };
  };

  const handleVideoUploadStart = () => {
    setIsVideoUploading(true);
  };

  // Handler for when video upload completes (before transcription)
  const handleVideoUploaded = async (uploadedVideoUrl: string, fileKey: string) => {
    setVideoUrl(uploadedVideoUrl);
    setVideoFileKey(fileKey);
    setIsVideoUploading(false); // Enable save button immediately after upload
    
    // Save video URL to draft immediately when upload completes
    if (currentDraftId) {
      try {
        const { ResumableVideoUploadService } = await import('@/utils/resumableVideoUpload');
        await ResumableVideoUploadService.updateDraftWithVideoInfo(
          currentDraftId,
          uploadedVideoUrl,
          fileKey
        );
        // Video URL saved to draft
      } catch (error) {
        console.error('❌ Failed to save video URL to draft:', error);
        // Don't show error to user since video URL is still available in UI
      }
    }
  };

  // Start background transcription task
  const startBackgroundTranscription = async () => {
    if (!currentDraftId) {
      toast.error("No hay borrador activo para iniciar transcripción");
      return;
    }

    try {
      setIsTranscriptLoading(true);
      const response = await apiPost(`/sesiones-asincronas/start-transcription/${currentDraftId}`, {});
      
      toast.success("Transcripción iniciada en segundo plano", {
        description: "La transcripción aparecerá automáticamente cuando esté lista. Puedes guardar la sesión mientras tanto."
      });

      // Start polling for progress - SAME PATTERN AS AI ANALYSIS
      const pollTranscription = async () => {
        if (!currentDraftId) {
          setIsTranscriptLoading(false);
          return;
        }
        
        try {
          const progress: ProgresoResponse = await apiGet(`/sesiones-asincronas/progress/${currentDraftId}`);
          
          if (progress.estado === "borrador" && (progress.archivo_video_info?.script_text || progress.archivo_video_info?.transcript)) {
            // Transcription completed - update form immediately like AI analysis does
            setIsTranscriptLoading(false);
            // Prioritize script_text (with diarization) over plain transcript
            const transcriptToShow = progress.archivo_video_info.script_text || progress.archivo_video_info.transcript || '';
            setTranscriptPreview(transcriptToShow);
            
            toast.success("Transcripción completada", {
              description: "La transcripción ha sido generada y está disponible para revisión.",
              duration: 4000,
            });
          } else if (progress.estado === "fallido") {
            setIsTranscriptLoading(false);
            // Log raw error for debugging, but show a concise message to the user
            if (progress.mensaje_error) {
              console.warn('Transcription failed (raw):', progress.mensaje_error);
            }
            toast.error("Error en la transcripción", {
              description: toUserFriendlyTranscriptionError(progress.mensaje_error),
              duration: 4000,
            });
          } else {
            // Continue polling if still in progress
            setTimeout(pollTranscription, 3000);
          }
        } catch (error) {
          console.error('Error polling transcription progress:', error);
          setIsTranscriptLoading(false);
          toast.error("Error al verificar el progreso de la transcripción");
        }
      };
      
      // Start polling after a short delay
      setTimeout(pollTranscription, 2000);
      
    } catch (error) {
      console.error('Error starting background transcription:', error);
      setIsTranscriptLoading(false);
      toast.error("Error al iniciar la transcripción en segundo plano");
    }
  };

  const handleVideoUploadComplete = async (uploadedVideoUrl: string, _fileKey: string, transcript?: string, scriptSegments?: ScriptSegment[], scriptText?: string) => {
    setVideoUrl(uploadedVideoUrl);
    setIsVideoUploading(false);
    
    if (transcript) {
      // Use script_text for database storage if available, otherwise fall back to plain transcript
      const finalTranscript = scriptText || transcript;
      setTranscriptPreview(finalTranscript);
      
      // Save transcript to draft if we have a current draft
      if (currentDraftId) {
        try {
          const { ResumableVideoUploadService } = await import('@/utils/resumableVideoUpload');
          await ResumableVideoUploadService.updateDraftWithTranscriptAndAnalysis(
            currentDraftId,
            transcript,
            scriptText
          );
          // Transcript saved to draft
        } catch (error) {
          console.error('❌ Failed to save transcript to draft:', error);
          // Don't show error to user since transcript is still available in UI
        }
      }
      
      // Note: scriptSegments are available but we're not storing them separately
      // The scriptText contains the formatted script with speaker diarization
      toast.success("Video subido y transcripción con diarización generada correctamente", {
        description: "Revisa la transcripción formateada antes de guardar la sesión.",
        duration: 4000,
      });
    } else {
      toast.success("Video subido correctamente", {
        description: "El video se ha subido correctamente.",
        duration: 3000,
      });
    }
  };

  const handleVideoUploadError = (error: string) => {
    setIsVideoUploading(false);
    toast.error(`Error al subir el video: ${error}`);
  };



  // Reset all form fields
  const resetAllFields = () => {
    // Reset common fields
    setFecha(format(new Date(), "yyyy-MM-dd"));
    setSessionType("psicoterapia");
    
    // Reset basic session fields
    setNotas("");
    setTemasImportantes("");
    setIntencion("");
    setObservaciones("");
    
    // Reset dynamic session type fields
    setSelectedSessionType(null);
    setDynamicFieldsData({});
    
    // Reset video upload
    setVideoUrl("");
    setVideoFileKey("");
    setIsVideoUploading(false);
    setTranscriptPreview("");
    setIsTranscriptLoading(false);
    setNumSpeakers(2); // Reset to default number of speakers
    setAnalysisPreview(""); // Reset analysis preview
    setPatientAnalysisPreview(""); // Reset patient analysis preview
    
    // Reset video upload component
    if (videoUploadRef.current) {
      videoUploadRef.current.resetUpload();
    }
  };

  useEffect(() => {
    const fetchPatientData = async () => {
      if (!id) return;
      
      setLoading(true);
      try {
        // Fetch patient details using unified endpoint
        const patientData = await apiGet<UnifiedPatient>(`/pacientes/unified/${id}`);
        setPatient(patientData);

        // Try to fetch patient sessions - handle 404 gracefully
        try {
          const sessionsData = await apiGet<Session[]>(`/sesiones/paciente/${id}`);
          setSessions(Array.isArray(sessionsData) ? sessionsData : []);
        } catch (sessionError) {
          // No sessions endpoint available, using mock data
          setSessions([]);
        }

        // Try to fetch assigned exercises - handle 404 gracefully
        try {
          const exercisesData = await apiGet<PacienteEjercicio[]>(`/paciente-ejercicios/paciente/${id}`);
          // Initial exercises data
          
          if (Array.isArray(exercisesData) && exercisesData.length > 0) {
            // Get detailed exercise information for assigned exercises
            const detailedExercises = await Promise.all(
              exercisesData.map(async (assignedExercise) => {
                try {
                  const exerciseDetail = await apiGet<Exercise>(`/ejercicios/${assignedExercise.ejercicio_id}`);
                  // Exercise detail
                  return {
                    ...exerciseDetail,
                    asignado_en: assignedExercise.asignado_en,
                    paciente_id: assignedExercise.paciente_id
                  };
                } catch (error) {
                  console.error(`Error fetching exercise ${assignedExercise.ejercicio_id}:`, error);
                  return null;
                }
              })
            );
            
            // Filter out null results and set exercises
            const validExercises = detailedExercises.filter(exercise => exercise !== null);
            // Final exercises to set
            setExercises(validExercises);
          } else {
            setExercises([]);
          }
        } catch (exerciseError) {
          // No exercises endpoint available, using mock data
          setExercises([]);
        }

        // Try to fetch assigned modules - handle 404 gracefully
        try {
          const modulesData = await apiGet<PacienteModulo[]>(`/paciente-modulos/paciente/${id}`);
          // Initial modules data
          
          if (Array.isArray(modulesData) && modulesData.length > 0) {
            // Get detailed module information for assigned modules
            const detailedModules = await Promise.all(
              modulesData.map(async (assignedModule) => {
                try {
                  const moduleDetail = await apiGet<Module>(`/modulos/${assignedModule.modulo_id}`);
                  // Module detail
                  return {
                    ...moduleDetail,
                    asignado_en: assignedModule.asignado_en,
                    paciente_id: assignedModule.paciente_id
                  };
                } catch (error) {
                  console.error(`Error fetching module ${assignedModule.modulo_id}:`, error);
                  return null;
                }
              })
            );
            
            // Filter out null results and set modules
            const validModules = detailedModules.filter(module => module !== null);
            // Final modules to set
            setModules(validModules);
          } else {
            setModules([]);
          }
        } catch (moduleError) {
          // No modules endpoint available, using mock data
          setModules([]);
        }

      } catch (error) {
        console.error('Error fetching patient data:', error);
        toast.error("Error al cargar datos del paciente");
      } finally {
        setLoading(false);
      }
    };

    const fetchData = async () => {
      await fetchPatientData();
      await fetchCustomSessionTypes();
      await fetchPatientProgress();
    };

    fetchData();
  }, [id]);

  const fetchAvailableExercises = async () => {
    try {
      const exercisesData = await apiGet<Exercise[]>('/ejercicios/');
      setAvailableExercises(Array.isArray(exercisesData) ? exercisesData : []);
    } catch (error) {
      console.error('Error fetching exercises:', error);
      setAvailableExercises([]);
      toast.error("Error al cargar ejercicios disponibles");
    }
  };

  const fetchAvailableModules = async () => {
    try {
      const modulesData = await apiGet<Module[]>('/modulos/');
      setAvailableModules(Array.isArray(modulesData) ? modulesData : []);
    } catch (error) {
      console.error('Error fetching modules:', error);
      setAvailableModules([]);
      toast.error("Error al cargar módulos disponibles");
    }
  };

  const fetchModuleExercises = async (moduleId: number) => {
    try {
      // Fetch module-exercise relationships
      const moduleExerciseRelations = await apiGet<ModuleExercise[]>(`/modulo-ejercicios/modulo/${moduleId}`);
      setModuleExercises(Array.isArray(moduleExerciseRelations) ? moduleExerciseRelations : []);
      
      // Fetch detailed exercise information
      if (Array.isArray(moduleExerciseRelations) && moduleExerciseRelations.length > 0) {
        const exerciseDetails = await Promise.all(
          moduleExerciseRelations.map(async (relation) => {
            try {
              const exerciseDetail = await apiGet<Exercise>(`/ejercicios/${relation.ejercicio_id}`);
              return exerciseDetail;
            } catch (error) {
              console.error(`Error fetching exercise ${relation.ejercicio_id}:`, error);
              return null;
            }
          })
        );
        
        const validExercises = exerciseDetails.filter(exercise => exercise !== null);
        setModuleExerciseDetails(validExercises);
      } else {
        setModuleExerciseDetails([]);
      }
    } catch (error) {
      console.error('Error fetching module exercises:', error);
      setModuleExercises([]);
      setModuleExerciseDetails([]);
    }
  };

  const handleCreateSession = async () => {
    // handleCreateSession called
    
    if (!patient) {
      toast.error("No hay datos del paciente");
      return;
    }

    setSessionFormLoading(true);
          // Loading state set to true

    try {
      // Determine which session type is being used
      let sessionTypeId: string | null = null;
      let sessionTypeName: string = "";
      let sessionTypeData: TipoSesion | null = null;

      if (selectedSessionType) {
        // Custom session type selected
        sessionTypeId = selectedSessionType.id;
        sessionTypeName = selectedSessionType.nombre;
        sessionTypeData = selectedSessionType;
      } else {
        // Legacy session type - find it from the available session types
        const availableTypes = getAvailableSessionTypes();
        const legacyType = availableTypes.find(type => 
          type.tipoSesion?.nombre.toLowerCase() === sessionType.toLowerCase()
        );
        
        if (legacyType && legacyType.tipoSesion) {
          sessionTypeId = legacyType.value;
          sessionTypeName = legacyType.label;
          sessionTypeData = legacyType.tipoSesion;
        }
      }

      if (!sessionTypeId) {
        toast.error("Por favor, selecciona un tipo de sesión válido");
        setSessionFormLoading(false);
        return;
      }

      // Validation for legacy psicoterapia
      if (sessionType === "psicoterapia" && (!notas.trim() || !temasImportantes.trim())) {
        toast.error("Por favor, completa todos los campos de psicoterapia");
        setSessionFormLoading(false);
        return;
      }

      // Validation for legacy psicodelica
      if (sessionType === "psicodelica" && (!intencion.trim() || !observaciones.trim())) {
        toast.error("Por favor, completa todos los campos de psicodélica");
        setSessionFormLoading(false);
        return;
      }

      // Validation for custom session types
      if (sessionTypeData && sessionTypeData.campos) {
        for (const campo of sessionTypeData.campos) {
          if (campo.requerido && !dynamicFieldsData[campo.nombre]) {
            toast.error(`Por favor, completa el campo: ${campo.nombre}`);
            setSessionFormLoading(false);
            return;
          }
        }
      }

      const sessionData: SessionCreate = {
        tipo_sesion_id: sessionTypeId,
        paciente_id: patient.id,
        terapeuta_id: user?.id || 'unknown',
        fecha: formatDateForAPI(fecha),
        video_url: videoUrl || undefined,
        transcripcion: transcriptPreview || undefined,
        ...(videoDurationMinutes != null ? { duracion_minutos: videoDurationMinutes } : {}),
        num_voces: numSpeakers,
        analisis_ia: analysisPreview || undefined, // Include AI analysis if generated
        analisis_ia_paciente: patientAnalysisPreview || undefined, // Include patient AI analysis if provided
        
        // Handle session data - custom fields for custom types, legacy fields for legacy types
        ...(sessionTypeData && sessionTypeData.campos && sessionTypeData.campos.length > 0 ? {
          campos_datos: dynamicFieldsData
        } : {}),
        
        // Always include basic session information fields
        notas,
        temas_importantes: temasImportantes,
        intencion,
        observaciones
      };

              // Session data to send

      // Validate terapeuta_id before sending
      if (!sessionData.terapeuta_id) {
        toast.error("No se pudo obtener la información del terapeuta. Por favor, vuelve a iniciar sesión.");
        setSessionFormLoading(false);
        return;
      }

      // Use the single endpoint for all session types
      await apiPost('/sesiones/', sessionData);

              // Session saved successfully
      
      // Show success notification with more details
      const patientName = `${patient.nombre} ${patient.apellido}`;
              // Patient name for toast
      
      if (videoUrl && transcriptPreview) {
        toast.success(`¡Sesión guardada exitosamente!`, {
          description: `Sesión ${sessionTypeName} para ${patientName} ha sido guardada con transcripción.`,
          duration: 4000,
        });
      } else if (videoUrl) {
        toast.success(`¡Sesión guardada exitosamente!`, {
          description: `Sesión ${sessionTypeName} para ${patientName} ha sido guardada con video.`,
          duration: 4000,
        });
      } else {
        toast.success(`¡Sesión guardada exitosamente!`, {
          description: `Sesión ${sessionTypeName} para ${patientName} ha sido guardada correctamente.`,
          duration: 4000,
        });
      }
      
              // Toast called, about to reset fields

      // Reset all form fields
      resetAllFields();
      
      // Refresh sessions
      try {
        const sessionsData = await apiGet<Session[]>(`/sesiones/paciente/${id}`);
        setSessions(Array.isArray(sessionsData) ? sessionsData : []);
      } catch (error) {
                  // Could not refresh sessions
      }
      
              // Fields reset complete
      
    } catch (error) {
      console.error('Error saving session:', error);
      let errorMessage = "No se pudo guardar la sesión";
      
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage);
    } finally {
      setSessionFormLoading(false);
      setIsTranscribing(false);
    }
  };

  const handleAssignExercise = async () => {
    if (!patient || !selectedExercise) {
      toast.error("Por favor, selecciona un ejercicio");
      return;
    }

    try {
      await apiPost('/paciente-ejercicios/', {
        paciente_id: patient.id,
        ejercicio_id: parseInt(selectedExercise)
      });

      toast.success("Ejercicio asignado exitosamente");
      setIsAssignExerciseOpen(false);
      setSelectedExercise("");

      // Refresh progress data
      refreshPatientProgress();

      // Refresh exercises
      try {
        const exercisesData = await apiGet<PacienteEjercicio[]>(`/paciente-ejercicios/paciente/${id}`);
        // Get detailed exercise information for assigned exercises
        const detailedExercises = await Promise.all(
          exercisesData.map(async (assignedExercise) => {
            try {
              const exerciseDetail = await apiGet<Exercise>(`/ejercicios/${assignedExercise.ejercicio_id}`);
              return {
                ...exerciseDetail,
                asignado_en: assignedExercise.asignado_en,
                paciente_id: assignedExercise.paciente_id
              };
            } catch (error) {
              console.error(`Error fetching exercise ${assignedExercise.ejercicio_id}:`, error);
              return null;
            }
          })
        );
        
        // Filter out null results and set exercises
        const validExercises = detailedExercises.filter(exercise => exercise !== null);
        setExercises(validExercises);

      } catch (error) {
        console.log('Could not refresh exercises');
      }

    } catch (error) {
      console.error('Error assigning exercise:', error);
      toast.error("Error al asignar el ejercicio");
    }
  };

  const handleCreateExercise = async () => {
    if (!newExercise.titulo || !patient) {
      toast.error("Por favor, completa los campos obligatorios");
      return;
    }

    try {
      // Create the exercise
      const createdExercise = await apiPost('/ejercicios/', newExercise) as Exercise;
      
      // Automatically assign to current patient
      await apiPost('/paciente-ejercicios/', {
        paciente_id: patient.id,
        ejercicio_id: createdExercise.id,
      });

      toast.success("Ejercicio creado y asignado exitosamente");
      setIsCreateExerciseOpen(false);
      setNewExercise({ titulo: "", descripcion: "", categoria: "", archivo_url: [] });

      // Refresh progress data
      refreshPatientProgress();

      // Refresh exercises
      try {
        const exercisesData = await apiGet<PacienteEjercicio[]>(`/paciente-ejercicios/paciente/${id}`);
        const detailedExercises = await Promise.all(
          exercisesData.map(async (assignedExercise) => {
            try {
              const exerciseDetail = await apiGet<Exercise>(`/ejercicios/${assignedExercise.ejercicio_id}`);
              return {
                ...exerciseDetail,
                asignado_en: assignedExercise.asignado_en,
                paciente_id: assignedExercise.paciente_id
              };
            } catch (error) {
              console.error(`Error fetching exercise ${assignedExercise.ejercicio_id}:`, error);
              return null;
            }
          })
        );
        
        const validExercises = detailedExercises.filter(exercise => exercise !== null);
        setExercises(validExercises);
      } catch (error) {
        // Could not refresh exercises
      }

    } catch (error) {
      console.error('Error creating exercise:', error);
      toast.error("Error al crear el ejercicio");
    }
  };

  const handleAssignModule = async () => {
    if (!patient || !selectedModule) {
      toast.error("Por favor, selecciona un módulo");
      return;
    }

    try {
      await apiPost('/paciente-modulos/', {
        paciente_id: patient.id,
        modulo_id: parseInt(selectedModule)
      });

      toast.success("Módulo asignado exitosamente");
      setIsAssignModuleOpen(false);
      setSelectedModule("");

      // Refresh progress data
      refreshPatientProgress();

      // Refresh modules
      try {
        const modulesData = await apiGet<PacienteModulo[]>(`/paciente-modulos/paciente/${id}`);
        const detailedModules = await Promise.all(
          modulesData.map(async (assignedModule) => {
            try {
              const moduleDetail = await apiGet<Module>(`/modulos/${assignedModule.modulo_id}`);
              return {
                ...moduleDetail,
                asignado_en: assignedModule.asignado_en,
                paciente_id: assignedModule.paciente_id
              };
            } catch (error) {
              console.error(`Error fetching module ${assignedModule.modulo_id}:`, error);
              return null;
            }
          })
        );
        
        const validModules = detailedModules.filter(module => module !== null);
        setModules(validModules);
      } catch (error) {
        // Could not refresh modules
      }

    } catch (error) {
      console.error('Error assigning module:', error);
      toast.error("Error al asignar el módulo");
    }
  };

  const handleCreateModule = async () => {
    if (!newModule.titulo || !patient) {
      toast.error("Por favor, completa los campos obligatorios");
      return;
    }

    try {
      // Create the module
      const createdModule = await apiPost('/modulos/', newModule) as Module;
      
      // Create module-exercise relationships if exercises are selected
      if (selectedExercisesForModule.length > 0) {
        const moduleExercisePromises = selectedExercisesForModule.map(exerciseId =>
          apiPost('/modulo-ejercicios/', {
            modulo_id: createdModule.id,
            ejercicio_id: exerciseId,
          })
        );
        await Promise.all(moduleExercisePromises);
      }
      
      // Automatically assign to current patient
      await apiPost('/paciente-modulos/', {
        paciente_id: patient.id,
        modulo_id: createdModule.id,
      });

      toast.success("Módulo creado y asignado exitosamente");
      setIsCreateModuleOpen(false);
      setNewModule({ titulo: "", descripcion: "" });
      setSelectedExercisesForModule([]);

      // Refresh progress data
      refreshPatientProgress();

      // Refresh modules
      try {
        const modulesData = await apiGet<PacienteModulo[]>(`/paciente-modulos/paciente/${id}`);
        const detailedModules = await Promise.all(
          modulesData.map(async (assignedModule) => {
            try {
              const moduleDetail = await apiGet<Module>(`/modulos/${assignedModule.modulo_id}`);
              return {
                ...moduleDetail,
                asignado_en: assignedModule.asignado_en,
                paciente_id: assignedModule.paciente_id
              };
            } catch (error) {
              console.error(`Error fetching module ${assignedModule.modulo_id}:`, error);
              return null;
            }
          })
        );
        
        const validModules = detailedModules.filter(module => module !== null);
        setModules(validModules);
      } catch (error) {
        // Could not refresh modules
      }

    } catch (error) {
      console.error('Error creating module:', error);
      toast.error("Error al crear el módulo");
    }
  };

  const handleEditModule = async () => {
    if (!newModule.titulo || !patient || !selectedModuleDetail) {
      toast.error("Por favor, completa los campos obligatorios");
      return;
    }

    try {
      // Update the module basic information
      const updatedModule = await apiPut(`/modulos/${selectedModuleDetail.id}`, newModule) as Module;
      
      // Get current exercise assignments for this module
      const currentModuleExercises = moduleExercises.filter(me => me.modulo_id === selectedModuleDetail.id);
      const currentExerciseIds = currentModuleExercises.map(me => me.ejercicio_id);
      
      // Exercises to add (in selectedExercisesForModule but not in currentExerciseIds)
      const exercisesToAdd = selectedExercisesForModule.filter(exerciseId => !currentExerciseIds.includes(exerciseId));
      
      // Exercises to remove (in currentExerciseIds but not in selectedExercisesForModule)
      const exercisesToRemove = currentExerciseIds.filter(exerciseId => !selectedExercisesForModule.includes(exerciseId));

      // Add new exercise assignments
      if (exercisesToAdd.length > 0) {
        const addAssignmentPromises = exercisesToAdd.map(exerciseId =>
          apiPost('/modulo-ejercicios/', {
            modulo_id: selectedModuleDetail.id,
            ejercicio_id: exerciseId,
          })
        );
        await Promise.all(addAssignmentPromises);
      }

      // Remove exercise assignments
      if (exercisesToRemove.length > 0) {
        const removeAssignmentPromises = exercisesToRemove.map(exerciseId =>
          apiDelete(`/modulo-ejercicios/${selectedModuleDetail.id}/${exerciseId}`)
        );
        await Promise.all(removeAssignmentPromises);
      }

      toast.success("Módulo actualizado exitosamente");
      setIsEditModuleOpen(false);
      setNewModule({ titulo: "", descripcion: "" });
      setSelectedExercisesForModule([]);
      setSelectedModuleDetail(null);

      // Refresh modules
      try {
        const modulesData = await apiGet<PacienteModulo[]>(`/paciente-modulos/paciente/${id}`);
        const detailedModules = await Promise.all(
          modulesData.map(async (assignedModule) => {
            try {
              const moduleDetail = await apiGet<Module>(`/modulos/${assignedModule.modulo_id}`);
              return {
                ...moduleDetail,
                asignado_en: assignedModule.asignado_en,
                paciente_id: assignedModule.paciente_id
              };
            } catch (error) {
              console.error(`Error fetching module ${assignedModule.modulo_id}:`, error);
              return null;
            }
          })
        );
        
        const validModules = detailedModules.filter(module => module !== null);
        setModules(validModules);
      } catch (error) {
        // Could not refresh modules
      }

    } catch (error) {
      console.error('Error updating module:', error);
      toast.error("Error al actualizar el módulo");
    }
  };

  const getSessionCountBadge = () => {
    const sessionCount = sessions?.length || 0;
    
    if (sessionCount === 0) {
      return (
        <Badge variant="outline" className="text-gray-500">
          Sin sesiones
        </Badge>
      );
    }

    return (
      <Badge variant="default" className="bg-blue-500 text-white">
        {sessionCount} {sessionCount === 1 ? 'sesión' : 'sesiones'}
      </Badge>
    );
  };

  const getPatientMetrics = () => {
    const sessionCount = sessions?.length || 0;
    
    // Use total_tiempo_minutos from patient data if available, otherwise calculate from sessions
    const totalMinutes = patient?.total_tiempo_minutos || sessions?.reduce((total, session) => {
      // If session has duracion_minutos field, use it, otherwise default to 0
      const duration = (session as any).duracion_minutos || 0;
      return total + duration;
    }, 0) || 0;
    
    const totalHours = Math.floor(totalMinutes / 60);
    const remainingMinutes = totalMinutes % 60;
    
    const lastSession = sessions?.length > 0 
      ? sessions.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())[0]
      : null;

    return {
      sessionCount,
      totalMinutes,
      totalHours,
      remainingMinutes,
      lastSessionDate: lastSession?.fecha || null,
      patientCreationDate: patient?.fecha_creacion || null,
      formattedTotalTime: totalHours > 0 ? `${totalHours}h ${remainingMinutes}m` : `${totalMinutes}m`
    };
  };

  const fetchCustomSessionTypes = async () => {
    try {
      const response = await apiGet(`/tipos-sesion/?terapeuta_id=${user?.id}&activo=true`) as TipoSesion[];
      setCustomSessionTypes(response);
    } catch (error) {
      console.error('Error fetching custom session types:', error);
    } finally {
      setLoadingSessionTypes(false);
    }
  };

  const getAvailableSessionTypes = (): SessionTypeOption[] => {
    // Now all session types come from the database, including legacy ones
    return customSessionTypes.map(tipo => ({
      value: tipo.id,
      label: tipo.nombre,
      isCustom: !['psicoterapia', 'psicodelica'].includes(tipo.nombre.toLowerCase()),
      tipoSesion: tipo
    }));
  };

  const handleSessionClick = (session: Session) => {
    setSelectedSession(session);
  };

  // Handle session deletion
  const handleDeleteSession = async (session: Session) => {
    if (!session.id) return;
    
    setIsSessionActionLoading(true);
    try {
      await apiDelete(`/sesiones/${session.id}`);
      
      // Remove session from local state
      setSessions(sessions.filter(s => s.id !== session.id));
      
      // Clear selected session if it was the deleted one
      if (selectedSession?.id === session.id) {
        setSelectedSession(null);
      }
      
      toast.success("Sesión eliminada correctamente");
      setIsDeleteSessionOpen(false);
      setDeletingSession(null);
      
    } catch (error) {
      console.error('Error deleting session:', error);
      toast.error("Error al eliminar la sesión");
    } finally {
      setIsSessionActionLoading(false);
    }
  };

  // Handle session update
  const handleUpdateSession = async (updatedData: Partial<Session>) => {
    if (!editingSession?.id) return;
    
    setIsSessionActionLoading(true);
    try {
      const updatedSession = await apiPut<Session>(`/sesiones/${editingSession.id}`, updatedData);
      
      // Update session in local state
      setSessions(sessions.map(s => s.id === editingSession.id ? updatedSession : s));
      
      // Update selected session if it was the updated one
      if (selectedSession?.id === editingSession.id) {
        setSelectedSession(updatedSession);
      }
      
      toast.success("Sesión actualizada correctamente");
      setIsEditSessionOpen(false);
      setEditingSession(null);
      
    } catch (error) {
      console.error('Error updating session:', error);
      toast.error("Error al actualizar la sesión");
    } finally {
      setIsSessionActionLoading(false);
    }
  };

  // Open edit session dialog
  const handleEditSessionClick = (session: Session, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent session selection
    setEditingSession(session);
    setIsEditSessionOpen(true);
  };

  // Open delete session dialog
  const handleDeleteSessionClick = (session: Session, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent session selection
    setDeletingSession(session);
    setIsDeleteSessionOpen(true);
  };

  // Handle file upload completion for exercises
  const handleExerciseFileUploadComplete = (fileUrl: string, fileId: string, fileName: string) => {
    setNewExercise(prev => ({
      ...prev,
      archivo_url: [fileUrl], // Convert single file to array
    }));
  };

  // Handle AI analysis generation
  const handleGenerateAnalysis = async (sessionId: string) => {
    if (!sessionId) return;
    
    setIsGeneratingAnalysis(true);
    try {
      // Start background analysis
      const response = await apiPost(`/sesiones/${sessionId}/start-background-analysis`, {}) as { 
        message?: string; 
        task_id?: string; 
      };
      
      toast.success("Análisis iniciado en segundo plano", {
        description: "Puedes cerrar la página, el proceso continuará automáticamente"
      });

      // Start polling for completion
      const pollAnalysis = async () => {
        try {
          // Fetch updated session data
          const updatedSessions = await apiGet<Session[]>(`/sesiones/paciente/${id}`);
          const updatedSession = updatedSessions.find(s => s.id === sessionId);
          
          if (updatedSession?.analisis_ia) {
            setIsGeneratingAnalysis(false);
            
            // Update the selected session with the new analysis
            setSelectedSession(updatedSession);
            
            // Update the sessions list
            setSessions(updatedSessions);
            
            toast.success("Análisis generado exitosamente", {
              description: "El análisis de IA ha sido generado. Puedes editarlo y crear una versión para el paciente.",
              duration: 4000,
            });
          } else {
            // Continue polling
            setTimeout(pollAnalysis, 3000);
          }
        } catch (error) {
          console.error('Error polling analysis progress:', error);
          setIsGeneratingAnalysis(false);
          toast.error("Error al verificar el progreso del análisis");
        }
      };
      
      // Start polling after a short delay
      setTimeout(pollAnalysis, 2000);
      
    } catch (error) {
      console.error("Error starting background analysis:", error);
      setIsGeneratingAnalysis(false);
      toast.error("Error al iniciar el análisis", {
        description: "Por favor intenta de nuevo.",
        duration: 4000,
      });
    }
  };

  // Handle AI analysis generation from transcript preview (for new sessions)
  const handleGenerateAnalysisPreview = async () => {
    if (!transcriptPreview || !currentDraftId) return;
    
    setIsGeneratingAnalysis(true);
    try {
      // Start background analysis for the current draft
      const response = await apiPost(`/sesiones-asincronas/start-analysis/${currentDraftId}`, {}) as { 
        message?: string; 
        task_id?: string; 
      };
      
      toast.success("Análisis iniciado en segundo plano", {
        description: "Puedes cerrar la página, el proceso continuará automáticamente"
      });

      // Start polling for progress
      const pollProgress = async () => {
        if (!currentDraftId) return;
        
        try {
          const progress: ProgresoResponse = await apiGet(`/sesiones-asincronas/progress/${currentDraftId}`);
          
                       if (progress.estado === "borrador" && progress.archivo_video_info?.analisis_ia) {
            setIsGeneratingAnalysis(false);
            setAnalysisPreview(progress.archivo_video_info.analisis_ia);
            // Initially populate patient version with the same content
            setPatientAnalysisPreview(progress.archivo_video_info.analisis_ia);
            
            toast.success("Análisis generado exitosamente", {
              description: "Revisa y edita ambas versiones del análisis antes de guardar la sesión.",
              duration: 4000,
            });
          } else if (progress.estado === "fallido") {
            setIsGeneratingAnalysis(false);
            toast.error("Error al generar el análisis", {
              description: progress.mensaje_error || "Por favor intenta de nuevo.",
              duration: 4000,
            });
          } else {
            // Continue polling if still in progress
            setTimeout(pollProgress, 3000);
          }
        } catch (error) {
          console.error('Error polling analysis progress:', error);
          setIsGeneratingAnalysis(false);
          toast.error("Error al verificar el progreso del análisis");
        }
      };

      // Start polling after a short delay
      setTimeout(pollProgress, 2000);
      
    } catch (error) {
      console.error("Error starting background analysis:", error);
      setIsGeneratingAnalysis(false);
      toast.error("Error al iniciar el análisis", {
        description: "Por favor intenta de nuevo.",
        duration: 4000,
      });
    }
  };

  const fetchPatientProgress = async () => {
    if (!id) return;
    
    setLoadingProgress(true);
    try {
      const progressData = await getUnifiedPatientExercises(id);
      setUnifiedExercises(progressData);
    } catch (error) {
      console.error('Error fetching patient progress:', error);
      toast.error('Error al cargar el progreso del paciente');
    } finally {
      setLoadingProgress(false);
    }
  };

  const refreshPatientProgress = () => {
    fetchPatientProgress();
  };

  // Get filtered exercises for the exercises tab
  const getFilteredExercises = () => {
    if (!unifiedExercises) return [];
    
    return unifiedExercises.filter(exercise => {
      if (exerciseFilter === 'individual') return exercise.source === 'individual';
      if (exerciseFilter === 'modules') return exercise.source === 'module';
      return true;
    });
  };

  // ======================================
  // ASYNCHRONOUS SESSION DRAFT FUNCTIONS
  // ======================================
  
  // Fetch session drafts for the current patient
  const fetchSessionDrafts = async () => {
    if (!patient?.id) return;
    
    setIsDraftsLoading(true);
    try {
      const response = await getPatientDrafts(patient.id);
      setSessionDrafts(response.borradores);
    } catch (error) {
      console.error('Error fetching session drafts:', error);
      toast.error('Error al cargar borradores de sesión');
    } finally {
      setIsDraftsLoading(false);
    }
  };
  // Fixed createInitialDraft - sets currentDraftId immediately and creates proper initial state
  const createInitialDraft = async (selectedSessionType: SessionType) => {
    if (!patient?.id || !user?.id || currentDraftId || isSavingDraft) return;

    const availableTypes = getAvailableSessionTypes();
    const matchingType = availableTypes.find(type => type.value === selectedSessionType);
    if (!matchingType) return;

    setIsSavingDraft(true);
    try {
      const draftData = {
        titulo: asyncSessionTitle || `Nueva Sesión - ${new Date(fecha).toLocaleDateString()}`,
        descripcion: asyncSessionDescription || '',
        tipo_sesion_id: selectedSessionType,
        fecha: formatDateForAPI(fecha),
        num_voces: numSpeakers,
        notas: notas,
        temas_importantes: temasImportantes,
        intencion: intencion,
        observaciones: observaciones,
        campos_datos: dynamicFieldsData
      };

      const response = await createSessionDraft({
        paciente_id: patient.id,
        datos_sesion: draftData,
        archivo_video_info: {} // Initialize empty video info
      });
      
      // Set currentDraftId immediately to enable auto-save
      setCurrentDraftId(response.draft_id);
      
      // Store the initial saved state
      lastSavedState.current = { ...currentFormState };
      setLastSaveTime(new Date());
      
      // Add the new draft to the list without refetching
      const newDraft: ProgresoResponse = {
        draft_id: response.draft_id,
        titulo: draftData.titulo,
        descripcion: draftData.descripcion,
        estado: 'borrador',
        progreso: 0,
        tipo_sesion_id: draftData.tipo_sesion_id,
        fecha: draftData.fecha,
        num_voces: draftData.num_voces,
        notas: draftData.notas,
        temas_importantes: draftData.temas_importantes,
        intencion: draftData.intencion,
        observaciones: draftData.observaciones,
        campos_datos: draftData.campos_datos
      };
      setSessionDrafts(prevDrafts => [newDraft, ...prevDrafts]);
    } catch (error) {
      console.error('Error creating initial draft:', error);
      // Fail silently on network errors to prevent UI disruption
    } finally {
      setIsSavingDraft(false);
    }
  };
  // Fixed saveOrUpdateDraft - handles comprehensive data including video info
  const saveOrUpdateDraft = async () => {
    if (loadingSessionTypes || !patient?.id || !user?.id) return;

    // Only save if we have a current draft (created when session type was selected)
    if (!currentDraftId) return;

    const availableTypes = getAvailableSessionTypes();
    const matchingType = availableTypes.find(type => type.value === sessionType);
    if (!matchingType) return;

    setIsSavingDraft(true);
    try {
      // Get current draft to preserve existing video info
      const { getProcessingProgress } = await import('@/lib/api');
      const currentDraft = await getProcessingProgress(currentDraftId);
      
      const draftData = {
        titulo: asyncSessionTitle || `Nueva Sesión - ${new Date(fecha).toLocaleDateString()}`,
        descripcion: asyncSessionDescription || '',
        tipo_sesion_id: sessionType,
        fecha: formatDateForAPI(fecha),
        num_voces: numSpeakers,
        notas: notas,
        temas_importantes: temasImportantes,
        intencion: intencion,
        observaciones: observaciones,
        campos_datos: dynamicFieldsData,
        // Include video/transcript data if available
        video_url: videoUrl || undefined,
        transcripcion: transcriptPreview || undefined,
        analisis_ia: analysisPreview || undefined,
        analisis_ia_paciente: patientAnalysisPreview || undefined
      };

      // Preserve existing video info from database, don't overwrite it
      const existingVideoInfo = currentDraft.archivo_video_info || {};
      
      // Only update basic video info if we have video URL but no existing complete info
      const preservedVideoInfo = {
        ...existingVideoInfo, // Keep all existing video info
        // Only add basic info if video exists but no existing video info
        ...(videoUrl && !existingVideoInfo.video_url ? {
          video_url: videoUrl,
          estado_upload: 'completado' as const,
          upload_progress: 100
        } : {})
      };

      // Always update existing draft
      await updateSessionDraft(currentDraftId, { 
        datos_sesion: draftData,
        archivo_video_info: preservedVideoInfo
      });
      
      // Update the last saved state to prevent unnecessary saves
      lastSavedState.current = { ...currentFormState };
      setLastSaveTime(new Date());
      // Don't refetch drafts on every save - they don't change from auto-saves
    } catch (error) {
      console.error('Error saving draft:', error);
      // Re-throw error so auto-save can handle it appropriately
      throw error;
    } finally {
      setIsSavingDraft(false);
    }
  };

  // Optimized handleSelectDraft - fast loading with protection against multiple calls
  const handleSelectDraft = async (draft: ProgresoResponse, forceReload: boolean = false) => {
    // Validate draft ID
    if (!draft.draft_id) {
      console.error('Invalid draft ID:', draft);
      toast.error('Error: ID de borrador inválido');
      return;
    }
    
    // Early return if already selected or currently loading (unless forcing reload)
    if (currentDraftId === draft.draft_id && !forceReload) {
              // Draft already selected, skipping
      return;
    }
    
    if (isLoadingDraft) {
              // Already loading a draft, skipping
      return;
    }
    
          // Selecting draft
    setIsLoadingDraft(true);
    
    try {
      // Only save current draft if it has actual changes
      if (currentDraftId && currentDraftId !== draft.draft_id && hasFormChanged()) {
        try {
          // Saving current draft before switching
          await saveOrUpdateDraft();
        } catch (error) {
          console.warn('Could not save current draft before switching:', error);
          // Continue with loading the new draft even if saving the old one failed
        }
      }
      
      // Set current draft ID immediately to prevent multiple loads
      setCurrentDraftId(draft.draft_id);
      
      // Load draft data into form - batch state updates for better performance
      const availableTypes = getAvailableSessionTypes();
      const sessionTypeOption = draft.tipo_sesion_id ? 
        availableTypes.find(type => type.value === draft.tipo_sesion_id) : null;
      
      // Batch all state updates together
      setAsyncSessionTitle(draft.titulo || '');
      setAsyncSessionDescription(draft.descripcion || '');
      setSessionType(draft.tipo_sesion_id || 'psicoterapia');
      setFecha(draft.fecha ? draft.fecha.split('T')[0] : format(new Date(), "yyyy-MM-dd"));
      setNumSpeakers(draft.num_voces || 2);
      setNotas(draft.notas || '');
      setTemasImportantes(draft.temas_importantes || '');
      setIntencion(draft.intencion || '');
      setObservaciones(draft.observaciones || '');
      setDynamicFieldsData(draft.campos_datos || {});
      
      // Load video/transcript/analysis from archivo_video_info
      if (draft.archivo_video_info) {
        const { ResumableVideoUploadService } = await import('@/utils/resumableVideoUpload');
        const videoInfo = ResumableVideoUploadService.getVideoInfo(draft.archivo_video_info);
        const transcriptInfo = ResumableVideoUploadService.getTranscriptAndAnalysis(draft.archivo_video_info);
        
        // Set loading states based on draft.estado
        setIsTranscriptLoading(draft.estado === 'transcribiendo' || draft.estado === 'procesando');
        setIsGeneratingAnalysis(draft.estado === 'procesando');
        
        // Try direct access if getVideoInfo fails
        if (!videoInfo && draft.archivo_video_info.video_url) {
          const videoUrl = draft.archivo_video_info.video_url;
          
          // Extract file key from S3 URL path
          // URL format: /aws-s3/files/{therapist_id}/{patient_id}/{filename}
          // We need: {therapist_id}/{patient_id}/{filename}
          let fileKey = draft.archivo_video_info.file_key;
          if (!fileKey && videoUrl.includes('/aws-s3/files/')) {
            const pathParts = videoUrl.split('/aws-s3/files/')[1];
            if (pathParts) {
              fileKey = pathParts;
            }
          }
          
          setVideoUrl(videoUrl);
          if (fileKey) {
            setVideoFileKey(fileKey);
          }
        } else if (videoInfo?.videoUrl) {
          setVideoUrl(videoInfo.videoUrl);
          if (videoInfo?.fileKey) {
            setVideoFileKey(videoInfo.fileKey);
          }
        }
        
        if (transcriptInfo.scriptText || transcriptInfo.transcript) {
          setTranscriptPreview(transcriptInfo.scriptText || transcriptInfo.transcript || '');
          setIsTranscriptLoading(false); // Clear loading state when transcript exists
        } else {
          setTranscriptPreview('');
        }
        
        if (transcriptInfo.analysis) {
          setAnalysisPreview(transcriptInfo.analysis);
        } else {
          setAnalysisPreview('');
        }
        
        // Load patient analysis if available (from draft data)
        if (draft.analisis_ia_paciente) {
          setPatientAnalysisPreview(draft.analisis_ia_paciente);
        } else if (transcriptInfo.analysis) {
          // If no patient analysis but has original analysis, populate patient version
          setPatientAnalysisPreview(transcriptInfo.analysis);
        } else {
          setPatientAnalysisPreview('');
        }
        
        // Loaded video/transcript/analysis from draft
      } else {
        setVideoUrl('');
        setVideoFileKey('');
        setTranscriptPreview('');
        setAnalysisPreview('');
        setPatientAnalysisPreview('');
        setIsTranscriptLoading(false);
        setIsGeneratingAnalysis(false);
      }
      
      // Set session type specific data
      if (sessionTypeOption?.isCustom) {
        setSelectedSessionType(sessionTypeOption.tipoSesion || null);
      } else {
        setSelectedSessionType(null);
      }
      
      // TODO: Load video upload state from archivo_video_info when video upload is integrated
      // if (draft.archivo_video_info) {
      //   // Resume video upload if in progress
      //   handleResumeVideoUpload(draft.archivo_video_info);
      // }
      
      // Store the loaded state as the last saved state to prevent immediate auto-save
      // Use a more reliable method without setTimeout
      const transcriptInfo = draft.archivo_video_info ? 
        (await import('@/utils/resumableVideoUpload')).ResumableVideoUploadService.getTranscriptAndAnalysis(draft.archivo_video_info) : {};
      const videoInfo = draft.archivo_video_info ? 
        (await import('@/utils/resumableVideoUpload')).ResumableVideoUploadService.getVideoInfo(draft.archivo_video_info) : null;
        
      const newFormState = {
        asyncSessionTitle: draft.titulo || '',
        asyncSessionDescription: draft.descripcion || '',
        fecha: draft.fecha ? draft.fecha.split('T')[0] : format(new Date(), "yyyy-MM-dd"),
        numSpeakers: draft.num_voces || 2,
        notas: draft.notas || '',
        temasImportantes: draft.temas_importantes || '',
        intencion: draft.intencion || '',
        observaciones: draft.observaciones || '',
        dynamicFieldsData: draft.campos_datos || {},
        videoUrl: videoInfo?.videoUrl || '',
        videoFileKey: videoInfo?.fileKey || '',
        transcriptPreview: transcriptInfo.scriptText || transcriptInfo.transcript || '',
        analysisPreview: transcriptInfo.analysis || '',
        patientAnalysisPreview: draft.analisis_ia_paciente || '',
        sessionType: draft.tipo_sesion_id || 'psicoterapia'
      };
      lastSavedState.current = newFormState;
      
      toast.success('Borrador cargado correctamente');
      // Draft loaded successfully
    } catch (error) {
      console.error('Error selecting draft:', error);
      toast.error('Error al cargar el borrador');
      setCurrentDraftId(null);
    } finally {
      setIsLoadingDraft(false);
    }
  };

  // Handle creating a new session (clearing current draft)
  const handleNewSession = () => {
    setCurrentDraftId(null);
    resetAllFields();
    setAsyncSessionTitle('');
    setAsyncSessionDescription('');
    setPatientAnalysisPreview('');
    setSessionType(''); // Reset session type to hide the form
    
    // Reset the saved state
    lastSavedState.current = null;
    
    toast.info('Nuevo formulario de sesión iniciado');
  };

  // Cancel and delete a draft
  const handleCancelDraft = async (draftId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent draft selection
    
    // Defensive check for valid draft ID
    if (!draftId || draftId === 'undefined') {
      console.error('Invalid draft ID:', draftId);
      toast.error('Error: ID de borrador inválido');
      return;
    }
    
    // Don't allow deletion while loading a draft
    if (isLoadingDraft) {
      toast.info('Espera a que termine de cargar el borrador actual');
      return;
    }
    
    try {
      await cancelSessionDraft(draftId);
      
      // If cancelling the current draft, reset form
      if (currentDraftId === draftId) {
        setCurrentDraftId(null);
        resetAllFields();
        setAsyncSessionTitle('');
        setAsyncSessionDescription('');
        // Reset the saved state
        lastSavedState.current = null;
      }
      
      // Remove from local state instead of refetching
      setSessionDrafts(prevDrafts => prevDrafts.filter(d => d.draft_id !== draftId));
      toast.success('Borrador eliminado correctamente');
    } catch (error) {
      console.error('Error cancelling draft:', error);
      toast.error('Error al eliminar borrador');
    }
  };

  // Auto-save with change detection - only saves when form data actually changes
  useEffect(() => {
    // Don't auto-save if we're still loading session types, no draft exists, or currently loading a draft
    if (loadingSessionTypes || !currentDraftId || isSavingDraft || isLoadingDraft) {
      return;
    }

    // Only save if form data has actually changed
    if (!hasFormChanged()) {
      return;
    }

    // Debounced auto-save - triggers 2 seconds after last change (increased for better performance)
    const timeout = setTimeout(async () => {
      // Double-check conditions before saving
      if (!currentDraftId || isSavingDraft || isLoadingDraft) {
        return;
      }

      console.log('🔄 Auto-saving draft (changes detected):', currentDraftId);
      try {
        await saveOrUpdateDraft();
      } catch (error) {
        console.error('Auto-save failed:', error);
        // If we get a 500 error, the draft might not exist anymore
        if (error instanceof Error && error.message.includes('500')) {
          console.warn('Draft appears to not exist, clearing currentDraftId');
          setCurrentDraftId(null);
          toast.error('El borrador ya no existe. Creando uno nuevo...');
        }
      }
    }, 2000); // Increased debounce time for better performance

    return () => clearTimeout(timeout);
  }, [currentFormState, loadingSessionTypes, currentDraftId, isSavingDraft, isLoadingDraft]);

  // Fetch drafts when patient changes
  useEffect(() => {
    if (patient?.id) {
      fetchSessionDrafts();
    }
  }, [patient?.id]);

  // Progress polling for active drafts
  useEffect(() => {
    // Don't poll if currentDraftId doesn't exist (no active draft)
    if (!currentDraftId || sessionDrafts.length === 0) return;
    
    const pollActiveInProgress = async () => {
      const activeDrafts = sessionDrafts.filter(draft => 
        draft.draft_id && // Add validation for draft_id
        !['completado', 'fallido', 'cancelado'].includes(draft.estado)
      );
      
      if (activeDrafts.length === 0) return;
      
      try {
        const progressUpdates = await Promise.all(
          activeDrafts.map(async (draft) => {
            try {
              return await getProcessingProgress(draft.draft_id);
            } catch (error) {
              console.error(`Error fetching progress for draft ${draft.draft_id}:`, error);
              // If this is the current draft and we get a 500 error, clear it
              if (draft.draft_id === currentDraftId && error instanceof Error && error.message.includes('500')) {
                console.warn('Current draft no longer exists, clearing currentDraftId');
                setCurrentDraftId(null);
                toast.error('El borrador actual ya no existe');
              }
              return null;
            }
          })
        );
        
        // Filter out null results and update session drafts with new progress
        const validUpdates = progressUpdates.filter(update => update !== null);
        if (validUpdates.length > 0) {
          setSessionDrafts(prevDrafts => 
            prevDrafts.map(draft => {
              const update = validUpdates.find(p => p && p.draft_id === draft.draft_id);
              return update ? { ...draft, ...update } : draft;
            })
          );
          
          // Auto-reload current draft if transcription completed
          if (currentDraftId) {
            const currentUpdate = validUpdates.find(p => p && p.draft_id === currentDraftId);
            if (currentUpdate && 
                (currentUpdate.estado === 'completado' || currentUpdate.estado === 'fallido') &&
                (currentUpdate.archivo_video_info?.script_text || currentUpdate.archivo_video_info?.transcript) &&
                !transcriptPreview) {
                             // Transcription just completed, reload the current draft
               console.log('🔄 Auto-reloading draft after transcription completion');
               const updatedDraft = sessionDrafts.find(d => d.draft_id === currentDraftId);
               if (updatedDraft) {
                 // Merge the update to ensure we get the latest script_text
                 const mergedDraft = { ...updatedDraft, ...currentUpdate };
                 handleSelectDraft(mergedDraft, true); // Force reload
               }
            }
          }
        }
      } catch (error) {
        console.error('Error polling draft progress:', error);
      }
    };

    // Only set up polling if we have valid drafts and a current draft ID
    if (currentDraftId && sessionDrafts.some(draft => draft.draft_id && !['completado', 'fallido', 'cancelado'].includes(draft.estado))) {
      const interval = setInterval(pollActiveInProgress, 3000);
      return () => clearInterval(interval);
    }
  }, [sessionDrafts, currentDraftId]);

  // Update handleCreateSession to delete draft on success
  const handleCreateSessionWithDraftCleanup = async () => {
    const originalCreateSession = handleCreateSession;
    
    try {
      await originalCreateSession();
      
      // If session creation was successful and we have a current draft, delete it
      // but preserve the video since the session was saved successfully
      if (currentDraftId) {
        try {
          await cancelSessionDraft(currentDraftId, true); // preserveVideo = true
          setCurrentDraftId(null);
          // Remove draft from local state instead of refetching
          setSessionDrafts(prevDrafts => prevDrafts.filter(d => d.draft_id !== currentDraftId));
        } catch (error) {
          console.error('Error deleting draft after session creation:', error);
          // Don't show error to user since session was created successfully
        }
      }
      
      // Reset all fields including draft-specific ones
      resetAllFields();
      setAsyncSessionTitle('');
      setAsyncSessionDescription('');
      
      // Reset the saved state since we're starting fresh
      lastSavedState.current = null;
    } catch (error) {
      // Error already handled in original function
      throw error;
    }
  };

  // 1. Add state for sidebar navigation
  const [activeSection, setActiveSection] = useState<'patient-info' | 'sessions' | 'new-session' | 'exercises' | 'modules' | 'progress' | 'ai-chat'>('patient-info');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Cargando información del paciente...</div>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <div className="text-lg mb-4">Paciente no encontrado</div>
          <Button onClick={() => navigate('/dashboard/terapeuta/pacientes')}>
            Volver a Mis Pacientes
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 flex flex-col md:flex-row">
      {/* Sidebar */}
      <div className="md:w-64 w-full md:block flex-shrink-0">
        {/* Mobile Hamburger */}
        <div className="md:hidden flex items-center mb-4">
          <Button variant="ghost" onClick={() => setSidebarOpen(!sidebarOpen)} className="mr-2 p-2">
            <Menu className="w-6 h-6" />
          </Button>
          <h1 className="text-2xl font-bold">Detalle del Paciente</h1>
        </div>
        {/* Sidebar content */}
        <nav className={`bg-white border rounded-lg shadow-md md:shadow-none md:border-0 md:rounded-none md:bg-transparent md:sticky md:top-8 z-20 ${sidebarOpen ? 'block' : 'hidden'} md:block`}>
          <ul className="space-y-2 p-4 md:p-0">
            <li>
              <Button variant={activeSection === 'patient-info' ? 'default' : 'ghost'} className="w-full justify-start" onClick={() => { setActiveSection('patient-info'); setSidebarOpen(false); }}>
                <User className="w-4 h-4 mr-2" />
                Información del Paciente
              </Button>
            </li>
            <li>
              <Button variant={activeSection === 'sessions' ? 'default' : 'ghost'} className="w-full justify-start" onClick={() => { setActiveSection('sessions'); setSidebarOpen(false); }}>
                Sesiones
              </Button>
            </li>
            <li>
              <Button variant={activeSection === 'new-session' ? 'default' : 'ghost'} className="w-full justify-start" onClick={() => { setActiveSection('new-session'); setSidebarOpen(false); }}>
                Nueva Sesión
              </Button>
            </li>
            <li>
              <Button variant={activeSection === 'exercises' ? 'default' : 'ghost'} className="w-full justify-start" onClick={() => { setActiveSection('exercises'); setSidebarOpen(false); }}>
                Ejercicios
              </Button>
            </li>
            <li>
              <Button variant={activeSection === 'modules' ? 'default' : 'ghost'} className="w-full justify-start" onClick={() => { setActiveSection('modules'); setSidebarOpen(false); }}>
                Módulos
              </Button>
            </li>
            <li>
              <Button variant={activeSection === 'progress' ? 'default' : 'ghost'} className="w-full justify-start" onClick={() => { setActiveSection('progress'); setSidebarOpen(false); }}>
                Progreso
              </Button>
            </li>
            <li>
              <Button variant={activeSection === 'ai-chat' ? 'default' : 'ghost'} className="w-full justify-start" onClick={() => { setActiveSection('ai-chat'); setSidebarOpen(false); }}>
                AI Chat
              </Button>
            </li>
          </ul>
        </nav>
      </div>
      {/* Main content */}
      <div className="flex-1 md:ml-8 mt-6 md:mt-0">
        {activeSection === 'patient-info' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="w-5 h-5 mr-2" />
                  Información del Paciente
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Personal Information */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold border-b pb-2">Información Personal</h3>
                    <div className="space-y-3">
                      <div>
                        <span className="font-medium text-gray-600">Nombre completo:</span>
                        <div className="mt-1">{patient.nombre} {patient.apellido}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600">Email:</span>
                        <div className="mt-1">{patient.email}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600">Teléfono:</span>
                        <div className="mt-1">{patient.telefono || patient.telefono_paciente || 'No especificado'}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600">Edad:</span>
                        <div className="mt-1">{patient.edad ? `${patient.edad} años` : 'No especificada'}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600">Estado civil:</span>
                        <div className="mt-1">{patient.estado_civil || 'No especificado'}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600">Profesión/Ocupación:</span>
                        <div className="mt-1">{patient.profesion_ocupacion || 'No especificada'}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600">Nivel de escolaridad:</span>
                        <div className="mt-1">{patient.nivel_escolaridad || 'No especificado'}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600">Fecha de nacimiento:</span>
                        <div className="mt-1">{patient.fecha_nacimiento ? new Date(patient.fecha_nacimiento).toLocaleDateString() : 'No especificada'}</div>
                      </div>
                    </div>
                  </div>

                  {/* Therapy Information */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold border-b pb-2">Información de Terapia</h3>
                    <div className="space-y-3">
                      <div>
                        <span className="font-medium text-gray-600">Fecha de ingreso:</span>
                        <div className="mt-1">{patient.fecha_ingreso ? new Date(patient.fecha_ingreso).toLocaleDateString() : 'No especificada'}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600">Estado de terapia:</span>
                        <div className="mt-1">{patient.estado_terapia || 'No especificado'}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600">Tipo de servicio:</span>
                        <div className="mt-1">{patient.tipo_servicio || 'No especificado'}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600">Total de sesiones:</span>
                        <div className="mt-1">{patient.total_sesiones}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600">Tiempo total:</span>
                        <div className="mt-1">{patient.total_tiempo_minutos} minutos</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600">Última sesión:</span>
                        <div className="mt-1">{patient.ultima_sesion ? new Date(patient.ultima_sesion).toLocaleDateString() : 'No registrada'}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600">Próxima cita:</span>
                        <div className="mt-1">{patient.proxima_cita ? new Date(patient.proxima_cita).toLocaleDateString() : 'No programada'}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Experience Information */}
                <div className="mt-8">
                  <h3 className="text-lg font-semibold border-b pb-2 mb-4">Experiencia Previa</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className={`w-5 h-5 ${patient.ha_hecho_terapia ? 'text-green-600' : 'text-gray-400'}`} />
                      <span>Ha hecho terapia anteriormente</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <CheckCircle className={`w-5 h-5 ${patient.ha_hecho_psicodelicos ? 'text-green-600' : 'text-gray-400'}`} />
                      <span>Ha hecho psicodélicos</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <CheckCircle className={`w-5 h-5 ${patient.ha_hecho_constelaciones ? 'text-green-600' : 'text-gray-400'}`} />
                      <span>Ha hecho constelaciones</span>
                    </div>
                  </div>
                </div>

                {/* Therapy Details */}
                {(patient.propuesta_terapia || patient.objetivos_terapia || patient.plan_tratamiento || patient.notas_terapeuticas) && (
                  <div className="mt-8 space-y-4">
                    <h3 className="text-lg font-semibold border-b pb-2">Detalles de Terapia</h3>
                    {patient.propuesta_terapia && (
                      <div>
                        <span className="font-medium text-gray-600">Propuesta de terapia:</span>
                        <div className="mt-1 p-3 bg-gray-50 rounded-lg">{patient.propuesta_terapia}</div>
                      </div>
                    )}
                    {patient.objetivos_terapia && (
                      <div>
                        <span className="font-medium text-gray-600">Objetivos de terapia:</span>
                        <div className="mt-1 p-3 bg-gray-50 rounded-lg">{patient.objetivos_terapia}</div>
                      </div>
                    )}
                    {patient.plan_tratamiento && (
                      <div>
                        <span className="font-medium text-gray-600">Plan de tratamiento:</span>
                        <div className="mt-1 p-3 bg-gray-50 rounded-lg">{patient.plan_tratamiento}</div>
                      </div>
                    )}
                    {patient.notas_terapeuticas && (
                      <div>
                        <span className="font-medium text-gray-600">Notas terapéuticas:</span>
                        <div className="mt-1 p-3 bg-gray-50 rounded-lg">{patient.notas_terapeuticas}</div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
        {activeSection === 'sessions' && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Sessions List */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Calendar className="w-5 h-5 mr-2" />
                    Historial de Sesiones ({sessions?.length || 0})
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!sessions || sessions.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No hay sesiones registradas para este paciente
                  </div>
                ) : (
                  <div className="space-y-3">
                    {sessions.map((session) => (
                      <div 
                        key={session.id} 
                        className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                          selectedSession?.id === session.id ? 'bg-blue-50 border-blue-200' : 'hover:bg-gray-50'
                        }`}
                        onClick={() => handleSessionClick(session)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            {getSessionTypeInfo(session).icon === 'brain' ? (
                              <Brain className="w-5 h-5 text-blue-600" />
                            ) : (
                              <Leaf className="w-5 h-5 text-green-600" />
                            )}
                            <div>
                              <div className="font-medium">
                                Sesión #{session.numero_sesion}
                              </div>
                              <div className="text-sm text-gray-500 capitalize">
                                {getSessionTypeInfo(session).name}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <div className="flex items-center text-sm text-gray-500 mr-2">
                              <Clock className="w-4 h-4 mr-1" />
                              {new Date(session.fecha).toLocaleDateString()}
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => handleEditSessionClick(session, e)}
                              className="p-2 h-8 w-8 hover:bg-blue-100 hover:text-blue-600"
                              title="Editar sesión"
                            >
                              <Settings className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => handleDeleteSessionClick(session, e)}
                              className="p-2 h-8 w-8 hover:bg-red-100 hover:text-red-600"
                              title="Eliminar sesión"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Session Details */}
            <Card>
              <CardHeader>
                <CardTitle>Detalles de la Sesión</CardTitle>
              </CardHeader>
              <CardContent>
                {selectedSession ? (
                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      {getSessionTypeInfo(selectedSession).icon === 'brain' ? (
                        <Brain className="w-5 h-5 text-blue-600" />
                      ) : (
                        <Leaf className="w-5 h-5 text-green-600" />
                      )}
                      <h3 className="text-lg font-semibold">
                        Sesión #{selectedSession.numero_sesion} - {getSessionTypeInfo(selectedSession).name}
                      </h3>
                    </div>
                    
                    <div className="space-y-6">
                      {/* Basic Session Information */}
                      <div className="grid grid-cols-1 gap-4">
                        <div>
                          <span className="font-medium text-gray-600">Fecha:</span>
                          <div>{new Date(selectedSession.fecha).toLocaleDateString()}</div>
                        </div>
                        
                        <div>
                          <span className="font-medium text-gray-600">Tipo de Sesión:</span>
                          <div className="flex items-center mt-1">
                            <Badge variant="outline" className="bg-blue-50 text-blue-700">
                              {getSessionTypeInfo(selectedSession).name}
                            </Badge>
                            {!getSessionTypeInfo(selectedSession).isLegacy && (
                              <Badge variant="outline" className="ml-2 bg-purple-50 text-purple-700">
                                Personalizada
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Basic Session Fields - Always show if they have content */}
                      {(selectedSession.notas || selectedSession.temas_importantes || selectedSession.intencion || selectedSession.observaciones) && (
                        <div className="border-t pt-4">
                          <h4 className="font-semibold mb-4 flex items-center text-lg">
                            <FileText className="w-5 h-5 mr-2" />
                            Información Básica de la Sesión
                          </h4>
                          
                          <div className="space-y-4">
                            {selectedSession.notas && (
                              <div>
                                <h5 className="font-medium mb-2 text-gray-700">Notas de la Sesión</h5>
                                <div className="bg-gray-50 p-4 rounded-lg">
                                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                                    {selectedSession.notas}
                                  </p>
                                </div>
                              </div>
                            )}
                            
                            {selectedSession.temas_importantes && (
                              <div>
                                <h5 className="font-medium mb-2 text-gray-700">Temas Importantes</h5>
                                <div className="bg-blue-50 p-4 rounded-lg">
                                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                                    {selectedSession.temas_importantes}
                                  </p>
                                </div>
                              </div>
                            )}
                            
                            {selectedSession.intencion && (
                              <div>
                                <h5 className="font-medium mb-2 text-gray-700">Intención</h5>
                                <div className="bg-green-50 p-4 rounded-lg">
                                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                                    {selectedSession.intencion}
                                  </p>
                                </div>
                              </div>
                            )}
                            
                            {selectedSession.observaciones && (
                              <div>
                                <h5 className="font-medium mb-2 text-gray-700">Observaciones</h5>
                                <div className="bg-gray-50 p-4 rounded-lg">
                                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                                    {selectedSession.observaciones}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Custom Fields from campos_datos */}
                      {selectedSession.campos_datos && Object.keys(selectedSession.campos_datos).length > 0 && (
                        <div className="border-t pt-4">
                          <h4 className="font-semibold mb-4 flex items-center text-lg">
                            <Settings className="w-5 h-5 mr-2" />
                            Campos Personalizados
                          </h4>
                          
                          <div className="space-y-4">
                            {Object.entries(selectedSession.campos_datos).map(([fieldName, fieldValue]) => (
                              <div key={fieldName}>
                                <h5 className="font-medium mb-2 text-gray-700">{fieldName}</h5>
                                <div className="bg-purple-50 p-4 rounded-lg">
                                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                                    {typeof fieldValue === 'object' ? JSON.stringify(fieldValue, null, 2) : String(fieldValue)}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Video URL Section */}
                      {selectedSession.video_url && (
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold flex items-center">
                              <Video className="w-4 h-4 mr-2" />
                              Video de la Sesión
                            </h4>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                try {
                                  const response = await apiGet(`/sesiones/${selectedSession.id}/download-video`) as {
                                    download_url: string;
                                    filename: string;
                                    message: string;
                                  };
                                  
                                  // Create a temporary link and trigger download
                                  const link = document.createElement('a');
                                  link.href = response.download_url;
                                  link.download = response.filename;
                                  document.body.appendChild(link);
                                  link.click();
                                  document.body.removeChild(link);
                                  
                                  toast.success("Descarga iniciada", {
                                    description: `Descargando ${response.filename}`,
                                    duration: 3000,
                                  });
                                } catch (error) {
                                  console.error('Error downloading video:', error);
                                  toast.error("Error al descargar el video", {
                                    description: "Por favor intenta de nuevo",
                                    duration: 4000,
                                  });
                                }
                              }}
                              className="flex items-center gap-2"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                              Ver Video
                            </Button>
                          </div>
                          <FilePreview
                            url={selectedSession.video_url}
                            title="Video de la Sesión"
                            compact={true}
                            showTitle={false}
                          />
                        </div>
                      )}

                      {/* Transcription Section */}
                      {selectedSession.transcripcion && (
                        <div>
                          <h4 className="font-semibold mb-2 flex items-center">
                            <FileText className="w-4 h-4 mr-2" />
                            Transcripción Automática
                          </h4>
                          <div className="bg-gray-50 p-4 rounded-lg max-h-60 overflow-y-auto">
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">
                              {selectedSession.transcripcion}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Show message if video exists but no transcription */}
                      {selectedSession.video_url && !selectedSession.transcripcion && (
                        <div>
                          <h4 className="font-semibold mb-2 flex items-center">
                            <FileText className="w-4 h-4 mr-2" />
                            Transcripción
                          </h4>
                          <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg">
                            <p className="text-sm text-yellow-800">
                              La transcripción automática estará disponible en breve para esta sesión.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Number of Speakers - Only show if video and transcript exist */}
                      {selectedSession.video_url && selectedSession.transcripcion && selectedSession.num_voces && (
                        <div>
                          <h4 className="font-semibold mb-2 flex items-center">
                            <Users className="w-4 h-4 mr-2" />
                            Configuración de Transcripción
                          </h4>
                          <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg">
                            <p className="text-sm text-blue-800">
                              <span className="font-medium">Número de voces detectadas:</span> {selectedSession.num_voces}
                              {selectedSession.num_voces === 1 && " (solo paciente)"}
                              {selectedSession.num_voces === 2 && " (paciente + terapeuta)"}
                              {selectedSession.num_voces >= 3 && " (sesión grupal)"}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* AI Analysis Section */}
                      {selectedSession.transcripcion && (
                        <div>
                          <h4 className="font-semibold mb-2 flex items-center">
                            <Brain className="w-4 h-4 mr-2" />
                            Análisis de IA
                          </h4>
                          {selectedSession.analisis_ia ? (
                            <div className="space-y-4">
                              <div>
                                <h5 className="font-medium mb-2 text-gray-700">Análisis Original (Solo para Terapeuta)</h5>
                                <div className="bg-purple-50 border border-purple-200 p-4 rounded-lg">
                                  <div className="prose prose-sm max-w-none">
                                    <div 
                                      className="text-sm leading-relaxed whitespace-pre-wrap"
                                      dangerouslySetInnerHTML={{ 
                                        __html: selectedSession.analisis_ia.replace(/\n/g, '<br/>') 
                                      }}
                                    />
                                  </div>
                                </div>
                              </div>
                              
                              {selectedSession.analisis_ia_paciente && (
                                <div>
                                  <h5 className="font-medium mb-2 text-gray-700">Análisis para Paciente</h5>
                                  <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                                    <div className="prose prose-sm max-w-none">
                                      <div 
                                        className="text-sm leading-relaxed whitespace-pre-wrap"
                                        dangerouslySetInnerHTML={{ 
                                          __html: selectedSession.analisis_ia_paciente.replace(/\n/g, '<br/>') 
                                        }}
                                      />
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg">
                              <div className="flex items-center justify-between">
                                <p className="text-sm text-gray-600 mb-0">
                                  Genera un análisis profesional de esta sesión utilizando IA
                                </p>
                                <Button
                                  onClick={() => handleGenerateAnalysis(selectedSession.id)}
                                  disabled={isGeneratingAnalysis}
                                  size="sm"
                                  className="ml-4"
                                >
                                  {isGeneratingAnalysis ? (
                                    <>
                                      <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                                      Generando...
                                    </>
                                  ) : (
                                    <>
                                      <Brain className="w-3 h-3 mr-2" />
                                      Generar Análisis
                                    </>
                                  )}
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Session Timestamps */}
                      <div className="pt-4 border-t">
                        <div className="text-xs text-gray-500 space-y-1">
                          <div>
                            <span className="font-medium">Creada:</span> {new Date(selectedSession.created_at).toLocaleString()}
                          </div>
                          <div>
                            <span className="font-medium">ID de sesión:</span> {selectedSession.id}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-gray-500 text-center py-8">
                    Selecciona una sesión para ver los detalles
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          </>
        )}
        {activeSection === 'new-session' && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Session Drafts List */}
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center">
                      <Clock className="w-5 h-5 mr-2" />
                      Sesiones en Procesamiento
                    </CardTitle>
                    {currentDraftId && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleNewSession}
                        className="text-green-600 hover:text-green-700 border-green-200 hover:border-green-300"
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Nueva
                      </Button>
                    )}
                  </div>
                  <CardDescription>
                    Borradores de sesiones guardados automáticamente
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {isDraftsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin" />
                      <span className="ml-2">Cargando borradores...</span>
                    </div>
                  ) : sessionDrafts.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Clock className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p className="text-sm">No hay sesiones en procesamiento</p>
                      <p className="text-xs text-gray-400 mt-1">Comienza a escribir para crear un borrador automáticamente</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {sessionDrafts.map((draft) => {
                        // Debug logging for draft structure
                        if (!draft.draft_id) {
                          console.warn('Draft missing draft_id:', draft);
                        }
                        
                        return (
                          <div
                            key={draft.draft_id || `draft-${Math.random()}`}
                            onClick={() => {
                              // Debounce rapid clicks and prevent loading when disabled
                              if (!isLoadingDraft && currentDraftId !== draft.draft_id) {
                                handleSelectDraft(draft);
                              }
                            }}
                            className={`p-4 border rounded-lg transition-all relative ${
                              isLoadingDraft 
                                ? 'cursor-wait opacity-60 pointer-events-none'
                                : currentDraftId === draft.draft_id 
                                ? 'ring-2 ring-blue-500 bg-blue-100 border-blue-300 shadow-md cursor-pointer'
                                : draft.estado === 'completado' 
                                ? 'bg-green-50 border-green-200 hover:bg-green-100 cursor-pointer' 
                                : draft.estado === 'fallido'
                                ? 'bg-red-50 border-red-200 hover:bg-red-100 cursor-pointer'
                                : draft.estado === 'cancelado'
                                ? 'bg-gray-50 border-gray-200 hover:bg-gray-100 cursor-pointer'
                                : 'bg-white border-gray-200 hover:bg-gray-50 cursor-pointer'
                            }`}
                          >
                          {currentDraftId === draft.draft_id && (
                            <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full border-2 border-white"></div>
                          )}
                          {isLoadingDraft && currentDraftId === draft.draft_id && (
                            <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-75 rounded-lg">
                              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                            </div>
                          )}
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-sm truncate">
                                {draft.titulo || `Nueva Sesión`}
                              </h4>
                              <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                                {draft.descripcion || 'Sin descripción'}
                              </p>
                              <div className="flex items-center mt-2 space-x-2">
                                <div className="flex items-center">
                                  {draft.estado === 'completado' && (
                                    <CheckCircle className="w-4 h-4 text-green-600" />
                                  )}
                                  {draft.estado === 'fallido' && (
                                    <XCircle className="w-4 h-4 text-red-600" />
                                  )}
                                  {!['completado', 'fallido', 'cancelado'].includes(draft.estado) && (
                                    <Clock className="w-4 h-4 text-blue-600" />
                                  )}
                                </div>
                                <span className={`text-xs ${getProgressColorClass(draft.estado)}`}>
                                  {getProgressStatusMessage(draft.estado, draft.progreso)}
                                </span>
                              </div>
                              {draft.progreso > 0 && draft.progreso < 100 && !['completado', 'fallido'].includes(draft.estado) && (
                                <div className="mt-2">
                                  <Progress value={draft.progreso} className="h-1" />
                                </div>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => handleCancelDraft(draft.draft_id, e)}
                              className="ml-2 p-1 h-auto w-auto hover:bg-red-100 hover:text-red-600"
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  )}
                  
                  {/* Draft Save Status */}
                  {(isSavingDraft || lastSaveTime) && (
                    <div className="mt-4 pt-4 border-t">
                      <div className="flex items-center text-xs text-gray-500">
                        {isSavingDraft ? (
                          <>
                            <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                            Guardando borrador...
                          </>
                        ) : lastSaveTime ? (
                          <>
                            <CheckCircle className="w-3 h-3 mr-1 text-green-500" />
                            Guardado: {lastSaveTime.toLocaleTimeString()}
                          </>
                        ) : null}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Column: Session Form */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center">
                        <Plus className="w-5 h-5 mr-2" />
                        {currentDraftId ? 'Editando Borrador' : 'Crear Nueva Sesión'} para {patient.nombre} {patient.apellido}
                      </CardTitle>
                      {currentDraftId && (
                        <CardDescription>
                          Los cambios se guardan automáticamente cada segundo
                        </CardDescription>
                      )}
                    </div>
                    {currentDraftId && (
                      <Button
                        variant="outline"
                        size="sm"
                                                 onClick={async () => {
                           if (currentDraftId) {
                             const currentDraft = sessionDrafts.find(d => d.draft_id === currentDraftId);
                             if (currentDraft) {
                               await handleSelectDraft(currentDraft, true); // Force reload
                               toast.success("Borrador actualizado", {
                                 description: "Los datos más recientes han sido cargados."
                               });
                             }
                           }
                         }}
                        disabled={isLoadingDraft || isSavingDraft}
                        className="flex items-center gap-2"
                      >
                        {isLoadingDraft ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                        )}
                        Actualizar
                      </Button>
                    )}
                  </div>
                </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="sessionType">Tipo de Sesión</Label>
                    <Select
                      value={sessionType}
                      onValueChange={(value: SessionType) => {
                        setSessionType(value);
                        // Create initial draft when session type is selected
                        createInitialDraft(value);
                        
                        // Check if this is a custom session type
                        const sessionTypeOption = getAvailableSessionTypes().find(type => type.value === value);
                        if (sessionTypeOption?.isCustom) {
                          setSelectedSessionType(sessionTypeOption.tipoSesion || null);
                          setDynamicFieldsData({});
                        } else {
                          setSelectedSessionType(null);
                          setDynamicFieldsData({});
                        }
                      }}
                      disabled={sessionFormLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona el tipo de sesión" />
                      </SelectTrigger>
                      <SelectContent>
                        {getAvailableSessionTypes().map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {isFormVisible && (
                    <>
                      <div>
                        <Label htmlFor="date">Fecha</Label>
                        <Input
                          type="date"
                          id="date"
                          value={fecha}
                          onChange={(e) => setFecha(e.target.value)}
                          disabled={sessionFormLoading}
                        />
                      </div>

                      <div>
                        <Label htmlFor="sessionTitle">Título de la Sesión</Label>
                        <Input
                          type="text"
                          id="sessionTitle"
                          value={asyncSessionTitle}
                          onChange={(e) => setAsyncSessionTitle(e.target.value)}
                          placeholder="Título descriptivo de la sesión..."
                          disabled={sessionFormLoading}
                        />
                      </div>

                      <div>
                        <Label htmlFor="sessionDescription">Descripción</Label>
                        <Textarea
                          id="sessionDescription"
                          value={asyncSessionDescription}
                          onChange={(e) => setAsyncSessionDescription(e.target.value)}
                          placeholder="Descripción breve de la sesión..."
                          disabled={sessionFormLoading}
                          rows={2}
                        />
                      </div>

                      <div>
                        <Label htmlFor="numSpeakers" className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          Número de Voces en el Video
                        </Label>
                        <Select
                          value={numSpeakers.toString()}
                          onValueChange={(value) => {
                            console.log("🔄 numSpeakers changing from", numSpeakers, "to", parseInt(value));
                            setNumSpeakers(parseInt(value));
                          }}
                          disabled={sessionFormLoading}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona el número de voces" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1">1 voz (solo paciente)</SelectItem>
                            <SelectItem value="2">2 voces (paciente + terapeuta)</SelectItem>
                            <SelectItem value="3">3 voces (sesión grupal)</SelectItem>
                            <SelectItem value="4">4 voces (sesión grupal)</SelectItem>
                            <SelectItem value="32">5+ voces (sesión grupal)</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-sm text-gray-600 mt-1">
                          Esto ayuda a mejorar la precisión de la transcripción automática
                        </p>
                      </div>

                      {/* Basic Session Information Fields */}
                      <div className="border-t pt-4 mt-4">
                        <h3 className="text-lg font-semibold mb-4 flex items-center">
                          <FileText className="w-5 h-5 mr-2" />
                          Información Básica de la Sesión
                        </h3>
                        
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="notas">Notas de la Sesión</Label>
                            <Textarea
                              id="notas"
                              value={notas}
                              onChange={(e) => setNotas(e.target.value)}
                              placeholder="Escribe las notas generales de la sesión..."
                              disabled={sessionFormLoading}
                              rows={3}
                            />
                          </div>
                          
                          <div>
                            <Label htmlFor="temasImportantes">Temas Importantes</Label>
                            <Textarea
                              id="temasImportantes"
                              value={temasImportantes}
                              onChange={(e) => setTemasImportantes(e.target.value)}
                              placeholder="Escribe los temas importantes tratados..."
                              disabled={sessionFormLoading}
                              rows={3}
                            />
                          </div>
                          
                          <div>
                            <Label htmlFor="intencion">Intención</Label>
                            <Textarea
                              id="intencion"
                              value={intencion}
                              onChange={(e) => setIntencion(e.target.value)}
                              placeholder="Escribe la intención de la sesión..."
                              disabled={sessionFormLoading}
                              rows={3}
                            />
                          </div>
                          
                          <div>
                            <Label htmlFor="observaciones">Observaciones</Label>
                            <Textarea
                              id="observaciones"
                              value={observaciones}
                              onChange={(e) => setObservaciones(e.target.value)}
                              placeholder="Escribe observaciones adicionales..."
                              disabled={sessionFormLoading}
                              rows={3}
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Session Type Specific Fields */}
            {selectedSessionType && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Settings className="w-5 h-5 mr-2" />
                    Campos Específicos: {selectedSessionType.nombre}
                  </CardTitle>
                  {selectedSessionType.descripcion && (
                    <CardDescription>{selectedSessionType.descripcion}</CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {selectedSessionType.campos.map((campo, index) => (
                      <div key={`${campo.nombre}-${index}`}>
                        <Label htmlFor={`dynamic-${campo.nombre}`}>
                          {campo.nombre}
                          {campo.requerido && <span className="text-red-500 ml-1">*</span>}
                        </Label>
                        
                        {campo.tipo === 'text' && (
                          <Input
                            id={`dynamic-${campo.nombre}`}
                            value={dynamicFieldsData[campo.nombre] || ''}
                            onChange={(e) => setDynamicFieldsData(prev => ({
                              ...prev,
                              [campo.nombre]: e.target.value
                            }))}
                            placeholder={campo.placeholder}
                            disabled={sessionFormLoading}
                          />
                        )}
                        
                        {campo.tipo === 'textarea' && (
                          <Textarea
                            id={`dynamic-${campo.nombre}`}
                            value={dynamicFieldsData[campo.nombre] || ''}
                            onChange={(e) => setDynamicFieldsData(prev => ({
                              ...prev,
                              [campo.nombre]: e.target.value
                            }))}
                            placeholder={campo.placeholder}
                            disabled={sessionFormLoading}
                            rows={3}
                          />
                        )}
                        
                        {campo.tipo === 'number' && (
                          <Input
                            type="number"
                            id={`dynamic-${campo.nombre}`}
                            value={dynamicFieldsData[campo.nombre] || ''}
                            onChange={(e) => setDynamicFieldsData(prev => ({
                              ...prev,
                              [campo.nombre]: parseFloat(e.target.value)
                            }))}
                            placeholder={campo.placeholder}
                            disabled={sessionFormLoading}
                          />
                        )}
                        
                        {campo.tipo === 'select' && campo.opciones && (
                          <Select
                            value={dynamicFieldsData[campo.nombre] || ''}
                            onValueChange={(value) => setDynamicFieldsData(prev => ({
                              ...prev,
                              [campo.nombre]: value
                            }))}
                            disabled={sessionFormLoading}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder={campo.placeholder || `Selecciona ${campo.nombre}`} />
                            </SelectTrigger>
                            <SelectContent>
                              {campo.opciones.map((opcion, opcionIndex) => (
                                <SelectItem key={opcionIndex} value={opcion}>
                                  {opcion}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                        
                        {campo.tipo === 'checkbox' && (
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              id={`dynamic-${campo.nombre}`}
                              checked={dynamicFieldsData[campo.nombre] || false}
                              onCheckedChange={(checked) => setDynamicFieldsData(prev => ({
                                ...prev,
                                [campo.nombre]: checked
                              }))}
                              disabled={sessionFormLoading}
                            />
                            <Label htmlFor={`dynamic-${campo.nombre}`}>
                              {campo.placeholder || campo.nombre}
                            </Label>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Video Upload Section */}
            {isFormVisible && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Video className="w-5 h-5 mr-2" />
                  Video de la Sesión (Opcional)
                </CardTitle>
                <CardDescription>
                  Sube un video para transcripción automática y análisis con IA
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">

                  <VideoUpload
                    ref={videoUploadRef}
                    patientName={`${patient.nombre} ${patient.apellido}`}
                    sessionDate={fecha}
                    sessionType={sessionType}
                    numSpeakers={numSpeakers}
                    onDurationComputed={(m) => setVideoDurationMinutes(m)}
                    onUploadStart={handleVideoUploadStart}
                    onVideoUploaded={handleVideoUploaded}
                    onUploadComplete={handleVideoUploadComplete}
                    onUploadError={handleVideoUploadError}
                    onStartBackgroundTranscription={startBackgroundTranscription}
                    disabled={sessionFormLoading || !currentDraftId}
                    existingVideoUrl={videoUrl || undefined}
                    existingFileKey={videoFileKey || undefined}
                    existingTranscript={transcriptPreview || undefined}
                    existingAnalysis={analysisPreview || undefined}
                    therapistId={user?.id}
                    patientId={id}
                  />

                  
                  {/* Video Upload Status */}
                  {videoUrl && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                      <div className="flex items-center space-x-2 text-sm text-green-800">
                        <CheckCircle className="w-4 h-4" />
                        <span>Video subido correctamente</span>
                      </div>
                      <p className="text-xs text-green-600 mt-1">
                        Puedes guardar la sesión ahora o generar la transcripción automática primero.
                      </p>
                    </div>
                  )}
                  
                  {/* Transcription Loading */}
                  {isTranscriptLoading && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <div className="flex items-center space-x-2 text-sm text-blue-800">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Generando transcripción automática en segundo plano...</span>
                      </div>
                      <p className="text-xs text-blue-600 mt-1">
                        La transcripción aparecerá automáticamente cuando esté lista. Puedes guardar la sesión mientras tanto.
                      </p>
                    </div>
                  )}
                  
                  {/* Transcript Preview */}
                  {transcriptPreview && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-semibold">Transcripción Generada</Label>
                        <span className="text-xs text-gray-500">Puedes editar si es necesario</span>
                      </div>
                      <Textarea
                        value={transcriptPreview}
                        onChange={(e) => setTranscriptPreview(e.target.value)}
                        placeholder="Transcripción del video..."
                        className="min-h-[120px]"
                        disabled={sessionFormLoading}
                      />
                      <div className="text-xs text-gray-600">
                        Esta transcripción se guardará automáticamente con la sesión.
                      </div>
                    </div>
                  )}

                  {/* AI Analysis Section */}
                  {transcriptPreview && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-semibold flex items-center">
                          <Brain className="w-4 h-4 mr-2" />
                          Análisis de IA
                        </Label>
                        {!analysisPreview && (
                          <Button
                            onClick={handleGenerateAnalysisPreview}
                            disabled={isGeneratingAnalysis || sessionFormLoading}
                            size="sm"
                            variant="outline"
                          >
                            {isGeneratingAnalysis ? (
                              <>
                                <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                                Generando...
                              </>
                            ) : (
                              <>
                                <Brain className="w-3 h-3 mr-2" />
                                Generar Análisis
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                      
                      {analysisPreview ? (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label className="text-sm font-semibold">Análisis Original (Solo para Terapeuta)</Label>
                            <Textarea
                              value={analysisPreview}
                              onChange={(e) => setAnalysisPreview(e.target.value)}
                              placeholder="Análisis de IA de la sesión..."
                              className="min-h-[120px]"
                              disabled={sessionFormLoading}
                            />
                            <div className="text-xs text-gray-600">
                              Esta es la versión original del análisis que solo verás tú.
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            <Label className="text-sm font-semibold">Análisis para el Paciente</Label>
                            <Textarea
                              value={patientAnalysisPreview}
                              onChange={(e) => setPatientAnalysisPreview(e.target.value)}
                              placeholder="Edita esta versión para que sea más comprensible para el paciente..."
                              className="min-h-[120px]"
                              disabled={sessionFormLoading}
                            />
                            <div className="text-xs text-gray-600">
                              Esta versión será la única visible para el paciente.
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg">
                          <p className="text-sm text-gray-600">
                            Genera un análisis profesional de esta sesión utilizando IA basado en la transcripción y los datos de la sesión. El análisis se creará en dos versiones: una original para ti y otra editada para el paciente.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                  

                </div>
              </CardContent>
            </Card>
            )}

            {/* Action Buttons */}
            {isFormVisible && (
            <div className="flex gap-3 mt-6">
              {currentDraftId && (
                <Button
                  variant="outline"
                  onClick={handleNewSession}
                  disabled={sessionFormLoading}
                  className="flex-1"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Nueva Sesión
                </Button>
              )}
              
              <Button
                className="flex-1"
                onClick={handleCreateSessionWithDraftCleanup}
                disabled={sessionFormLoading || isVideoUploading || !sessionType}
              >
                {sessionFormLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Guardando...
                  </>
                ) : isVideoUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Subiendo video...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    {currentDraftId ? 'Finalizar y Guardar Sesión' : 'Guardar Sesión'}
                    {isTranscriptLoading && ' (Transcripción en progreso)'}
                  </>
                )}
              </Button>
            </div>
            )}

            {/* Save Status and Draft Info */}
            {isFormVisible && currentDraftId && (
              <div className="mt-3 text-sm text-gray-600 bg-blue-50 p-3 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {isSavingDraft ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Guardando borrador...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 text-green-600" />
                        <span>
                          Último guardado: {lastSaveTime ? new Date(lastSaveTime).toLocaleTimeString() : 'Nunca'}
                        </span>
                      </>
                    )}
                  </div>
                  <span className="text-xs">
                    ID: {currentDraftId.slice(0, 8)}...
                  </span>
                </div>
              </div>
            )}
            </div>
          </div>

          </>
        )}
        {activeSection === 'exercises' && (
          <>
            <Card>
            <CardHeader>
              <CardTitle className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center">
                  <FileText className="w-5 h-5 mr-2" />
                  <span className="break-words">Todos los Ejercicios ({getFilteredExercises().length})</span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Button
                    onClick={() => setIsCreateExerciseOpen(true)}
                    size="sm"
                    variant="outline"
                    className="flex-shrink-0"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    <span className="hidden xs:inline">Crear Ejercicio</span>
                    <span className="xs:hidden">Crear</span>
                  </Button>
                  <Button
                    onClick={() => {
                      fetchAvailableExercises();
                      setIsAssignExerciseOpen(true);
                    }}
                    size="sm"
                    className="flex-shrink-0"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    <span className="hidden xs:inline">Asignar Ejercicio</span>
                    <span className="xs:hidden">Asignar</span>
                  </Button>
                </div>
              </CardTitle>
              
              {/* Filter Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-4">
                <div className="flex items-center space-x-1">
                  <Filter className="w-4 h-4" />
                  <span className="text-sm">Filtrar:</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={exerciseFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setExerciseFilter('all')}
                    className="flex-shrink-0"
                  >
                    Todos ({unifiedExercises?.length || 0})
                  </Button>
                  <Button
                    variant={exerciseFilter === 'individual' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setExerciseFilter('individual')}
                    className="flex-shrink-0"
                  >
                    Individual ({unifiedExercises?.filter(ex => ex.source === 'individual').length || 0})
                  </Button>
                  <Button
                    variant={exerciseFilter === 'modules' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setExerciseFilter('modules')}
                    className="flex-shrink-0"
                  >
                    Módulos ({unifiedExercises?.filter(ex => ex.source === 'module').length || 0})
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loadingProgress ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin mr-2" />
                  <span>Cargando ejercicios...</span>
                </div>
              ) : getFilteredExercises().length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Dumbbell className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No hay ejercicios {exerciseFilter === 'all' ? 'asignados' : exerciseFilter === 'individual' ? 'individuales' : 'de módulos'} para este paciente</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {getFilteredExercises().map((exercise) => (
                    <div 
                      key={`${exercise.source}-${exercise.id}`} 
                      className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-2">
                        <div 
                          className="flex-1 cursor-pointer min-w-0"
                          onClick={() => {
                            // Convert UnifiedExercise to Exercise for the detail modal
                            const exerciseDetail: Exercise = {
                              id: exercise.id,
                              titulo: exercise.titulo,
                              descripcion: exercise.descripcion,
                              categoria: exercise.categoria,
                              asignado_en: exercise.asignado_en,
                              archivo_url: exercise.archivo_url,
                              paciente_id: id || '',
                              terapeuta_id: user?.id || ''
                            };
                            setSelectedExerciseDetail(exerciseDetail);
                            setIsExerciseDetailOpen(true);
                          }}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                            <h4 className="font-medium break-words">{exercise.titulo}</h4>
                            <div className="flex flex-wrap gap-2">
                              <Badge 
                                variant="outline" 
                                className={
                                  exercise.source === 'individual' 
                                    ? "bg-blue-50 text-blue-700" 
                                    : "bg-green-50 text-green-700"
                                }
                              >
                                {exercise.source === 'individual' ? '📝 Individual' : `📚 ${exercise.moduleName}`}
                              </Badge>
                              {exercise.completado && (
                                <Badge variant="default" className="bg-green-100 text-green-800">
                                  ✓ Completado
                                </Badge>
                              )}
                            </div>
                          </div>
                          
                          {exercise.descripcion && (
                            <p className="text-sm text-gray-600 mb-2 break-words">{exercise.descripcion}</p>
                          )}
                          
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs text-gray-500">
                            <span>
                              Asignado: {new Date(exercise.asignado_en).toLocaleDateString()}
                            </span>
                            {exercise.completado && exercise.fecha_completado && (
                              <span>
                                Completado: {new Date(exercise.fecha_completado).toLocaleDateString()}
                              </span>
                            )}
                            {exercise.categoria && (
                              <Badge variant="outline" className="bg-purple-50 text-purple-700">
                                {exercise.categoria}
                              </Badge>
                            )}
                          </div>
                          
                          {exercise.notas_paciente && (
                            <div className="mt-2 p-2 bg-blue-50 rounded text-sm">
                              <span className="font-medium">Notas del paciente:</span> <span className="break-words">{exercise.notas_paciente}</span>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {exercise.completado ? (
                            <CheckCircle className="w-5 h-5 text-green-600" />
                          ) : (
                            <XCircle className="w-5 h-5 text-orange-600" />
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                if (exercise.source === 'individual') {
                                  await apiDelete(`/paciente-ejercicios/paciente/${patient.id}/ejercicio/${exercise.id}`);
                                  toast.success("Ejercicio individual desasignado correctamente");
                                } else {
                                  // For module exercises, we need to unassign the entire module
                                  await apiDelete(`/paciente-modulos/paciente/${patient.id}/modulo/${exercise.moduleId}`);
                                  toast.success("Módulo desasignado correctamente");
                                }
                                
                                // Refresh unified exercises data
                                refreshPatientProgress();
                                
                              } catch (error) {
                                console.error('Error removing exercise assignment:', error);
                                toast.error("Error al desasignar");
                              }
                            }}
                            title={exercise.source === 'individual' ? "Desasignar ejercicio" : "Desasignar módulo completo"}
                            className="flex-shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          </>
        )}
        {activeSection === 'modules' && (
          <>
            <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <BookOpen className="w-5 h-5 mr-2" />
                  Módulos Asignados ({modules?.length || 0})
                  <Badge variant="outline" className="ml-2 text-xs bg-blue-50 text-blue-700">
                    Ver ejercicios de módulos en la pestaña "Ejercicios"
                  </Badge>
                </div>
                <div className="flex space-x-2">
                  <Button
                    onClick={() => {
                      fetchAvailableExercises();
                      setIsCreateModuleOpen(true);
                    }}
                    size="sm"
                    variant="outline"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Crear Módulo
                  </Button>
                  <Button
                    onClick={() => {
                      fetchAvailableModules();
                      setIsAssignModuleOpen(true);
                    }}
                    size="sm"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Asignar Módulo
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!modules || modules.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No hay módulos asignados para este paciente
                </div>
              ) : (
                <div className="space-y-4">
                  {modules.map((module, index) => {
                    console.log(`Rendering module ${index}:`, module);
                    return (
                      <div 
                        key={module.id || index} 
                        className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div 
                            className="flex-1 cursor-pointer"
                            onClick={() => {
                              setSelectedModuleDetail(module);
                              fetchModuleExercises(module.id);
                              setIsModuleDetailOpen(true);
                            }}
                          >
                            <h4 className="font-medium">{module.titulo || 'Sin título'}</h4>
                            <span className="text-sm text-gray-500">
                              {module.asignado_en ? new Date(module.asignado_en).toLocaleDateString() : 'Sin fecha'}
                            </span>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                await apiDelete(`/paciente-modulos/paciente/${patient.id}/modulo/${module.id}`);
                                
                                // Remove from local state
                                setModules(modules.filter(m => m.id !== module.id));
                                
                                // Refresh unified exercises data
                                refreshPatientProgress();
                                
                                toast.success("Módulo desasignado correctamente");
                              } catch (error) {
                                console.error('Error removing module assignment:', error);
                                toast.error("Error al desasignar el módulo");
                              }
                            }}
                            title="Desasignar módulo"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        <div 
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedModuleDetail(module);
                            fetchModuleExercises(module.id);
                            setIsModuleDetailOpen(true);
                          }}
                        >
                          {module.descripcion && (
                            <p className="text-sm text-gray-600 mb-2">{module.descripcion}</p>
                          )}
                          {/* Debug info */}
                          <div className="text-xs text-gray-400 mt-2">
                            ID: {module.id} | Paciente ID: {module.paciente_id}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
          </>
        )}
        {activeSection === 'progress' && (
          <>
            <div className="space-y-6">
            {/* Progress Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-2">
                    <Dumbbell className="w-5 h-5 text-blue-600" />
                    <div>
                      <div className="text-2xl font-bold text-blue-600">
                        {unifiedExercises?.length || 0}
                      </div>
                      <div className="text-sm text-gray-600">
                        Total Ejercicios
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <div>
                      <div className="text-2xl font-bold text-green-600">
                        {unifiedExercises?.filter(ex => ex.completado).length || 0}
                      </div>
                      <div className="text-sm text-gray-600">
                        Completados
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-2">
                    <XCircle className="w-5 h-5 text-red-600" />
                    <div>
                      <div className="text-2xl font-bold text-red-600">
                        {unifiedExercises?.filter(ex => !ex.completado).length || 0}
                      </div>
                      <div className="text-sm text-gray-600">
                        Pendientes
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="w-5 h-5 text-purple-600" />
                    <div>
                      <div className="text-2xl font-bold text-purple-600">
                        {unifiedExercises?.length > 0 
                          ? Math.round((unifiedExercises.filter(ex => ex.completado).length / unifiedExercises.length) * 100)
                          : 0}%
                      </div>
                      <div className="text-sm text-gray-600">
                        Completado
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Progress Bar */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BarChart3 className="w-5 h-5 mr-2" />
                  Progreso General
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Progreso de Ejercicios</span>
                      <span>
                        {unifiedExercises?.filter(ex => ex.completado).length || 0} de {unifiedExercises?.length || 0}
                      </span>
                    </div>
                    <Progress 
                      value={unifiedExercises?.length > 0 
                        ? (unifiedExercises.filter(ex => ex.completado).length / unifiedExercises.length) * 100
                        : 0
                      } 
                      className="w-full"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Progress by Source */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Progreso por Fuente</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Individual Exercises Progress */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 bg-blue-500 rounded"></div>
                          <span className="text-sm font-medium">Ejercicios Individuales</span>
                        </div>
                        <span className="text-sm text-gray-600">
                          {unifiedExercises?.filter(ex => ex.source === 'individual' && ex.completado).length || 0}/
                          {unifiedExercises?.filter(ex => ex.source === 'individual').length || 0}
                        </span>
                      </div>
                      <Progress 
                        value={
                          unifiedExercises?.filter(ex => ex.source === 'individual').length > 0
                            ? (unifiedExercises.filter(ex => ex.source === 'individual' && ex.completado).length / 
                               unifiedExercises.filter(ex => ex.source === 'individual').length) * 100
                            : 0
                        }
                        className="w-full"
                      />
                    </div>

                    {/* Module Exercises Progress */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 bg-green-500 rounded"></div>
                          <span className="text-sm font-medium">Ejercicios de Módulos</span>
                        </div>
                        <span className="text-sm text-gray-600">
                          {unifiedExercises?.filter(ex => ex.source === 'module' && ex.completado).length || 0}/
                          {unifiedExercises?.filter(ex => ex.source === 'module').length || 0}
                        </span>
                      </div>
                      <Progress 
                        value={
                          unifiedExercises?.filter(ex => ex.source === 'module').length > 0
                            ? (unifiedExercises.filter(ex => ex.source === 'module' && ex.completado).length / 
                               unifiedExercises.filter(ex => ex.source === 'module').length) * 100
                            : 0
                        }
                        className="w-full"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Recent Completions */}
              <Card>
                <CardHeader>
                  <CardTitle>Ejercicios Completados Recientes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {unifiedExercises
                      ?.filter(ex => ex.completado && ex.fecha_completado)
                      .sort((a, b) => new Date(b.fecha_completado!).getTime() - new Date(a.fecha_completado!).getTime())
                      .slice(0, 5)
                      .map((exercise) => (
                        <div key={`${exercise.source}-${exercise.id}`} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex-1">
                            <div className="font-medium text-sm">{exercise.titulo}</div>
                            <div className="flex items-center space-x-2 mt-1">
                              <Badge 
                                variant="outline" 
                                className={
                                  exercise.source === 'individual' 
                                    ? "bg-blue-50 text-blue-700" 
                                    : "bg-green-50 text-green-700"
                                }
                              >
                                {exercise.source === 'individual' ? '📝 Individual' : `📚 ${exercise.moduleName}`}
                              </Badge>
                              <span className="text-xs text-gray-500">
                                {new Date(exercise.fecha_completado!).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        </div>
                      )) ?? (
                        <div className="text-center py-8 text-gray-500">
                          <CheckCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                          <p>No hay ejercicios completados aún</p>
                        </div>
                      )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Detailed Exercise List */}
            <Card>
              <CardHeader>
                <CardTitle className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <span className="break-words">Lista Detallada de Ejercicios</span>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="flex items-center space-x-1">
                      <Filter className="w-4 h-4" />
                      <span className="text-sm">Filtros:</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant={progressFilter === 'all' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setProgressFilter('all')}
                        className="flex-shrink-0"
                      >
                        Todos ({unifiedExercises?.length || 0})
                      </Button>
                      <Button
                        variant={progressFilter === 'completed' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setProgressFilter('completed')}
                        className="flex-shrink-0"
                      >
                        Completados ({unifiedExercises?.filter(ex => ex.completado).length || 0})
                      </Button>
                      <Button
                        variant={progressFilter === 'pending' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setProgressFilter('pending')}
                        className="flex-shrink-0"
                      >
                        Pendientes ({unifiedExercises?.filter(ex => !ex.completado).length || 0})
                      </Button>
                    </div>
                  </div>
                </CardTitle>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <span className="text-sm text-gray-600">Por fuente:</span>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant={progressSourceFilter === 'all' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setProgressSourceFilter('all')}
                      className="flex-shrink-0"
                    >
                      Todos
                    </Button>
                    <Button
                      variant={progressSourceFilter === 'individual' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setProgressSourceFilter('individual')}
                      className="flex-shrink-0"
                    >
                      Individual
                    </Button>
                    <Button
                      variant={progressSourceFilter === 'modules' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setProgressSourceFilter('modules')}
                      className="flex-shrink-0"
                    >
                      Módulos
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {loadingProgress ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin mr-2" />
                    <span>Cargando progreso...</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {unifiedExercises
                      ?.filter(exercise => {
                        if (progressFilter === 'completed') return exercise.completado;
                        if (progressFilter === 'pending') return !exercise.completado;
                        return true;
                      })
                      .filter(exercise => {
                        if (progressSourceFilter === 'individual') return exercise.source === 'individual';
                        if (progressSourceFilter === 'modules') return exercise.source === 'module';
                        return true;
                      })
                      .map((exercise) => (
                        <div key={`${exercise.source}-${exercise.id}`} className="border rounded-lg p-4">
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                                <h3 className="font-medium break-words">{exercise.titulo}</h3>
                                <div className="flex flex-wrap gap-2">
                                  <Badge 
                                    variant="outline" 
                                    className={
                                      exercise.source === 'individual' 
                                        ? "bg-blue-50 text-blue-700" 
                                        : "bg-green-50 text-green-700"
                                    }
                                  >
                                    {exercise.source === 'individual' ? '📝 Individual' : `📚 ${exercise.moduleName}`}
                                  </Badge>
                                  <Badge 
                                    variant={exercise.completado ? 'default' : 'secondary'}
                                    className={exercise.completado ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}
                                  >
                                    {exercise.completado ? 'Completado' : 'Pendiente'}
                                  </Badge>
                                </div>
                              </div>
                              
                              {exercise.descripcion && (
                                <p className="text-sm text-gray-600 mb-2 break-words">{exercise.descripcion}</p>
                              )}
                              
                              <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs text-gray-500">
                                <span>
                                  Asignado: {new Date(exercise.asignado_en).toLocaleDateString()}
                                </span>
                                {exercise.completado && exercise.fecha_completado && (
                                  <span>
                                    Completado: {new Date(exercise.fecha_completado).toLocaleDateString()}
                                  </span>
                                )}
                                {exercise.categoria && (
                                  <Badge variant="outline" className="bg-purple-50 text-purple-700">
                                    {exercise.categoria}
                                  </Badge>
                                )}
                              </div>
                              
                              {exercise.notas_paciente && (
                                <div className="mt-2 p-2 bg-blue-50 rounded text-sm">
                                  <span className="font-medium">Notas del paciente:</span> <span className="break-words">{exercise.notas_paciente}</span>
                                </div>
                              )}
                            </div>
                            
                            <div className="flex items-center flex-shrink-0">
                              {exercise.completado ? (
                                <CheckCircle className="w-6 h-6 text-green-600" />
                              ) : (
                                <XCircle className="w-6 h-6 text-red-600" />
                              )}
                            </div>
                          </div>
                        </div>
                      )) ?? (
                        <div className="text-center py-8 text-gray-500">
                          <Dumbbell className="w-12 h-12 mx-auto mb-2 opacity-50" />
                          <p>No hay ejercicios asignados</p>
                        </div>
                      )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          </>
        )}
        {activeSection === 'ai-chat' && (
          <>
            <AIChat 
            title={`AI Chat para ${patient.nombre} ${patient.apellido}`}
            placeholder={`Pregunta sobre ${patient.nombre} - análisis, progreso, recomendaciones...`}
            patientId={id}
            className="w-full"
          />
          </>
        )}
      </div>
      {/* Always render dialogs at the root, outside section conditionals */}
      <Dialog open={isEditSessionOpen} onOpenChange={setIsEditSessionOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Sesión #{editingSession?.numero_sesion}</DialogTitle>
            <DialogDescription>
              Modifica los detalles de la sesión para {patient?.nombre} {patient?.apellido}
            </DialogDescription>
          </DialogHeader>
          {editingSession && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-fecha">Fecha</Label>
                <Input
                  id="edit-fecha"
                  type="date"
                  defaultValue={editingSession.fecha ? new Date(editingSession.fecha).toISOString().split('T')[0] : ''}
                  disabled={isSessionActionLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-notas">Notas</Label>
                <Textarea
                  id="edit-notas"
                  defaultValue={editingSession.notas || ''}
                  placeholder="Notas de la sesión..."
                  disabled={isSessionActionLoading}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-temas">Temas Importantes</Label>
                <Textarea
                  id="edit-temas"
                  defaultValue={editingSession.temas_importantes || ''}
                  placeholder="Temas importantes tratados..."
                  disabled={isSessionActionLoading}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-intencion">Intención</Label>
                <Textarea
                  id="edit-intencion"
                  defaultValue={editingSession.intencion || ''}
                  placeholder="Intención de la sesión..."
                  disabled={isSessionActionLoading}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-observaciones">Observaciones</Label>
                <Textarea
                  id="edit-observaciones"
                  defaultValue={editingSession.observaciones || ''}
                  placeholder="Observaciones adicionales..."
                  disabled={isSessionActionLoading}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-transcripcion">Transcripción</Label>
                <Textarea
                  id="edit-transcripcion"
                  defaultValue={editingSession.transcripcion || ''}
                  placeholder="Transcripción de la sesión..."
                  disabled={isSessionActionLoading}
                  rows={6}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-analisis">Análisis de IA (Original)</Label>
                <Textarea
                  id="edit-analisis"
                  defaultValue={editingSession.analisis_ia || ''}
                  placeholder="Análisis generado por IA..."
                  disabled={isSessionActionLoading}
                  rows={6}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-analisis-paciente">Análisis de IA para Paciente</Label>
                <Textarea
                  id="edit-analisis-paciente"
                  defaultValue={editingSession.analisis_ia_paciente || ''}
                  placeholder="Versión del análisis editada para el paciente..."
                  disabled={isSessionActionLoading}
                  rows={6}
                />
                <p className="text-xs text-gray-600">
                  Esta versión será la única visible para el paciente.
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsEditSessionOpen(false)}
              disabled={isSessionActionLoading}
            >
              Cancelar
            </Button>
            <Button 
              onClick={() => {
                if (editingSession) {
                  const fechaInput = document.getElementById('edit-fecha') as HTMLInputElement;
                  const notasInput = document.getElementById('edit-notas') as HTMLTextAreaElement;
                  const temasInput = document.getElementById('edit-temas') as HTMLTextAreaElement;
                  const intencionInput = document.getElementById('edit-intencion') as HTMLTextAreaElement;
                  const observacionesInput = document.getElementById('edit-observaciones') as HTMLTextAreaElement;
                  const transcripcionInput = document.getElementById('edit-transcripcion') as HTMLTextAreaElement;
                  const analisisInput = document.getElementById('edit-analisis') as HTMLTextAreaElement;
                  const analisisPacienteInput = document.getElementById('edit-analisis-paciente') as HTMLTextAreaElement;
                  
                  const updatedData = {
                    ...editingSession,
                    fecha: fechaInput.value,
                    notas: notasInput.value,
                    temas_importantes: temasInput.value,
                    intencion: intencionInput.value,
                    observaciones: observacionesInput.value,
                    transcripcion: transcripcionInput.value,
                    analisis_ia: analisisInput.value,
                    analisis_ia_paciente: analisisPacienteInput.value
                  };
                  
                  handleUpdateSession(updatedData);
                }
              }}
              disabled={isSessionActionLoading}
            >
              {isSessionActionLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Actualizando...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Cambios
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={isDeleteSessionOpen} onOpenChange={setIsDeleteSessionOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar Sesión</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que quieres eliminar esta sesión? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          {deletingSession && (
            <div className="py-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <XCircle className="w-5 h-5 text-red-600" />
                  <div>
                    <div className="font-medium text-red-800">
                      Sesión #{deletingSession.numero_sesion}
                    </div>
                    <div className="text-sm text-red-600">
                      {getSessionTypeInfo(deletingSession).name} - {new Date(deletingSession.fecha).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsDeleteSessionOpen(false)}
              disabled={isSessionActionLoading}
            >
              Cancelar
            </Button>
            <Button 
              variant="destructive"
              onClick={() => {
                if (deletingSession) {
                  handleDeleteSession(deletingSession);
                }
              }}
              disabled={isSessionActionLoading}
            >
              {isSessionActionLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Eliminando...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Eliminar Sesión
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Exercise Dialog */}
      <Dialog open={isCreateExerciseOpen} onOpenChange={setIsCreateExerciseOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[600px] max-h-[80vh] overflow-y-auto mx-auto">
          <DialogHeader>
            <DialogTitle className="break-words">Crear Nuevo Ejercicio</DialogTitle>
            <DialogDescription className="break-words">
              Crea un nuevo ejercicio para asignar a este paciente.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleCreateExercise(); }}>
            <div className="space-y-4 py-4 overflow-hidden">
              <div className="space-y-2">
                <Label htmlFor="create-titulo" className="break-words">Título *</Label>
                <Input
                  id="create-titulo"
                  value={newExercise.titulo}
                  onChange={(e) => setNewExercise({ ...newExercise, titulo: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-descripcion" className="break-words">Descripción</Label>
                <Textarea
                  id="create-descripcion"
                  value={newExercise.descripcion}
                  onChange={(e) => setNewExercise({ ...newExercise, descripcion: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-categoria" className="break-words">Categoría</Label>
                <Select
                  value={newExercise.categoria}
                  onValueChange={(value) => setNewExercise({ ...newExercise, categoria: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona una categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    {["Ansiedad", "Depresión", "Mindfulness", "Autoestima", "Habilidades sociales", "Regulación emocional", "Trauma", "Otra"].map((categoria) => (
                      <SelectItem key={categoria} value={categoria}>
                        {categoria}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="break-words">Archivos del Ejercicio</Label>
                <ExerciseFileUpload
                  onUploadComplete={handleExerciseFileUploadComplete}
                  disabled={false}
                  therapistId={user?.id}
                />
                {newExercise.archivo_url.length > 0 && (
                  <div className="mt-2 p-3 border rounded-md bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 min-w-0 flex-1">
                        <FileText className="h-4 w-4 text-blue-600 flex-shrink-0" />
                        <span className="text-sm font-medium truncate">Archivo subido</span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setNewExercise({ ...newExercise, archivo_url: [] })}
                        className="text-red-600 hover:text-red-800 flex-shrink-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => {
                setIsCreateExerciseOpen(false);
                setNewExercise({ titulo: "", descripcion: "", categoria: "", archivo_url: [] });
              }} className="flex-shrink-0">
                Cancelar
              </Button>
              <Button type="submit" className="flex-shrink-0">Crear Ejercicio</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Exercise Dialog */}
      <Dialog open={isAssignExerciseOpen} onOpenChange={setIsAssignExerciseOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[600px] max-h-[80vh] overflow-y-auto mx-auto">
          <DialogHeader>
            <DialogTitle className="break-words">Asignar Ejercicio</DialogTitle>
            <DialogDescription className="break-words">
              Selecciona un ejercicio existente para asignar a este paciente.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleAssignExercise(); }}>
            <div className="space-y-4 py-4 overflow-hidden">
              <div className="space-y-2">
                <Label htmlFor="assign-exercise" className="break-words">Seleccionar Ejercicio</Label>
                <Select
                  value={selectedExercise}
                  onValueChange={setSelectedExercise}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un ejercicio" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableExercises.map((exercise) => (
                      <SelectItem key={exercise.id} value={exercise.id.toString()}>
                        <div className="flex flex-col">
                          <span className="font-medium">{exercise.titulo}</span>
                          {exercise.categoria && (
                            <span className="text-xs text-gray-500">{exercise.categoria}</span>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => {
                setIsAssignExerciseOpen(false);
                setSelectedExercise("");
              }} className="flex-shrink-0">
                Cancelar
              </Button>
              <Button type="submit" disabled={!selectedExercise} className="flex-shrink-0">
                Asignar Ejercicio
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Module Dialog */}
      <Dialog open={isCreateModuleOpen} onOpenChange={setIsCreateModuleOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[600px] max-h-[80vh] overflow-y-auto mx-auto">
          <DialogHeader>
            <DialogTitle className="break-words">Crear Nuevo Módulo</DialogTitle>
            <DialogDescription className="break-words">
              Crea un nuevo módulo para asignar a este paciente.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleCreateModule(); }}>
            <div className="space-y-4 py-4 overflow-hidden">
              <div className="space-y-2">
                <Label htmlFor="create-module-titulo" className="break-words">Título *</Label>
                <Input
                  id="create-module-titulo"
                  value={newModule.titulo}
                  onChange={(e) => setNewModule({ ...newModule, titulo: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-module-descripcion" className="break-words">Descripción</Label>
                <Textarea
                  id="create-module-descripcion"
                  value={newModule.descripcion}
                  onChange={(e) => setNewModule({ ...newModule, descripcion: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label className="break-words">Ejercicios del Módulo</Label>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {availableExercises.map((exercise) => (
                    <div key={exercise.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`exercise-${exercise.id}`}
                        checked={selectedExercisesForModule.includes(exercise.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedExercisesForModule([...selectedExercisesForModule, exercise.id]);
                          } else {
                            setSelectedExercisesForModule(selectedExercisesForModule.filter(id => id !== exercise.id));
                          }
                        }}
                      />
                      <Label htmlFor={`exercise-${exercise.id}`} className="text-sm break-words">
                        {exercise.titulo}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => {
                setIsCreateModuleOpen(false);
                setNewModule({ titulo: "", descripcion: "" });
                setSelectedExercisesForModule([]);
              }} className="flex-shrink-0">
                Cancelar
              </Button>
              <Button type="submit" className="flex-shrink-0">Crear Módulo</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Module Dialog */}
      <Dialog open={isAssignModuleOpen} onOpenChange={setIsAssignModuleOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[600px] max-h-[80vh] overflow-y-auto mx-auto">
          <DialogHeader>
            <DialogTitle className="break-words">Asignar Módulo</DialogTitle>
            <DialogDescription className="break-words">
              Selecciona un módulo existente para asignar a este paciente.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleAssignModule(); }}>
            <div className="space-y-4 py-4 overflow-hidden">
              <div className="space-y-2">
                <Label htmlFor="assign-module" className="break-words">Seleccionar Módulo</Label>
                <Select
                  value={selectedModule}
                  onValueChange={setSelectedModule}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un módulo" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableModules.map((module) => (
                      <SelectItem key={module.id} value={module.id.toString()}>
                        <div className="flex flex-col">
                          <span className="font-medium">{module.titulo}</span>
                          {module.descripcion && (
                            <span className="text-xs text-gray-500">{module.descripcion}</span>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => {
                setIsAssignModuleOpen(false);
                setSelectedModule("");
              }} className="flex-shrink-0">
                Cancelar
              </Button>
              <Button type="submit" disabled={!selectedModule} className="flex-shrink-0">
                Asignar Módulo
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PatientDetail; 