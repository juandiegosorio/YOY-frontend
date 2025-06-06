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
  Play
} from 'lucide-react';
import { apiGet, apiPost, apiDelete, apiPut, formatDateForAPI, ScriptSegment } from '@/lib/api';
import { toast } from 'sonner';
import { PatientFrontend } from '@/types/patient';
import { format } from 'date-fns';
import { useAuth } from '@/hooks/useAuth';
import VideoUpload, { VideoUploadRef } from '@/components/VideoUpload';
import ExerciseFileUpload from '@/components/ExerciseFileUpload';
import FilePreview from '@/components/FilePreview';
import AIChat from '@/components/AIChat';

interface Session {
  id: number;
  tipo_sesion: "psicoterapia" | "psicodelica";
  fecha: string;
  numero_sesion: number;
  created_at: string;
  notas?: string;
  temas_importantes?: string;
  intencion?: string;
  tipo_medicina?: string;
  cantidad?: number;
  observaciones?: string;
  video_url?: string;
  transcripcion?: string;
  num_voces?: number; // Number of speakers in the video for transcription
  analisis_ia?: string; // AI-generated session analysis
}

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

// Add type for session type
type SessionType = "psicoterapia" | "psicodelica";

interface BaseSessionData {
  paciente_id: string; // Changed from number
  terapeuta_id: string;
  fecha: string; // ISO string format for backend
  numero_sesion: number;
  tipo_sesion: "psicoterapia" | "psicodelica";
  video_url?: string;
  transcripcion?: string;
  num_voces?: number; // Number of speakers in the video for transcription
}

interface PsicoterapiaSessionData extends BaseSessionData {
  notas: string;
  temas_importantes: string;
}

interface PsicodelicaSessionData extends BaseSessionData {
  intencion: string;
  tipo_medicina: string;
  cantidad: number;
  observaciones: string;
}

type SessionData = PsicoterapiaSessionData | PsicodelicaSessionData;

const PatientDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  // Ref for video upload component
  const videoUploadRef = useRef<VideoUploadRef>(null);
  
  const [patient, setPatient] = useState<PatientFrontend | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAssignExerciseOpen, setIsAssignExerciseOpen] = useState(false);
  const [isAssignModuleOpen, setIsAssignModuleOpen] = useState(false);
  const [availableExercises, setAvailableExercises] = useState<Exercise[]>([]);
  const [availableModules, setAvailableModules] = useState<Module[]>([]);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);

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

  // Psicoterapia specific fields
  const [notasPsicoterapia, setNotasPsicoterapia] = useState("");
  const [temasImportantes, setTemasImportantes] = useState("");
  
  // Psicodelica specific fields
  const [intencion, setIntencion] = useState("");
  const [tipoMedicina, setTipoMedicina] = useState("");
  const [cantidad, setCantidad] = useState<number | null>(null);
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

  // Video upload handlers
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
    
    // Reset psicoterapia fields
    setNotasPsicoterapia("");
    setTemasImportantes("");
    
    // Reset psicodelica fields
    setIntencion("");
    setTipoMedicina("");
    setCantidad(null);
    setObservaciones("");
    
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
        // Fetch patient details
        const patientData = await apiGet<PatientFrontend>(`/pacientes/${id}`);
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

    fetchPatientData();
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
      // Validation for psicoterapia
      if (sessionType === "psicoterapia" && (!notasPsicoterapia.trim() || !temasImportantes.trim())) {
        toast.error("Por favor, completa todos los campos de psicoterapia");
        setSessionFormLoading(false);
        return;
      }

      // Validation for psicodelica
      if (sessionType === "psicodelica" && (!intencion.trim() || !tipoMedicina.trim() || cantidad === null || !observaciones.trim())) {
        toast.error("Por favor, completa todos los campos de psicodélica");
        setSessionFormLoading(false);
        return;
      }

      const sessionData = {
        paciente_id: patient.id,
        terapeuta_id: user?.id || patient.terapeuta_id, // Use authenticated user ID or patient's assigned therapist
        fecha: formatDateForAPI(fecha), // Convert date to full datetime format
        numero_sesion: numeroSesion,
        tipo_sesion: sessionType,
        video_url: videoUrl || undefined,
        transcripcion: transcriptPreview || undefined, // Include the transcript preview
        analisis_ia: analysisPreview || undefined, // Include the AI analysis if generated
        ...(sessionType === "psicoterapia" ? {
          notas: notasPsicoterapia,
          temas_importantes: temasImportantes
        } : {
          intencion,
          tipo_medicina: tipoMedicina,
          cantidad: cantidad || 0,
          observaciones
        }),
        num_voces: numSpeakers, // Number of speakers in the video for transcription
      };

      console.log("📋 Session data to send:", sessionData);
      console.log("📊 num_voces in session data:", sessionData.num_voces);

      // Validate terapeuta_id before sending
      if (!sessionData.terapeuta_id) {
        toast.error("No se pudo obtener la información del terapeuta. Por favor, vuelve a iniciar sesión.");
        setSessionFormLoading(false);
        return;
      }

      await apiPost('/sesiones/', sessionData);

      console.log("✅ Session saved successfully! About to show toast...");
      
      // Show success notification with more details
      const patientName = `${patient.nombre} ${patient.apellido}`;
      console.log("Patient name for toast:", patientName);
      
      if (videoUrl && transcriptPreview) {
        toast.success(`¡Sesión guardada exitosamente!`, {
          description: `Sesión ${sessionType} #${numeroSesion} para ${patientName} ha sido guardada con transcripción.`,
          duration: 4000,
        });
      } else if (videoUrl) {
        toast.success(`¡Sesión guardada exitosamente!`, {
          description: `Sesión ${sessionType} #${numeroSesion} para ${patientName} ha sido guardada con video.`,
          duration: 4000,
        });
      } else {
        toast.success(`¡Sesión guardada exitosamente!`, {
          description: `Sesión ${sessionType} #${numeroSesion} para ${patientName} ha sido guardada correctamente.`,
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

  const getServiceBadges = (tipo_servicio: string | null) => {
    if (!tipo_servicio) {
      return (
        <Badge variant="outline" className="text-gray-500">
          Sin sesiones
        </Badge>
      );
    }

    const badges = [];
    if (tipo_servicio === "psicoterapia" || tipo_servicio === "ambos") {
      badges.push(
        <Badge key="psicoterapia" variant="default" className="bg-blue-500 text-white">
          Psicoterapia
        </Badge>
      );
    }
    if (tipo_servicio === "psicodelicos" || tipo_servicio === "ambos") {
      badges.push(
        <Badge key="psicodelicos" variant="default" className="bg-purple-500 text-white">
          Psicodélicos
        </Badge>
      );
    }
    return <div className="flex flex-wrap gap-1">{badges}</div>;
  };

  const getAvailableSessionTypes = () => {
    // Since service types are now derived from sessions, 
    // therapists can create any type of session for any patient
    return [
      { value: "psicoterapia", label: "Psicoterapia" },
      { value: "psicodelica", label: "Psicodélica" }
    ];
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
  const handleGenerateAnalysis = async (sessionId: number) => {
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
        notas: sessionType === "psicoterapia" ? notasPsicoterapia : undefined,
        temas_importantes: sessionType === "psicoterapia" ? temasImportantes : undefined,
        intencion: sessionType === "psicodelica" ? intencion : undefined,
        tipo_medicina: sessionType === "psicodelica" ? tipoMedicina : undefined,
        cantidad: sessionType === "psicodelica" ? cantidad : undefined,
        observaciones: sessionType === "psicodelica" ? observaciones : undefined,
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
                {patient.nombre[0]}{patient.apellido[0]}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1">
              <div className="flex items-center space-x-4 mb-4">
                <h2 className="text-2xl font-semibold">
                  {patient.nombre} {patient.apellido}
                </h2>
                <div className="flex space-x-2">
                  {getServiceBadges(patient.tipo_servicio)}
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

      {/* Patient Tabs */}
      <Tabs defaultValue="sessions" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="sessions">Sesiones</TabsTrigger>
          <TabsTrigger value="new-session">Nueva Sesión</TabsTrigger>
          <TabsTrigger value="exercises">Ejercicios</TabsTrigger>
          <TabsTrigger value="modules">Módulos</TabsTrigger>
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
                            {session.tipo_sesion === "psicoterapia" ? (
                              <Brain className="w-5 h-5 text-blue-600" />
                            ) : (
                              <Leaf className="w-5 h-5 text-green-600" />
                            )}
                            <div>
                              <div className="font-medium">
                                Sesión #{session.numero_sesion}
                              </div>
                              <div className="text-sm text-gray-500 capitalize">
                                {session.tipo_sesion}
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
                      {selectedSession.tipo_sesion === "psicoterapia" ? (
                        <Brain className="w-5 h-5 text-blue-600" />
                      ) : (
                        <Leaf className="w-5 h-5 text-green-600" />
                      )}
                      <h3 className="text-lg font-semibold">
                        Sesión #{selectedSession.numero_sesion} - {selectedSession.tipo_sesion}
                      </h3>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <span className="font-medium text-gray-600">Fecha:</span>
                        <div>{new Date(selectedSession.fecha).toLocaleDateString()}</div>
                      </div>
                      
                      {/* Session Type Specific Fields */}
                      {selectedSession.tipo_sesion === "psicoterapia" && (
                        <>
                          {selectedSession.notas && (
                            <div>
                              <h4 className="font-semibold mb-2 flex items-center">
                                <FileText className="w-4 h-4 mr-2" />
                                Notas de la Sesión
                              </h4>
                              <div className="bg-gray-50 p-4 rounded-lg">
                                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                                  {selectedSession.notas}
                                </p>
                              </div>
                            </div>
                          )}
                          
                          {selectedSession.temas_importantes && (
                            <div>
                              <h4 className="font-semibold mb-2 flex items-center">
                                <MessageSquare className="w-4 h-4 mr-2" />
                                Temas Importantes
                              </h4>
                              <div className="bg-blue-50 p-4 rounded-lg">
                                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                                  {selectedSession.temas_importantes}
                                </p>
                              </div>
                            </div>
                          )}
                        </>
                      )}

                      {selectedSession.tipo_sesion === "psicodelica" && (
                        <>
                          {selectedSession.intencion && (
                            <div>
                              <h4 className="font-semibold mb-2 flex items-center">
                                <Leaf className="w-4 h-4 mr-2" />
                                Intención
                              </h4>
                              <div className="bg-green-50 p-4 rounded-lg">
                                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                                  {selectedSession.intencion}
                                </p>
                              </div>
                            </div>
                          )}
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {selectedSession.tipo_medicina && (
                              <div>
                                <span className="font-medium text-gray-600">Tipo de Medicina:</span>
                                <div className="mt-1">
                                  <Badge variant="outline" className="bg-purple-50 text-purple-700">
                                    {selectedSession.tipo_medicina}
                                  </Badge>
                                </div>
                              </div>
                            )}
                            
                            {selectedSession.cantidad !== undefined && selectedSession.cantidad !== null && (
                              <div>
                                <span className="font-medium text-gray-600">Cantidad:</span>
                                <div className="mt-1">
                                  <span className="text-sm bg-gray-100 px-2 py-1 rounded">
                                    {selectedSession.cantidad}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                          
                          {selectedSession.observaciones && (
                            <div>
                              <h4 className="font-semibold mb-2 flex items-center">
                                <FileText className="w-4 h-4 mr-2" />
                                Observaciones
                              </h4>
                              <div className="bg-gray-50 p-4 rounded-lg">
                                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                                  {selectedSession.observaciones}
                                </p>
                              </div>
                            </div>
                          )}
                        </>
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
                      onValueChange={(value: SessionType) => setSessionType(value)}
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
                </div>
              </CardContent>
            </Card>

            {/* Session Type Specific Fields */}
            <Card>
              <CardContent className="pt-6">
                <Tabs defaultValue="psicoterapia" value={sessionType}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="psicoterapia">Psicoterapia</TabsTrigger>
                    <TabsTrigger value="psicodelica">Psicodélica</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="psicoterapia" className="space-y-4">
                    <div>
                      <Label htmlFor="notas">Notas de la Sesión</Label>
                      <Textarea
                        id="notas"
                        value={notasPsicoterapia}
                        onChange={(e) => setNotasPsicoterapia(e.target.value)}
                        placeholder="Escribe las notas de la sesión..."
                        disabled={sessionFormLoading}
                        rows={4}
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="temas">Temas Importantes</Label>
                      <Textarea
                        id="temas"
                        value={temasImportantes}
                        onChange={(e) => setTemasImportantes(e.target.value)}
                        placeholder="Escribe los temas importantes tratados..."
                        disabled={sessionFormLoading}
                        rows={3}
                      />
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="psicodelica" className="space-y-4">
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
                      <Label htmlFor="tipoMedicina">Tipo de Medicina</Label>
                      <Input
                        id="tipoMedicina"
                        value={tipoMedicina}
                        onChange={(e) => setTipoMedicina(e.target.value)}
                        placeholder="Escribe el tipo de medicina..."
                        disabled={sessionFormLoading}
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="cantidad">Cantidad</Label>
                      <Input
                        type="number"
                        id="cantidad"
                        value={cantidad || ''}
                        onChange={(e) => setCantidad(parseFloat(e.target.value))}
                        placeholder="Escribe la cantidad..."
                        disabled={sessionFormLoading}
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="observaciones">Observaciones</Label>
                      <Textarea
                        id="observaciones"
                        value={observaciones}
                        onChange={(e) => setObservaciones(e.target.value)}
                        placeholder="Escribe las observaciones..."
                        disabled={sessionFormLoading}
                        rows={3}
                      />
                    </div>
                  </TabsContent>
                </Tabs>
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
        
        {/* Exercises Tab */}
        <TabsContent value="exercises" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <FileText className="w-5 h-5 mr-2" />
                  Ejercicios Asignados ({exercises?.length || 0})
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
            </CardHeader>
            <CardContent>
              {!exercises || exercises.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No hay ejercicios asignados para este paciente
                </div>
              ) : (
                <div className="space-y-4">
                  {exercises.map((exercise, index) => {
                    console.log(`Rendering exercise ${index}:`, exercise);
                    return (
                      <div 
                        key={exercise.id || index} 
                        className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div 
                            className="flex-1 cursor-pointer"
                            onClick={() => {
                              setSelectedExerciseDetail(exercise);
                              setIsExerciseDetailOpen(true);
                            }}
                          >
                            <h4 className="font-medium">{exercise.titulo || 'Sin título'}</h4>
                            <span className="text-sm text-gray-500">
                              {exercise.asignado_en ? new Date(exercise.asignado_en).toLocaleDateString() : 'Sin fecha'}
                            </span>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                await apiDelete(`/paciente-ejercicios/paciente/${patient.id}/ejercicio/${exercise.id}`);
                                
                                // Remove from local state
                                setExercises(exercises.filter(ex => ex.id !== exercise.id));
                                
                                toast.success("Ejercicio desasignado correctamente");
                              } catch (error) {
                                console.error('Error removing exercise assignment:', error);
                                toast.error("Error al desasignar el ejercicio");
                              }
                            }}
                            title="Desasignar ejercicio"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        <div 
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedExerciseDetail(exercise);
                            setIsExerciseDetailOpen(true);
                          }}
                        >
                          {exercise.descripcion && (
                            <p className="text-sm text-gray-600 mb-2">{exercise.descripcion}</p>
                          )}
                          {exercise.categoria && (
                            <Badge variant="outline" className="mt-2">
                              {exercise.categoria}
                            </Badge>
                          )}
                          {/* Debug info */}
                          <div className="text-xs text-gray-400 mt-2">
                            ID: {exercise.id} | Paciente ID: {exercise.paciente_id}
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

        {/* Modules Tab */}
        <TabsContent value="modules" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <BookOpen className="w-5 h-5 mr-2" />
                  Módulos Asignados ({modules?.length || 0})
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