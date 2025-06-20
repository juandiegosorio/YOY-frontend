import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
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
  User,
  Users,
  MessageSquare,
  Save,
  Loader2,
  Trash2,
  BookOpen,
  ExternalLink,
  Video,
  MapPin,
  Dumbbell,
  Download,
  Play,
  Settings,
  TrendingUp,
  BarChart3,
  CheckCircle,
  XCircle,
  Filter
} from 'lucide-react';
import { apiGet, apiPost, apiDelete, apiPut, formatDateForAPI, ScriptSegment } from '@/lib/api';
import { toast } from 'sonner';
import { PatientFrontend, UnifiedPatient } from '@/types/patient';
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

  // Exercise detail state
  const [selectedExerciseDetail, setSelectedExerciseDetail] = useState<Exercise | null>(null);
  const [isExerciseDetailOpen, setIsExerciseDetailOpen] = useState(false);
  const [isCreateExerciseOpen, setIsCreateExerciseOpen] = useState(false);
  const [newExercise, setNewExercise] = useState({
    titulo: "",
    descripcion: "",
    categoria: "",
    archivo_url: "",
    archivo_id: "",
    archivo_nombre: "",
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
  const [sessionType, setSessionType] = useState<SessionType>("psicoterapia");
  const [fecha, setFecha] = useState(format(new Date(), "yyyy-MM-dd"));
  const [numeroSesion, setNumeroSesion] = useState<number>(1);

  // General session fields
  const [notas, setNotas] = useState("");
  const [temasImportantes, setTemasImportantes] = useState("");
  const [intencion, setIntencion] = useState("");
  const [observaciones, setObservaciones] = useState("");
  
  // Video upload state
  const [videoUrl, setVideoUrl] = useState<string>("");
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

  // Progress report state
  const [unifiedExercises, setUnifiedExercises] = useState<UnifiedExercise[]>([]);
  const [loadingProgress, setLoadingProgress] = useState(false);
  const [progressFilter, setProgressFilter] = useState<'all' | 'completed' | 'pending'>('all');
  const [progressSourceFilter, setProgressSourceFilter] = useState<'all' | 'individual' | 'modules'>('all');

  // Exercises tab filtering state
  const [exerciseFilter, setExerciseFilter] = useState<'all' | 'individual' | 'modules'>('all');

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

  const handleVideoUploadComplete = async (uploadedVideoUrl: string, _fileId: string, transcript?: string, scriptSegments?: ScriptSegment[], scriptText?: string) => {
    setVideoUrl(uploadedVideoUrl);
    setIsVideoUploading(false);
    
    if (transcript) {
      // Use script_text for database storage if available, otherwise fall back to plain transcript
      setTranscriptPreview(scriptText || transcript);
      // Note: scriptSegments are available but we're not storing them separately
      // The scriptText contains the formatted script with speaker diarization
      toast.success("Video subido y transcripción con diarización generada correctamente", {
        description: "Revisa la transcripción formateada antes de guardar la sesión.",
        duration: 4000,
      });
    } else {
      toast.success("Video subido correctamente", {
        description: "El video se ha subido a Google Drive.",
        duration: 3000,
      });
    }
  };

  const handleVideoUploadError = (error: string) => {
    setIsVideoUploading(false);
    toast.error(`Error al subir el video: ${error}`);
  };

  // Fetch sessions for a patient and calculate next session number
  const fetchNextSessionNumber = async (patientId: string) => {
    try {
      const sessionsData = await apiGet(`/sesiones/paciente/${patientId}`);
      
      if (Array.isArray(sessionsData) && sessionsData.length > 0) {
        // Sessions are ordered by date (desc), so the first one is the most recent
        // Find the highest session number
        const maxSessionNumber = Math.max(...sessionsData.map(session => session.numero_sesion || 0));
        setNumeroSesion(maxSessionNumber + 1);
      } else {
        // No sessions found, start with session 1
        setNumeroSesion(1);
      }
    } catch (error) {
      console.error("Error calculating next session number:", error);
      // On error, default to session 1
      setNumeroSesion(1);
    }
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
    setIsVideoUploading(false);
    setTranscriptPreview("");
    setIsTranscriptLoading(false);
    setNumSpeakers(2); // Reset to default number of speakers
    setAnalysisPreview(""); // Reset analysis preview
    
    // Reset video upload component
    if (videoUploadRef.current) {
      videoUploadRef.current.resetUpload();
    }

    // Recalculate session number
    if (id) {
      fetchNextSessionNumber(id);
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
          
          // Calculate next session number
          if (Array.isArray(sessionsData) && sessionsData.length > 0) {
            const maxSessionNumber = Math.max(...sessionsData.map(session => session.numero_sesion || 0));
            setNumeroSesion(maxSessionNumber + 1);
          } else {
            setNumeroSesion(1);
          }
        } catch (sessionError) {
          console.log('No sessions endpoint available, using mock data');
          setSessions([]);
          setNumeroSesion(1);
        }

        // Try to fetch assigned exercises - handle 404 gracefully
        try {
          const exercisesData = await apiGet<PacienteEjercicio[]>(`/paciente-ejercicios/paciente/${id}`);
          console.log('Initial exercises data:', exercisesData);
          
          if (Array.isArray(exercisesData) && exercisesData.length > 0) {
            // Get detailed exercise information for assigned exercises
            const detailedExercises = await Promise.all(
              exercisesData.map(async (assignedExercise) => {
                try {
                  const exerciseDetail = await apiGet<Exercise>(`/ejercicios/${assignedExercise.ejercicio_id}`);
                  console.log('Exercise detail:', exerciseDetail);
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
            console.log('Final exercises to set:', validExercises);
            setExercises(validExercises);
          } else {
            setExercises([]);
          }
        } catch (exerciseError) {
          console.log('No exercises endpoint available, using mock data');
          setExercises([]);
        }

        // Try to fetch assigned modules - handle 404 gracefully
        try {
          const modulesData = await apiGet<PacienteModulo[]>(`/paciente-modulos/paciente/${id}`);
          console.log('Initial modules data:', modulesData);
          
          if (Array.isArray(modulesData) && modulesData.length > 0) {
            // Get detailed module information for assigned modules
            const detailedModules = await Promise.all(
              modulesData.map(async (assignedModule) => {
                try {
                  const moduleDetail = await apiGet<Module>(`/modulos/${assignedModule.modulo_id}`);
                  console.log('Module detail:', moduleDetail);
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
            console.log('Final modules to set:', validModules);
            setModules(validModules);
          } else {
            setModules([]);
          }
        } catch (moduleError) {
          console.log('No modules endpoint available, using mock data');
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
    console.log("handleCreateSession called");
    console.log("📊 Current numSpeakers state:", numSpeakers);
    
    if (!patient) {
      toast.error("No hay datos del paciente");
      return;
    }

    setSessionFormLoading(true);
    console.log("✅ Loading state set to true");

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
        numero_sesion: numeroSesion,
        video_url: videoUrl || undefined,
        transcripcion: transcriptPreview || undefined,
        num_voces: numSpeakers,
        analisis_ia: analysisPreview || undefined, // Include AI analysis if generated
        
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

      console.log("📋 Session data to send:", sessionData);
      console.log("📊 num_voces in session data:", sessionData.num_voces);

      // Validate terapeuta_id before sending
      if (!sessionData.terapeuta_id) {
        toast.error("No se pudo obtener la información del terapeuta. Por favor, vuelve a iniciar sesión.");
        setSessionFormLoading(false);
        return;
      }

      // Use the single endpoint for all session types
      await apiPost('/sesiones/', sessionData);

      console.log("✅ Session saved successfully! About to show toast...");
      
      // Show success notification with more details
      const patientName = `${patient.nombre} ${patient.apellido}`;
      console.log("Patient name for toast:", patientName);
      
      if (videoUrl && transcriptPreview) {
        toast.success(`¡Sesión guardada exitosamente!`, {
          description: `Sesión ${sessionTypeName} #${numeroSesion} para ${patientName} ha sido guardada con transcripción.`,
          duration: 4000,
        });
      } else if (videoUrl) {
        toast.success(`¡Sesión guardada exitosamente!`, {
          description: `Sesión ${sessionTypeName} #${numeroSesion} para ${patientName} ha sido guardada con video.`,
          duration: 4000,
        });
      } else {
        toast.success(`¡Sesión guardada exitosamente!`, {
          description: `Sesión ${sessionTypeName} #${numeroSesion} para ${patientName} ha sido guardada correctamente.`,
          duration: 4000,
        });
      }
      
      console.log("✅ Toast called, about to reset fields...");

      // Reset all form fields
      resetAllFields();
      
      // Refresh sessions
      try {
        const sessionsData = await apiGet<Session[]>(`/sesiones/paciente/${id}`);
        setSessions(Array.isArray(sessionsData) ? sessionsData : []);
      } catch (error) {
        console.log('Could not refresh sessions');
      }
      
      console.log("✅ Fields reset complete");
      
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
      setNewExercise({ titulo: "", descripcion: "", categoria: "", archivo_url: "", archivo_id: "", archivo_nombre: "" });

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
        console.log('Could not refresh exercises');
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
        console.log('Could not refresh modules');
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
        console.log('Could not refresh modules');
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
        console.log('Could not refresh modules');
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

  // Handle file upload completion for exercises
  const handleExerciseFileUploadComplete = (fileUrl: string, fileId: string, fileName: string) => {
    setNewExercise(prev => ({
      ...prev,
      archivo_url: fileUrl,
      archivo_id: fileId,
      archivo_nombre: fileName
    }));
  };

  // Handle AI analysis generation
  const handleGenerateAnalysis = async (sessionId: string) => {
    if (!sessionId) return;
    
    setIsGeneratingAnalysis(true);
    try {
      const response = await apiPost(`/sesiones/${sessionId}/generar-analisis`, {}) as { analisis?: string };
      
      if (response.analisis) {
        // Update the selected session with the new analysis
        setSelectedSession(prev => prev ? { ...prev, analisis_ia: response.analisis } : null);
        
        // Update the sessions list
        setSessions(prev => prev.map(session => 
          session.id === sessionId 
            ? { ...session, analisis_ia: response.analisis }
            : session
        ));
        
        toast.success("Análisis generado exitosamente", {
          description: "El análisis de IA ha sido generado y guardado.",
          duration: 4000,
        });
      }
    } catch (error) {
      console.error("Error generating analysis:", error);
      toast.error("Error al generar el análisis", {
        description: "Por favor intenta de nuevo.",
        duration: 4000,
      });
    } finally {
      setIsGeneratingAnalysis(false);
    }
  };

  // Handle AI analysis generation from transcript preview (for new sessions)
  const handleGenerateAnalysisPreview = async () => {
    if (!transcriptPreview) return;
    
    setIsGeneratingAnalysis(true);
    try {
      // Create a temporary session data object for analysis
      const sessionData = {
        tipo_sesion: sessionType,
        numero_sesion: numeroSesion,
        fecha: fecha,
        transcripcion: transcriptPreview,
        notas,
        temas_importantes: temasImportantes,
        intencion,
        observaciones,
      };

      // Use the LangGraph agent to generate analysis
      const response = await apiPost('/ai-agent/analyze-session', sessionData) as { analysis?: string };
      
      if (response.analysis) {
        setAnalysisPreview(response.analysis);
        toast.success("Análisis generado exitosamente", {
          description: "Revisa el análisis antes de guardar la sesión.",
          duration: 4000,
        });
      }
    } catch (error) {
      console.error("Error generating analysis preview:", error);
      toast.error("Error al generar el análisis", {
        description: "Por favor intenta de nuevo.",
        duration: 4000,
      });
    } finally {
      setIsGeneratingAnalysis(false);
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
    <div className="container mx-auto py-8">
      {/* Header */}
      <div className="flex items-center mb-8">
        <Button
          variant="ghost"
          onClick={() => navigate('/dashboard/terapeuta/pacientes')}
          className="mr-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver a Mis Pacientes
        </Button>
        <h1 className="text-3xl font-bold">Detalle del Paciente</h1>
      </div>

      {/* Patient Info Card */}
      <Card className="mb-8">
        <CardContent className="pt-6">
          <div className="flex items-start space-x-6">
            <Avatar className="w-20 h-20">
              <AvatarFallback className="text-lg">
                {patient.nombre?.[0] || ''}{patient.apellido?.[0] || ''}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1">
              <div className="flex items-center space-x-4 mb-4">
                <h2 className="text-2xl font-semibold">
                  {patient.nombre} {patient.apellido}
                </h2>
                <div className="flex space-x-2">
                  {getSessionCountBadge()}
                </div>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-600">Edad:</span>
                  <div>{patient.edad || 'N/A'}</div>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Estado Civil:</span>
                  <div>{patient.estado_civil || 'N/A'}</div>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Profesión:</span>
                  <div>{patient.profesion_ocupacion || 'N/A'}</div>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Escolaridad:</span>
                  <div>{patient.nivel_escolaridad || 'N/A'}</div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Patient Metrics Card */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Clock className="w-5 h-5 mr-2" />
            Métricas de Terapia
          </CardTitle>
          <CardDescription>
            Estadísticas del progreso terapéutico
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600 mb-1">
                {getPatientMetrics().sessionCount}
              </div>
              <div className="text-sm text-gray-600">
                Total de Sesiones
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 mb-1">
                {getPatientMetrics().totalMinutes > 0 ? getPatientMetrics().formattedTotalTime : '0m'}
              </div>
              <div className="text-sm text-gray-600">
                Tiempo Total de Terapia
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600 mb-1">
                {getPatientMetrics().patientCreationDate 
                  ? new Date(getPatientMetrics().patientCreationDate!).toLocaleDateString('es-ES', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric'
                    })
                  : 'N/A'
                }
              </div>
              <div className="text-sm text-gray-600">
                Fecha de Registro
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600 mb-1">
                {getPatientMetrics().lastSessionDate 
                  ? new Date(getPatientMetrics().lastSessionDate!).toLocaleDateString('es-ES', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric'
                    })
                  : 'N/A'
                }
              </div>
              <div className="text-sm text-gray-600">
                Última Sesión
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Patient Tabs */}
      <Tabs defaultValue="sessions" className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="sessions">Sesiones</TabsTrigger>
          <TabsTrigger value="new-session">Nueva Sesión</TabsTrigger>
          <TabsTrigger value="exercises">Ejercicios</TabsTrigger>
          <TabsTrigger value="modules">Módulos</TabsTrigger>
          <TabsTrigger value="progress">Progreso</TabsTrigger>
          <TabsTrigger value="ai-chat">AI Chat</TabsTrigger>
        </TabsList>
        
        {/* Sessions Tab */}
        <TabsContent value="sessions" className="mt-6">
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
                          <div className="flex items-center text-sm text-gray-500">
                            <Clock className="w-4 h-4 mr-1" />
                            {new Date(session.fecha).toLocaleDateString()}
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
                          <h4 className="font-semibold mb-2 flex items-center">
                            <Video className="w-4 h-4 mr-2" />
                            Video de la Sesión
                          </h4>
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
        </TabsContent>

        {/* New Session Tab */}
        <TabsContent value="new-session" className="mt-6">
          <div className="space-y-6">
            {/* Session Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Plus className="w-5 h-5 mr-2" />
                  Crear Nueva Sesión para {patient.nombre} {patient.apellido}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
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
                    <Label htmlFor="sessionNumber">Número de Sesión</Label>
                    <Input
                      type="number"
                      id="sessionNumber"
                      value={numeroSesion}
                      readOnly
                      disabled={sessionFormLoading}
                      className="bg-gray-50 cursor-not-allowed"
                    />
                    <p className="text-sm text-gray-600 mt-1">
                      El número de sesión se asigna automáticamente
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="sessionType">Tipo de Sesión</Label>
                    <Select
                      value={sessionType}
                      onValueChange={(value: SessionType) => {
                        setSessionType(value);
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
                </div>
              </CardContent>
            </Card>

            {/* Session Type Specific Fields */}
            <Card>
              <CardContent className="pt-6">
                {selectedSessionType ? (
                  // Custom session type fields
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">{selectedSessionType.nombre}</h3>
                    {selectedSessionType.descripcion && (
                      <p className="text-gray-600">{selectedSessionType.descripcion}</p>
                    )}
                    
                    {selectedSessionType.campos.map((campo, index) => (
                      <div key={index}>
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
                ) : customSessionTypes.length === 0 ? (
                  // No session types available
                  <div className="text-center py-8">
                    <div className="text-gray-500 mb-4">
                      <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <h3 className="text-lg font-medium">No hay tipos de sesiones disponibles</h3>
                      <p className="text-sm">Crea tipos de sesiones personalizados desde el menú "Tipos de Sesiones" para poder crear nuevas sesiones.</p>
                    </div>
                  </div>
                ) : (
                  // Show message to select a session type
                  <div className="text-center py-8">
                    <div className="text-gray-500 mb-4">
                      <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <h3 className="text-lg font-medium">Selecciona un tipo de sesión</h3>
                      <p className="text-sm">Elige un tipo de sesión del menú desplegable de arriba para continuar.</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Video Upload Section */}
            <Card>
              <CardHeader>
                <CardTitle>Video de la Sesión (Opcional)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <VideoUpload
                    ref={videoUploadRef}
                    patientName={`${patient.nombre} ${patient.apellido}`}
                    sessionDate={fecha}
                    sessionNumber={numeroSesion}
                    sessionType={sessionType}
                    numSpeakers={numSpeakers}
                    onUploadStart={handleVideoUploadStart}
                    onUploadComplete={handleVideoUploadComplete}
                    onUploadError={handleVideoUploadError}
                    disabled={sessionFormLoading}
                  />
                  
                  {/* Video Upload Status */}
                  {videoUrl && (
                    <div className="text-sm text-green-600">
                      ✓ Video subido correctamente
                    </div>
                  )}
                  
                  {/* Transcription Loading */}
                  {isTranscriptLoading && (
                    <div className="flex items-center space-x-2 text-sm text-blue-600">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Generando transcripción automática...</span>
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
                        <div className="space-y-2">
                          <Textarea
                            value={analysisPreview}
                            onChange={(e) => setAnalysisPreview(e.target.value)}
                            placeholder="Análisis de IA de la sesión..."
                            className="min-h-[150px]"
                            disabled={sessionFormLoading}
                          />
                          <div className="text-xs text-gray-600">
                            Este análisis se guardará automáticamente con la sesión.
                          </div>
                        </div>
                      ) : (
                        <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg">
                          <p className="text-sm text-gray-600">
                            Genera un análisis profesional de esta sesión utilizando IA basado en la transcripción y los datos de la sesión.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Button
              className="w-full"
              onClick={handleCreateSession}
              disabled={sessionFormLoading || isVideoUploading || isTranscriptLoading}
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
              ) : isTranscriptLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generando transcripción...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Guardar Sesión
                </>
              )}
            </Button>
          </div>
        </TabsContent>
        
        {/* Exercises Tab - Unified View */}
        <TabsContent value="exercises" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <FileText className="w-5 h-5 mr-2" />
                  Todos los Ejercicios ({getFilteredExercises().length})
                </div>
                <div className="flex space-x-2">
                  <Button
                    onClick={() => setIsCreateExerciseOpen(true)}
                    size="sm"
                    variant="outline"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Crear Ejercicio
                  </Button>
                  <Button
                    onClick={() => {
                      fetchAvailableExercises();
                      setIsAssignExerciseOpen(true);
                    }}
                    size="sm"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Asignar Ejercicio
                  </Button>
                </div>
              </CardTitle>
              
              {/* Filter Buttons */}
              <div className="flex items-center space-x-2 pt-4">
                <div className="flex items-center space-x-1">
                  <Filter className="w-4 h-4" />
                  <span className="text-sm">Filtrar:</span>
                </div>
                <Button
                  variant={exerciseFilter === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setExerciseFilter('all')}
                >
                  Todos ({unifiedExercises?.length || 0})
                </Button>
                <Button
                  variant={exerciseFilter === 'individual' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setExerciseFilter('individual')}
                >
                  Individual ({unifiedExercises?.filter(ex => ex.source === 'individual').length || 0})
                </Button>
                <Button
                  variant={exerciseFilter === 'modules' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setExerciseFilter('modules')}
                >
                  Módulos ({unifiedExercises?.filter(ex => ex.source === 'module').length || 0})
                </Button>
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
                      <div className="flex items-start justify-between mb-2">
                        <div 
                          className="flex-1 cursor-pointer"
                          onClick={() => {
                            // Convert UnifiedExercise to Exercise for the detail modal
                            const exerciseDetail: Exercise = {
                              id: exercise.id,
                              titulo: exercise.titulo,
                              descripcion: exercise.descripcion,
                              categoria: exercise.categoria,
                              asignado_en: exercise.asignado_en,
                              archivo_url: exercise.archivo_url,
                              paciente_id: id,
                              terapeuta_id: user?.id
                            };
                            setSelectedExerciseDetail(exerciseDetail);
                            setIsExerciseDetailOpen(true);
                          }}
                        >
                          <div className="flex items-center space-x-3 mb-2">
                            <h4 className="font-medium">{exercise.titulo}</h4>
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
                          
                          {exercise.descripcion && (
                            <p className="text-sm text-gray-600 mb-2">{exercise.descripcion}</p>
                          )}
                          
                          <div className="flex items-center space-x-4 text-xs text-gray-500">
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
                              <span className="font-medium">Notas del paciente:</span> {exercise.notas_paciente}
                            </div>
                          )}
                        </div>
                        
                        <div className="flex items-center space-x-2">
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
        </TabsContent>

        {/* Modules Tab */}
        <TabsContent value="modules" className="mt-6">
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
        </TabsContent>

        {/* Progress Report Tab */}
        <TabsContent value="progress" className="mt-6">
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
                <CardTitle className="flex items-center justify-between">
                  <span>Lista Detallada de Ejercicios</span>
                  <div className="flex items-center space-x-2">
                    <div className="flex items-center space-x-1">
                      <Filter className="w-4 h-4" />
                      <span className="text-sm">Filtros:</span>
                    </div>
                    <Button
                      variant={progressFilter === 'all' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setProgressFilter('all')}
                    >
                      Todos ({unifiedExercises?.length || 0})
                    </Button>
                    <Button
                      variant={progressFilter === 'completed' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setProgressFilter('completed')}
                    >
                      Completados ({unifiedExercises?.filter(ex => ex.completado).length || 0})
                    </Button>
                    <Button
                      variant={progressFilter === 'pending' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setProgressFilter('pending')}
                    >
                      Pendientes ({unifiedExercises?.filter(ex => !ex.completado).length || 0})
                    </Button>
                  </div>
                </CardTitle>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">Por fuente:</span>
                  <Button
                    variant={progressSourceFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setProgressSourceFilter('all')}
                  >
                    Todos
                  </Button>
                  <Button
                    variant={progressSourceFilter === 'individual' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setProgressSourceFilter('individual')}
                  >
                    Individual
                  </Button>
                  <Button
                    variant={progressSourceFilter === 'modules' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setProgressSourceFilter('modules')}
                  >
                    Módulos
                  </Button>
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
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-3 mb-2">
                                <h3 className="font-medium">{exercise.titulo}</h3>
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
                              
                              {exercise.descripcion && (
                                <p className="text-sm text-gray-600 mb-2">{exercise.descripcion}</p>
                              )}
                              
                              <div className="flex items-center space-x-4 text-xs text-gray-500">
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
                                  <span className="font-medium">Notas del paciente:</span> {exercise.notas_paciente}
                                </div>
                              )}
                            </div>
                            
                            <div className="ml-4 flex items-center">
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
        </TabsContent>

        {/* AI Chat Tab */}
        <TabsContent value="ai-chat" className="mt-6">
          <AIChat 
            title={`AI Chat para ${patient.nombre} ${patient.apellido}`}
            placeholder={`Pregunta sobre ${patient.nombre} - análisis, progreso, recomendaciones...`}
            patientId={id}
            className="w-full"
          />
        </TabsContent>
      </Tabs>

      {/* Exercise Detail Dialog */}
      <Dialog open={isExerciseDetailOpen} onOpenChange={setIsExerciseDetailOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{selectedExerciseDetail?.titulo}</DialogTitle>
            <DialogDescription>
              {selectedExerciseDetail?.categoria && (
                <Badge variant="outline" className="mt-2">
                  {selectedExerciseDetail.categoria}
                </Badge>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedExerciseDetail?.descripcion && (
              <div>
                <h3 className="text-sm font-semibold mb-2">Descripción</h3>
                <p className="text-sm text-gray-600">{selectedExerciseDetail.descripcion}</p>
              </div>
            )}
            {selectedExerciseDetail?.archivo_url && (
              <div>
                <h3 className="text-sm font-semibold mb-2">Archivo adjunto</h3>
                <FilePreview
                  url={selectedExerciseDetail.archivo_url}
                  title="Archivo del Ejercicio"
                  compact={true}
                  showTitle={false}
                />
              </div>
            )}
            <div>
              <h3 className="text-sm font-semibold mb-2">Información de asignación</h3>
              <p className="text-sm text-gray-600">
                Asignado el: {selectedExerciseDetail?.asignado_en ? new Date(selectedExerciseDetail.asignado_en).toLocaleDateString() : 'N/A'}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setIsExerciseDetailOpen(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Exercise Dialog */}
      <Dialog open={isCreateExerciseOpen} onOpenChange={setIsCreateExerciseOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Crear Nuevo Ejercicio para {patient?.nombre} {patient?.apellido}</DialogTitle>
            <DialogDescription>
              El ejercicio se creará y se asignará automáticamente a este paciente.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleCreateExercise(); }}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="new-titulo">Título *</Label>
                <Input
                  id="new-titulo"
                  value={newExercise.titulo}
                  onChange={(e) => setNewExercise({ ...newExercise, titulo: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-descripcion">Descripción</Label>
                <Textarea
                  id="new-descripcion"
                  value={newExercise.descripcion}
                  onChange={(e) => setNewExercise({ ...newExercise, descripcion: e.target.value })}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-categoria">Categoría</Label>
                <Input
                  id="new-categoria"
                  value={newExercise.categoria}
                  onChange={(e) => setNewExercise({ ...newExercise, categoria: e.target.value })}
                  placeholder="Ej: Ansiedad, Mindfulness, etc."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-archivo_url">Archivo del Ejercicio (opcional)</Label>
                <ExerciseFileUpload
                  onUploadComplete={handleExerciseFileUploadComplete}
                  disabled={false}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-archivo_id">ID del Archivo (opcional)</Label>
                <Input
                  id="new-archivo_id"
                  value={newExercise.archivo_id}
                  onChange={(e) => setNewExercise({ ...newExercise, archivo_id: e.target.value })}
                  placeholder="ID del archivo en Google Drive..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-archivo_nombre">Nombre del Archivo (opcional)</Label>
                <Input
                  id="new-archivo_nombre"
                  value={newExercise.archivo_nombre}
                  onChange={(e) => setNewExercise({ ...newExercise, archivo_nombre: e.target.value })}
                  placeholder="Nombre del archivo..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => {
                setIsCreateExerciseOpen(false);
                setNewExercise({ titulo: "", descripcion: "", categoria: "", archivo_url: "", archivo_id: "", archivo_nombre: "" });
              }}>
                Cancelar
              </Button>
              <Button type="submit">Crear y Asignar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Exercise Dialog */}
      <Dialog open={isAssignExerciseOpen} onOpenChange={setIsAssignExerciseOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Asignar Ejercicio</DialogTitle>
            <DialogDescription>
              Selecciona un ejercicio para asignar a {patient.nombre} {patient.apellido}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="exercise">Ejercicio</Label>
              <Select value={selectedExercise} onValueChange={setSelectedExercise}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un ejercicio" />
                </SelectTrigger>
                <SelectContent>
                  {availableExercises.map((exercise) => (
                    <SelectItem key={exercise.id} value={exercise.id.toString()}>
                      {exercise.titulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAssignExerciseOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleAssignExercise}>
              Asignar Ejercicio
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Module Detail Dialog */}
      <Dialog open={isModuleDetailOpen} onOpenChange={setIsModuleDetailOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedModuleDetail?.titulo}</DialogTitle>
            <DialogDescription>
              {selectedModuleDetail?.descripcion && (
                <div>
                  <h3 className="text-sm font-semibold mb-2">Descripción</h3>
                  <p className="text-sm text-gray-600">{selectedModuleDetail.descripcion}</p>
                </div>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold mb-2">
                Ejercicios del módulo ({moduleExerciseDetails.length})
              </h3>
              <div className="space-y-2">
                {moduleExerciseDetails.length === 0 ? (
                  <p className="text-sm text-gray-500">Este módulo no contiene ejercicios.</p>
                ) : (
                  moduleExerciseDetails.map((exercise) => (
                    <div 
                      key={exercise.id} 
                      className="p-3 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                      onClick={() => {
                        setSelectedExerciseDetail(exercise);
                        setIsExerciseDetailOpen(true);
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h4 className="text-sm font-medium">{exercise.titulo}</h4>
                          {exercise.descripcion && (
                            <p className="text-xs text-gray-600 mt-1">{exercise.descripcion}</p>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          {exercise.categoria && (
                            <Badge variant="outline" className="text-xs">
                              {exercise.categoria}
                            </Badge>
                          )}
                          <ExternalLink className="w-4 h-4 text-gray-400" />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold mb-2">Información de asignación</h3>
              <p className="text-sm text-gray-600">
                Asignado el: {selectedModuleDetail?.asignado_en ? new Date(selectedModuleDetail.asignado_en).toLocaleDateString() : 'N/A'}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline"
              onClick={() => {
                // Pre-populate form with current module data
                setNewModule({
                  titulo: selectedModuleDetail?.titulo || "",
                  descripcion: selectedModuleDetail?.descripcion || "",
                });
                
                // Pre-populate selected exercises for this module
                const currentExerciseIds = moduleExercises
                  .filter(me => me.modulo_id === selectedModuleDetail?.id)
                  .map(me => me.ejercicio_id);
                setSelectedExercisesForModule(currentExerciseIds);
                
                // Fetch available exercises and open edit dialog
                fetchAvailableExercises();
                setIsModuleDetailOpen(false);
                setIsEditModuleOpen(true);
              }}
            >
              Editar
            </Button>
            <Button onClick={() => {
              setIsModuleDetailOpen(false);
              setModuleExercises([]);
              setModuleExerciseDetails([]);
            }}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Module Dialog */}
      <Dialog open={isCreateModuleOpen} onOpenChange={setIsCreateModuleOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Crear Nuevo Módulo para {patient?.nombre} {patient?.apellido}</DialogTitle>
            <DialogDescription>
              El módulo se creará y se asignará automáticamente a este paciente.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleCreateModule(); }}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="new-module-titulo">Título *</Label>
                <Input
                  id="new-module-titulo"
                  value={newModule.titulo}
                  onChange={(e) => setNewModule({ ...newModule, titulo: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-module-descripcion">Descripción</Label>
                <Textarea
                  id="new-module-descripcion"
                  value={newModule.descripcion}
                  onChange={(e) => setNewModule({ ...newModule, descripcion: e.target.value })}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label>Ejercicios (opcional)</Label>
                <div className="border rounded-md p-4 max-h-[200px] overflow-y-auto">
                  {!availableExercises || availableExercises.length === 0 ? (
                    <p className="text-sm text-gray-500">No hay ejercicios disponibles.</p>
                  ) : (
                    <div className="space-y-2">
                      {availableExercises.map((exercise) => (
                        <div key={exercise.id} className="flex items-center space-x-2">
                          <Checkbox 
                            id={`module-exercise-${exercise.id}`}
                            checked={selectedExercisesForModule.includes(exercise.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedExercisesForModule([...selectedExercisesForModule, exercise.id]);
                              } else {
                                setSelectedExercisesForModule(selectedExercisesForModule.filter(id => id !== exercise.id));
                              }
                            }}
                          />
                          <label
                            htmlFor={`module-exercise-${exercise.id}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            {exercise.titulo}
                            {exercise.categoria && (
                              <span className="ml-2 text-xs text-gray-500">
                                ({exercise.categoria})
                              </span>
                            )}
                          </label>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => {
                setIsCreateModuleOpen(false);
                setNewModule({ titulo: "", descripcion: "" });
                setSelectedExercisesForModule([]);
              }}>
                Cancelar
              </Button>
              <Button type="submit">Crear y Asignar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Module Dialog */}
      <Dialog open={isEditModuleOpen} onOpenChange={setIsEditModuleOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Módulo: {selectedModuleDetail?.titulo}</DialogTitle>
            <DialogDescription>
              Modifica la información del módulo y gestiona sus ejercicios.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleEditModule(); }}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-module-titulo">Título *</Label>
                <Input
                  id="edit-module-titulo"
                  value={newModule.titulo}
                  onChange={(e) => setNewModule({ ...newModule, titulo: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-module-descripcion">Descripción</Label>
                <Textarea
                  id="edit-module-descripcion"
                  value={newModule.descripcion}
                  onChange={(e) => setNewModule({ ...newModule, descripcion: e.target.value })}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label>Ejercicios del módulo</Label>
                <div className="border rounded-md p-4 max-h-[200px] overflow-y-auto">
                  {!availableExercises || availableExercises.length === 0 ? (
                    <p className="text-sm text-gray-500">No hay ejercicios disponibles.</p>
                  ) : (
                    <div className="space-y-2">
                      {availableExercises.map((exercise) => (
                        <div key={exercise.id} className="flex items-center space-x-2">
                          <Checkbox 
                            id={`edit-module-exercise-${exercise.id}`}
                            checked={selectedExercisesForModule.includes(exercise.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedExercisesForModule([...selectedExercisesForModule, exercise.id]);
                              } else {
                                setSelectedExercisesForModule(selectedExercisesForModule.filter(id => id !== exercise.id));
                              }
                            }}
                          />
                          <label
                            htmlFor={`edit-module-exercise-${exercise.id}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            {exercise.titulo}
                            {exercise.categoria && (
                              <span className="ml-2 text-xs text-gray-500">
                                ({exercise.categoria})
                              </span>
                            )}
                          </label>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => {
                setIsEditModuleOpen(false);
                setNewModule({ titulo: "", descripcion: "" });
                setSelectedExercisesForModule([]);
                setSelectedModuleDetail(null);
              }}>
                Cancelar
              </Button>
              <Button type="submit">Guardar Cambios</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Module Dialog */}
      <Dialog open={isAssignModuleOpen} onOpenChange={setIsAssignModuleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Asignar Módulo</DialogTitle>
            <DialogDescription>
              Selecciona un módulo para asignar a {patient.nombre} {patient.apellido}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="module">Módulo</Label>
              <Select value={selectedModule} onValueChange={setSelectedModule}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un módulo" />
                </SelectTrigger>
                <SelectContent>
                  {availableModules.map((module) => (
                    <SelectItem key={module.id} value={module.id.toString()}>
                      {module.titulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAssignModuleOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleAssignModule}>
              Asignar Módulo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PatientDetail; 