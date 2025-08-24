import { useState, useEffect } from "react";
import { 
  Search, 
  Plus, 
  FileText, 
  Download, 
  Trash2, 
  Upload,
  Users,
  Edit,
  X,
  Check,
  MoreVertical,
  BookOpen,
  Dumbbell,
  DownloadCloud
} from "lucide-react";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PatientFrontend, UnifiedPatient } from '@/types/patient';
import ExerciseFileUpload from '@/components/ExerciseFileUpload';
import FilePreview from '@/components/FilePreview';
import { useAuth } from '@/hooks/useAuth';
import { createS3ExerciseUploader } from '@/utils/s3ExerciseUpload';

interface Exercise {
  id: number;
  titulo: string;
  descripcion: string | null;
  categoria: string | null;
  archivo_url: string[] | null;  // Changed to array for multiple files
  fecha_creacion: string;
  terapeuta_id?: string;
}

interface Module {
  id: number;
  titulo: string;
  descripcion: string | null;
  fecha_creacion: string;
  terapeuta_id?: string;
}

interface ModuleExercise {
  modulo_id: number;
  ejercicio_id: number;
  orden: number | null;
}

interface PacienteEjercicio {
  paciente_id: string;
  ejercicio_id: number;
  asignado_en: string;
}

interface PacienteModulo {
  paciente_id: string;
  modulo_id: number;
  asignado_en: string;
}

const categorias = [
  "Ansiedad",
  "Depresión",
  "Mindfulness",
  "Autoestima",
  "Habilidades sociales",
  "Regulación emocional",
  "Trauma",
  "Otra",
];

const BancoEjercicios = () => {
  const { user } = useAuth();
  
  // State for exercises
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddExerciseOpen, setIsAddExerciseOpen] = useState(false);
  const [isEditExerciseOpen, setIsEditExerciseOpen] = useState(false);
  const [isDeleteExerciseDialogOpen, setIsDeleteExerciseDialogOpen] = useState(false);
  const [exerciseToDelete, setExerciseToDelete] = useState<number | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [isExerciseDetailOpen, setIsExerciseDetailOpen] = useState(false);
  const [newExercise, setNewExercise] = useState({
    titulo: "",
    descripcion: "",
    categoria: "",
    archivo_url: [] as string[],
    archivo_ids: [] as string[],
  });

  // State for modules
  const [modules, setModules] = useState<Module[]>([]);
  const [isAddModuleOpen, setIsAddModuleOpen] = useState(false);
  const [isEditModuleOpen, setIsEditModuleOpen] = useState(false);
  const [isDeleteModuleDialogOpen, setIsDeleteModuleDialogOpen] = useState(false);
  const [moduleToDelete, setModuleToDelete] = useState<number | null>(null);
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [isModuleDetailOpen, setIsModuleDetailOpen] = useState(false);
  const [newModule, setNewModule] = useState({
    titulo: "",
    descripcion: "",
  });
  const [selectedExercises, setSelectedExercises] = useState<number[]>([]);
  const [moduleExercises, setModuleExercises] = useState<ModuleExercise[]>([]);

  // State for patients and patient-exercise assignments
  const [patients, setPatients] = useState<UnifiedPatient[]>([]);
  const [selectedPatients, setSelectedPatients] = useState<string[]>([]);
  const [exercisePatientAssignments, setExercisePatientAssignments] = useState<PacienteEjercicio[]>([]);
  const [modulePatientAssignments, setModulePatientAssignments] = useState<PacienteModulo[]>([]);

  // Loading states
  const [loadingExercises, setLoadingExercises] = useState(true);
  const [loadingModules, setLoadingModules] = useState(true);
  const [loadingPatients, setLoadingPatients] = useState(true);

  // Fetch exercises
  useEffect(() => {
    const fetchExercises = async () => {
      try {
        // Fetching exercises
        const data = (await apiGet("/ejercicios/")) as unknown as Exercise[];
                  // Exercises fetched successfully
        setExercises(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("❌ Error fetching exercises:", error);
        console.error("Error details:", error instanceof Error ? error.message : error);
        setExercises([]); // Set to empty array on error
        
        // Check if it's an authentication error
        if (error instanceof Error && (error.message.includes('401') || error.message.includes('unauthorized'))) {
          toast({
            title: "Error de Autenticación",
            description: "Por favor, inicia sesión nuevamente para acceder a los ejercicios.",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Error",
            description: "No se pudieron cargar los ejercicios. Por favor, intenta de nuevo.",
            variant: "destructive",
          });
        }
      } finally {
        setLoadingExercises(false);
      }
    };

    fetchExercises();
  }, []);

  // Fetch modules
  useEffect(() => {
    const fetchModules = async () => {
      try {
        // Fetching modules
        const data = (await apiGet("/modulos/")) as unknown as Module[];
                  // Modules fetched successfully
        setModules(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("❌ Error fetching modules:", error);
        console.error("Error details:", error instanceof Error ? error.message : error);
        setModules([]); // Set to empty array on error
        
        // Check if it's an authentication error
        if (error instanceof Error && (error.message.includes('401') || error.message.includes('unauthorized'))) {
          toast({
            title: "Error de Autenticación",
            description: "Por favor, inicia sesión nuevamente para acceder a los módulos.",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Error",
            description: "No se pudieron cargar los módulos. Por favor, intenta de nuevo.",
            variant: "destructive",
          });
        }
      } finally {
        setLoadingModules(false);
      }
    };

    fetchModules();
  }, []);

  // Fetch patients
  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const data = (await apiGet("/pacientes/")) as unknown as UnifiedPatient[];
        setPatients(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Error fetching patients:", error);
        setPatients([]); // Set to empty array on error
        toast({
          title: "Error",
          description: "No se pudieron cargar los pacientes. Por favor, intenta de nuevo.",
          variant: "destructive",
        });
      } finally {
        setLoadingPatients(false);
      }
    };

    fetchPatients();
  }, []);

  // Fetch exercise-patient assignments
  useEffect(() => {
    const fetchExercisePatientAssignments = async () => {
      try {
        const data = (await apiGet("/paciente-ejercicios/")) as unknown as PacienteEjercicio[];
        setExercisePatientAssignments(data || []);
      } catch (error) {
        console.error("Error fetching exercise-patient assignments:", error);
        // Silent fail for assignments as it's not critical for basic functionality
      }
    };

    fetchExercisePatientAssignments();
  }, []);

  // Fetch module-patient assignments
  useEffect(() => {
    const fetchModulePatientAssignments = async () => {
      try {
        const data = (await apiGet("/paciente-modulos/")) as unknown as PacienteModulo[];
        setModulePatientAssignments(data || []);
      } catch (error) {
        console.error("Error fetching module-patient assignments:", error);
        // Silent fail for assignments as it's not critical for basic functionality
      }
    };

    fetchModulePatientAssignments();
  }, []);

  // Fetch all module exercises
  const fetchModuleExercises = async () => {
    try {
      const data = (await apiGet("/modulo-ejercicios/")) as unknown as ModuleExercise[];
      setModuleExercises(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching module exercises:", error);
      setModuleExercises([]);
    }
  };

  // Fetch module exercises for editing
  const fetchModuleExerciseRelationships = async (moduleId: number) => {
    try {
      const data = (await apiGet(`/modulo-ejercicios/modulo/${moduleId}`)) as unknown as ModuleExercise[];
      const moduleExerciseRelations = Array.isArray(data) ? data : [];
      
      // Update selectedExercises for the form
      const currentExerciseIds = moduleExerciseRelations.map(me => me.ejercicio_id);
      setSelectedExercises(currentExerciseIds);
      
      // Update moduleExercises state to ensure edit logic works correctly
      // Remove existing entries for this module and add the current ones
      const otherModuleExercises = moduleExercises.filter(me => me.modulo_id !== moduleId);
      setModuleExercises([...otherModuleExercises, ...moduleExerciseRelations]);
      
              // Fetched module exercises and set selected exercises
      
    } catch (error) {
      console.error("Error fetching module exercises:", error);
      setSelectedExercises([]);
    }
  };

  // Handle exercise operations
  const handleAddExercise = async () => {
    if (!newExercise.titulo) {
      toast({
        title: "Error",
        description: "Por favor, ingresa un título para el ejercicio.",
        variant: "destructive",
      });
      return;
    }

    try {
      const createdExercise = (await apiPost("/ejercicios/", newExercise)) as unknown as Exercise;
      setExercises([...exercises, createdExercise]);

      // Assign exercise to selected patients
      if (selectedPatients.length > 0) {
        const patientAssignmentPromises = selectedPatients.map(patientId =>
          apiPost("/paciente-ejercicios/", {
            paciente_id: patientId,
            ejercicio_id: createdExercise.id,
          })
        );

        await Promise.all(patientAssignmentPromises);

        // Update local state with new assignments
        const newAssignments = selectedPatients.map(patientId => ({
          paciente_id: patientId,
          ejercicio_id: createdExercise.id,
          asignado_en: new Date().toISOString(),
        }));
        setExercisePatientAssignments([...exercisePatientAssignments, ...newAssignments]);
      }

      setIsAddExerciseOpen(false);
      setNewExercise({ titulo: "", descripcion: "", categoria: "", archivo_url: [], archivo_ids: [] });
      setSelectedPatients([]);

      toast({
        title: "Éxito",
        description: `Ejercicio creado correctamente${selectedPatients.length > 0 ? ` y asignado a ${selectedPatients.length} paciente(s)` : ''}.`,
      });
    } catch (error) {
      console.error("Error creating exercise:", error);
      toast({
        title: "Error",
        description: "No se pudo crear el ejercicio. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  const handleEditExercise = async () => {
    if (!selectedExercise || !selectedExercise.id) return;

    try {
      const updatedExercise = (await apiPut(`/ejercicios/${selectedExercise.id}`, newExercise)) as unknown as Exercise;
      setExercises(exercises.map(ex => ex.id === selectedExercise.id ? updatedExercise : ex));

      // Update patient assignments
      // Fetch the latest assignments from the server
      const currentAssignments = (await apiGet(`/paciente-ejercicios/ejercicio/${selectedExercise.id}`)) as PacienteEjercicio[];
      const currentPatientIds = currentAssignments.map(assignment => assignment.paciente_id);

      // Patients to add (in selectedPatients but not in currentPatientIds)
      const patientsToAdd = selectedPatients.filter(patientId => !currentPatientIds.includes(patientId));
      
      // Patients to remove (in currentPatientIds but not in selectedPatients)
      const patientsToRemove = currentPatientIds.filter(patientId => !selectedPatients.includes(patientId));

      // Add new patient assignments
      if (patientsToAdd.length > 0) {
        const addAssignmentPromises = patientsToAdd.map(patientId =>
          apiPost("/paciente-ejercicios/", {
            paciente_id: patientId,
            ejercicio_id: selectedExercise.id,
          })
        );
        await Promise.all(addAssignmentPromises);

        const newAssignments = patientsToAdd.map(patientId => ({
          paciente_id: patientId,
          ejercicio_id: selectedExercise.id,
          asignado_en: new Date().toISOString(),
        }));
        setExercisePatientAssignments([...exercisePatientAssignments, ...newAssignments]);
      }

      // Remove patient assignments
      if (patientsToRemove.length > 0) {
        const removeAssignmentPromises = patientsToRemove.map(patientId =>
          apiDelete(`/paciente-ejercicios/paciente/${patientId}/ejercicio/${selectedExercise.id}`)
        );
        await Promise.all(removeAssignmentPromises);

        setExercisePatientAssignments(
          exercisePatientAssignments.filter(
            assignment => !(assignment.ejercicio_id === selectedExercise.id && patientsToRemove.includes(assignment.paciente_id))
          )
        );
      }

      setIsEditExerciseOpen(false);
      setSelectedExercise(null);
      setSelectedPatients([]);

      toast({
        title: "Éxito",
        description: "Ejercicio actualizado correctamente.",
      });
    } catch (error) {
      console.error("Error updating exercise:", error);
      toast({
        title: "Error",
        description: "No se pudo actualizar el ejercicio. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteExercise = async () => {
    if (!exerciseToDelete) return;

    try {
      await apiDelete(`/ejercicios/${exerciseToDelete}`);
      setExercises(exercises.filter(ex => ex.id !== exerciseToDelete));
      setIsDeleteExerciseDialogOpen(false);
      setExerciseToDelete(null);

      toast({
        title: "Éxito",
        description: "Ejercicio eliminado correctamente.",
      });
    } catch (error) {
      console.error("Error deleting exercise:", error);
      toast({
        title: "Error",
        description: "No se pudo eliminar el ejercicio. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  // Handle module operations
  const handleAddModule = async () => {
    if (!newModule.titulo) {
      toast({
        title: "Error",
        description: "Por favor, ingresa un título para el módulo.",
        variant: "destructive",
      });
      return;
    }

    try {
      // First create the module
      const createdModule = (await apiPost("/modulos/", newModule)) as unknown as Module;
      setModules([...modules, createdModule]);

      // Then create module-exercise relationships
      const moduleExercisePromises = selectedExercises.map(exerciseId =>
        apiPost("/modulo-ejercicios/", {
          modulo_id: createdModule.id,
          ejercicio_id: exerciseId,
        })
      );

      await Promise.all(moduleExercisePromises);

      // Update the moduleExercises state
      const newModuleExercises = selectedExercises.map(exerciseId => ({
        modulo_id: createdModule.id,
        ejercicio_id: exerciseId,
        orden: null,
      }));
      setModuleExercises([...moduleExercises, ...newModuleExercises]);

      // Assign module to selected patients
      if (selectedPatients.length > 0) {
        const patientAssignmentPromises = selectedPatients.map(patientId =>
          apiPost("/paciente-modulos/", {
            paciente_id: patientId,
            modulo_id: createdModule.id,
          })
        );

        await Promise.all(patientAssignmentPromises);

        // Update local state with new assignments
        const newAssignments = selectedPatients.map(patientId => ({
          paciente_id: patientId,
          modulo_id: createdModule.id,
          asignado_en: new Date().toISOString(),
        }));
        setModulePatientAssignments([...modulePatientAssignments, ...newAssignments]);
      }

      setIsAddModuleOpen(false);
      setNewModule({ titulo: "", descripcion: "" });
      setSelectedExercises([]);
      setSelectedPatients([]);
          
      toast({
        title: "Éxito",
        description: `Módulo creado correctamente${selectedPatients.length > 0 ? ` y asignado a ${selectedPatients.length} paciente(s)` : ''}.`,
      });
    } catch (error) {
      console.error("Error creating module:", error);
      toast({
        title: "Error",
        description: "No se pudo crear el módulo. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  const handleEditModule = async () => {
    if (!selectedModule || !selectedModule.id) return;

    try {
              // Starting module edit

      const updatedModule = (await apiPut(`/modulos/${selectedModule.id}`, newModule)) as unknown as Module;
      setModules(modules.map(mod => mod.id === selectedModule.id ? updatedModule : mod));

      // Fetch current exercise assignments directly from the backend
              // Fetching current module exercises from backend
      const currentModuleExercisesData = await apiGet(`/modulo-ejercicios/modulo/${selectedModule.id}`) as unknown as ModuleExercise[];
      const currentModuleExercises = Array.isArray(currentModuleExercisesData) ? currentModuleExercisesData : [];
      const currentExerciseIds = currentModuleExercises.map(me => me.ejercicio_id);

              // Current exercise assignments for module (from backend)

      // Exercises to add (in selectedExercises but not in currentExerciseIds)
      const exercisesToAdd = selectedExercises.filter(exerciseId => !currentExerciseIds.includes(exerciseId));
      
      // Exercises to remove (in currentExerciseIds but not in selectedExercises)
      const exercisesToRemove = currentExerciseIds.filter(exerciseId => !selectedExercises.includes(exerciseId));

              // Exercises to add and remove

      // Add new exercise assignments
      if (exercisesToAdd.length > 0) {
                  // Adding exercises to module
        
        const addExercisePromises = exercisesToAdd.map(async (exerciseId) => {
          try {
            const result = await apiPost("/modulo-ejercicios/", {
              modulo_id: selectedModule.id,
              ejercicio_id: exerciseId,
            });
            // Successfully added exercise to module
            return result;
          } catch (error: any) {
            console.error('Error adding exercise', exerciseId, 'to module', selectedModule.id, ':', error);
            
            // Check if it's a duplicate assignment error
            if (error?.response?.status === 400 && error?.response?.data?.detail?.includes('already assigned')) {
              // Exercise is already assigned to module - skipping
              return null; // Skip this assignment as it already exists
            }
            
            throw error; // Re-throw other errors
          }
        });
        
        try {
          const results = await Promise.all(addExercisePromises);
          const successfulAssignments = results.filter((result): result is ModuleExercise => result !== null);
          
          const newModuleExercises = successfulAssignments.map(result => ({
            modulo_id: selectedModule.id,
            ejercicio_id: result.ejercicio_id,
            orden: result.orden || null,
          }));
          
          // Update moduleExercises state: remove old entries for this module and add new ones
          const otherModuleExercises = moduleExercises.filter(me => me.modulo_id !== selectedModule.id);
          const remainingCurrentExercises = currentModuleExercises.filter(me => !exercisesToRemove.includes(me.ejercicio_id));
          setModuleExercises([...otherModuleExercises, ...remainingCurrentExercises, ...newModuleExercises]);
        } catch (error: any) {
          console.error('Error in exercise assignment batch:', error);
          throw error;
        }
      }

      // Remove exercise assignments
      if (exercisesToRemove.length > 0) {
        // Removing exercises from module
        
        const removeExercisePromises = exercisesToRemove.map(async (exerciseId) => {
          try {
            await apiDelete(`/modulo-ejercicios/modulo/${selectedModule.id}/ejercicio/${exerciseId}`);
            // Successfully removed exercise from module
          } catch (error: any) {
            console.error('Error removing exercise', exerciseId, 'from module', selectedModule.id, ':', error);
            
            // If the relationship doesn't exist (404), just continue
            if (error?.response?.status === 404) {
              // Exercise was not assigned to module - skipping
              return;
            }
            
            throw error;
          }
        });
        
        await Promise.all(removeExercisePromises);

        // If we didn't handle additions above, update state now
        if (exercisesToAdd.length === 0) {
          const otherModuleExercises = moduleExercises.filter(me => me.modulo_id !== selectedModule.id);
          const remainingCurrentExercises = currentModuleExercises.filter(me => !exercisesToRemove.includes(me.ejercicio_id));
          setModuleExercises([...otherModuleExercises, ...remainingCurrentExercises]);
        }
      }

      // Update patient assignments (moved outside the exercisesToRemove block)
      const currentAssignments = modulePatientAssignments.filter(assignment => assignment.modulo_id === selectedModule.id);
      const currentPatientIds = currentAssignments.map(assignment => assignment.paciente_id);

      // Patients to add (in selectedPatients but not in currentPatientIds)
      const patientsToAdd = selectedPatients.filter(patientId => !currentPatientIds.includes(patientId));
      
      // Patients to remove (in currentPatientIds but not in selectedPatients)
      const patientsToRemove = currentPatientIds.filter(patientId => !selectedPatients.includes(patientId));

              // Patient assignments - current and selected

      // Add new patient assignments
      if (patientsToAdd.length > 0) {
        // Adding patient assignments
        const addAssignmentPromises = patientsToAdd.map(patientId =>
          apiPost("/paciente-modulos/", {
            paciente_id: patientId,
            modulo_id: selectedModule.id,
          })
        );
        await Promise.all(addAssignmentPromises);

        const newAssignments = patientsToAdd.map(patientId => ({
          paciente_id: patientId,
          modulo_id: selectedModule.id,
          asignado_en: new Date().toISOString(),
        }));
        setModulePatientAssignments([...modulePatientAssignments, ...newAssignments]);
                  // Successfully added patient assignments
      }

      // Remove patient assignments
      if (patientsToRemove.length > 0) {
        // Removing patient assignments
        const removeAssignmentPromises = patientsToRemove.map(patientId =>
          apiDelete(`/paciente-modulos/${patientId}/${selectedModule.id}`)
        );
        await Promise.all(removeAssignmentPromises);

        setModulePatientAssignments(
          modulePatientAssignments.filter(
            assignment => !(assignment.modulo_id === selectedModule.id && patientsToRemove.includes(assignment.paciente_id))
          )
        );
                  // Successfully removed patient assignments
      }

      // Success cleanup (moved outside and always executes)
      setIsEditModuleOpen(false);
      setSelectedPatients([]);
      setSelectedExercises([]);
      setSelectedModule(null);

      toast({
        title: "Éxito",
        description: "Módulo actualizado correctamente.",
      });
    } catch (error) {
      console.error("Error updating module:", error);
      toast({
        title: "Error",
        description: "No se pudo actualizar el módulo. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteModule = async () => {
    if (!moduleToDelete) return;

    try {
      await apiDelete(`/modulos/${moduleToDelete}`);
      setModules(modules.filter(mod => mod.id !== moduleToDelete));
      setIsDeleteModuleDialogOpen(false);
      setModuleToDelete(null);
            
      toast({
        title: "Éxito",
        description: "Módulo eliminado correctamente.",
      });
    } catch (error) {
      console.error("Error deleting module:", error);
      toast({
        title: "Error",
        description: "No se pudo eliminar el módulo. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  // Handle module-exercise relationships
  const handleAddExerciseToModule = async (moduleId: number, exerciseId: number) => {
    try {
      const newModuleExercise = (await apiPost("/modulo-ejercicios/", {
        modulo_id: moduleId,
        ejercicio_id: exerciseId,
      })) as unknown as ModuleExercise;
      
      setModuleExercises([...moduleExercises, newModuleExercise]);

      toast({
        title: "Éxito",
        description: "Ejercicio añadido al módulo correctamente.",
      });
    } catch (error) {
      console.error("Error adding exercise to module:", error);
      toast({
        title: "Error",
        description: "No se pudo añadir el ejercicio al módulo. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  const handleRemoveExerciseFromModule = async (moduleId: number, exerciseId: number) => {
    try {
      await apiDelete(`/modulo-ejercicios/modulo/${moduleId}/ejercicio/${exerciseId}`);

      setModuleExercises(moduleExercises.filter(
        me => !(me.modulo_id === moduleId && me.ejercicio_id === exerciseId)
      ));
      
      toast({
        title: "Éxito",
        description: "Ejercicio removido del módulo correctamente.",
      });
    } catch (error) {
      console.error("Error removing exercise from module:", error);
      toast({
        title: "Error",
        description: "No se pudo remover el ejercicio del módulo. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  // Helper function to extract filename from URL
  const getFileNameFromUrl = (url: string, index: number): string => {
    return url.split('/').pop() || `archivo_${index + 1}`;
  };

  // Handle file upload completion
  const handleFileUploadComplete = (fileUrl: string, fileKey: string, fileName: string) => {
    setNewExercise(prev => ({
      ...prev,
      archivo_url: [...prev.archivo_url, fileUrl],
      archivo_ids: [...prev.archivo_ids, fileKey]
    }));
  };

  // Handle file deletion
  const handleFileDelete = async (fileKey: string) => {
    try {
      const response = await fetch('/aws-s3/delete-file', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          file_key: fileKey
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to delete file');
      }

      // Remove the file from the exercise arrays
      setNewExercise(prev => ({
        ...prev,
        archivo_url: prev.archivo_url.filter((_, index) => prev.archivo_ids[index] !== fileKey),
        archivo_ids: prev.archivo_ids.filter(id => id !== fileKey)
      }));

      toast({
        title: "Éxito",
        description: "Archivo eliminado correctamente.",
      });
    } catch (error) {
      console.error("Error deleting file:", error);
      toast({
        title: "Error",
        description: "No se pudo eliminar el archivo. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  // Handle file download
  const handleDownloadFile = async (fileUrl: string, fileName?: string) => {
    try {
      // Extract the file key from the URL
      const fileKey = fileUrl.replace('/aws-s3/files/', '');
      
      const response = await apiGet(`/aws-s3/files/${fileKey}`) as {
        download_url: string;
        file_key: string;
        expires_in: number;
      };
      
      // Open in new tab for viewing/downloading
      window.open(response.download_url, '_blank');
      
    } catch (error) {
      console.error('Error getting file URL:', error);
      toast({
        title: "Error",
        description: "Error al acceder al archivo. Por favor intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  // Handle download all files
  const handleDownloadAllFiles = async (exercise: Exercise) => {
    if (!exercise.archivo_url || exercise.archivo_url.length === 0) {
      toast({
        title: "Sin archivos",
        description: "Este ejercicio no tiene archivos para descargar.",
        variant: "destructive",
      });
      return;
    }

    try {
      for (let i = 0; i < exercise.archivo_url.length; i++) {
        const fileUrl = exercise.archivo_url[i];
        
        try {
          // Extract the file key from the URL
          const fileKey = fileUrl.replace('/aws-s3/files/', '');
          
          const response = await apiGet(`/aws-s3/files/${fileKey}`) as {
            download_url: string;
            file_key: string;
            expires_in: number;
          };
          
          // Open each file in a new tab
          window.open(response.download_url, '_blank');
          
          // Small delay between opening tabs
          await new Promise(resolve => setTimeout(resolve, 500));
        } catch (error) {
          console.error(`Error getting URL for file ${i + 1}:`, error);
        }
      }
      
      toast({
        title: "Archivos abiertos",
        description: "Los archivos se han abierto en nuevas pestañas.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al acceder a los archivos.",
        variant: "destructive",
      });
    }
  };

  // Filter functions
  const filteredExercises = (exercises || []).filter(exercise =>
    exercise.titulo.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (exercise.descripcion && exercise.descripcion.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredModules = (modules || []).filter(module =>
    module.titulo.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (module.descripcion && module.descripcion.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Render functions
  const renderExerciseCard = (exercise: Exercise) => (
    <Card 
      key={exercise.id} 
      className="overflow-hidden h-48 cursor-pointer hover:shadow-md transition-shadow"
      onClick={() => {
        setSelectedExercise(exercise);
        setNewExercise({
          titulo: exercise.titulo,
          descripcion: exercise.descripcion || "",
          categoria: exercise.categoria || "",
          archivo_url: exercise.archivo_url || [],
          archivo_ids: [],
        });
        // Pre-populate selected patients for this exercise
        const assignedPatients = exercisePatientAssignments
          .filter(assignment => assignment.ejercicio_id === exercise.id)
          .map(assignment => assignment.paciente_id);
        setSelectedPatients(assignedPatients);
        // Fetch module exercises to show module assignments
        fetchModuleExercises();
        setIsExerciseDetailOpen(true);
      }}
    >
      <CardHeader className="p-4 bg-therapy-light-cream/30">
        <div className="flex justify-between items-start">
          <div className="flex items-center space-x-4">
            <Dumbbell className="h-6 w-6 text-therapy-green" />
            <div>
              <CardTitle className="text-md">{exercise.titulo}</CardTitle>
              {exercise.categoria && (
                <p className="text-sm text-gray-500">{exercise.categoria}</p>
              )}
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button variant="ghost" size="icon">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedExercise(exercise);
                  setNewExercise({
                    titulo: exercise.titulo,
                    descripcion: exercise.descripcion || "",
                    categoria: exercise.categoria || "",
                    archivo_url: exercise.archivo_url || [],
                    archivo_ids: [],
                  });
                  // Pre-populate selected patients for this exercise
                  const assignedPatients = exercisePatientAssignments
                    .filter(assignment => assignment.ejercicio_id === exercise.id)
                    .map(assignment => assignment.paciente_id);
                  setSelectedPatients(assignedPatients);
                  // Fetch module exercises to show module assignments
                  fetchModuleExercises();
                  setIsExerciseDetailOpen(true);
                }}
              >
                <FileText className="mr-2 h-4 w-4" />
                <span>Ver detalles</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedExercise(exercise);
                  setNewExercise({
                    titulo: exercise.titulo,
                    descripcion: exercise.descripcion || "",
                    categoria: exercise.categoria || "",
                    archivo_url: exercise.archivo_url || [],
                    archivo_ids: [],
                  });
                  // Pre-populate selected patients for this exercise
                  const assignedPatients = exercisePatientAssignments
                    .filter(assignment => assignment.ejercicio_id === exercise.id)
                    .map(assignment => assignment.paciente_id);
                  setSelectedPatients(assignedPatients);
                  setIsEditExerciseOpen(true);
                }}
              >
                <Edit className="mr-2 h-4 w-4" />
                <span>Editar</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  setExerciseToDelete(exercise.id);
                  setIsDeleteExerciseDialogOpen(true);
                }}
                className="text-red-600"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                <span>Eliminar</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        {exercise.descripcion && (
          <p className="text-sm text-gray-600 mb-2 line-clamp-2">{exercise.descripcion}</p>
        )}
        {exercise.archivo_url && exercise.archivo_url.length > 0 && (
          <div className="flex items-center space-x-2">
            <FileText className="h-4 w-4 text-gray-500" />
            <span className="text-sm text-gray-600">
              {exercise.archivo_url.length} archivo{exercise.archivo_url.length !== 1 ? 's' : ''}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );

  const renderModuleCard = (module: Module) => (
    <Card 
      key={module.id} 
      className="overflow-hidden h-48 cursor-pointer hover:shadow-md transition-shadow"
      onClick={() => {
        setSelectedModule(module);
        fetchModuleExerciseRelationships(module.id);
        setIsModuleDetailOpen(true);
      }}
    >
      <CardHeader className="p-4 bg-therapy-light-cream/30">
        <div className="flex justify-between items-start">
          <div className="flex items-center space-x-4">
            <BookOpen className="h-6 w-6 text-therapy-green" />
            <div>
              <CardTitle className="text-md">{module.titulo}</CardTitle>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button variant="ghost" size="icon">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setSelectedModule(module);
                  fetchModuleExerciseRelationships(module.id);
                  setIsModuleDetailOpen(true);
                }}
              >
                <FileText className="mr-2 h-4 w-4" />
                <span>Ver detalles</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setSelectedModule(module);
                  setNewModule({
                    titulo: module.titulo,
                    descripcion: module.descripcion || "",
                  });
                  // Fetch current exercises for this module
                  fetchModuleExerciseRelationships(module.id);
                  // Pre-populate selected patients for this module
                  const assignedPatients = modulePatientAssignments
                    .filter(assignment => assignment.modulo_id === module.id)
                    .map(assignment => assignment.paciente_id);
                  setSelectedPatients(assignedPatients);
                  setIsEditModuleOpen(true);
                }}
              >
                <Edit className="mr-2 h-4 w-4" />
                <span>Editar</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setModuleToDelete(module.id);
                  setIsDeleteModuleDialogOpen(true);
                }}
                className="text-red-600"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                <span>Eliminar</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        {module.descripcion && (
          <p className="text-sm text-gray-600">{module.descripcion}</p>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
            <div className="flex justify-between items-center">
              <h1 className="text-2xl font-bold text-therapy-navy">Banco de Ejercicios</h1>
            </div>

            <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <Input
          placeholder="Buscar ejercicios o módulos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 pr-4 py-2"
              />
            </div>

      <Tabs defaultValue="ejercicios" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="ejercicios" className="flex items-center gap-2">
            <Dumbbell className="h-4 w-4" />
            Ejercicios
          </TabsTrigger>
          <TabsTrigger value="modulos" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Módulos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ejercicios" className="mt-4">
          <div className="flex justify-end mb-4">
            <Button onClick={() => {
              setNewExercise({ titulo: "", descripcion: "", categoria: "", archivo_url: [], archivo_ids: [] });
              setSelectedPatients([]);
              setIsAddExerciseOpen(true);
            }}>
              <Plus className="mr-2 h-4 w-4" />
              Nuevo Ejercicio
                            </Button>
                          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredExercises.map(renderExerciseCard)}
            </div>
          {!loadingExercises && filteredExercises.length === 0 && (
            <div className="text-center py-10">
              <p className="text-gray-500">
                {searchQuery
                  ? "No se encontraron ejercicios que coincidan con la búsqueda."
                  : "No hay ejercicios registrados."}
              </p>
          </div>
          )}
        </TabsContent>

        <TabsContent value="modulos" className="mt-4">
          <div className="flex justify-end mb-4">
            <Button onClick={() => {
              setNewModule({ titulo: "", descripcion: "" });
              setSelectedExercises([]);
              setSelectedPatients([]);
              setIsAddModuleOpen(true);
            }}>
                <Plus className="mr-2 h-4 w-4" />
                Nuevo Módulo
              </Button>
            </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredModules.map(renderModuleCard)}
            </div>
          {!loadingModules && filteredModules.length === 0 && (
            <div className="text-center py-10">
              <p className="text-gray-500">
                {searchQuery
                  ? "No se encontraron módulos que coincidan con la búsqueda."
                  : "No hay módulos registrados."}
              </p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Exercise Detail Dialog */}
      <Dialog open={isExerciseDetailOpen} onOpenChange={setIsExerciseDetailOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[600px] max-h-[80vh] overflow-y-auto mx-auto">
          <DialogHeader>
            <DialogTitle className="break-words">{selectedExercise?.titulo}</DialogTitle>
            <DialogDescription>
              Detalles del ejercicio
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 overflow-hidden">
            {selectedExercise?.categoria && (
              <div>
                <Badge variant="outline">
                  {selectedExercise.categoria}
                </Badge>
              </div>
            )}
            {selectedExercise?.descripcion && (
            <div>
                <h3 className="text-sm font-semibold mb-2">Descripción</h3>
                <p className="text-sm text-gray-600 break-words">{selectedExercise.descripcion}</p>
              </div>
            )}
            {selectedExercise?.archivo_url && selectedExercise.archivo_url.length > 0 && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                  <h3 className="text-sm font-semibold break-words">Archivos adjuntos</h3>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownloadAllFiles(selectedExercise!)}
                    className="flex items-center space-x-2 flex-shrink-0"
                  >
                    <DownloadCloud className="h-4 w-4" />
                    <span className="hidden xs:inline">Descargar todos</span>
                  </Button>
                </div>
                <div className="space-y-2">
                  {selectedExercise.archivo_url.map((url, index) => {
                    // Extract filename from URL path
                    const fileName = url.split('/').pop() || `archivo_${index + 1}`;
                    return (
                      <div key={index} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 border rounded-lg bg-gray-50 gap-2">
                        <div className="flex items-center space-x-3 min-w-0 flex-1">
                          <FileText className="h-5 w-5 text-gray-600 flex-shrink-0" />
                          <div className="min-w-0 flex-1 overflow-hidden">
                            <p className="text-sm font-medium truncate">{fileName}</p>
                            <p className="text-xs text-gray-500">Archivo {index + 1}</p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownloadFile(url, fileName)}
                          className="flex items-center space-x-2 flex-shrink-0"
                        >
                          <Download className="h-4 w-4" />
                          <span className="hidden sm:inline">Descargar</span>
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            <div>
              <h3 className="text-sm font-semibold mb-2 break-words">Pacientes asignados</h3>
              <div className="space-y-2">
                {exercisePatientAssignments
                  .filter(assignment => assignment.ejercicio_id === selectedExercise?.id)
                  .map(assignment => {
                    const patient = patients.find(p => p.id === assignment.paciente_id);
                    return patient ? (
                      <div key={assignment.paciente_id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-2 border rounded gap-2">
                        <div className="min-w-0 flex-1 overflow-hidden">
                          <span className="text-sm font-medium truncate block">{patient.nombre} {patient.apellido}</span>
                          <p className="text-xs text-gray-500">
                            Asignado: {new Date(assignment.asignado_en).toLocaleDateString()}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            try {
                              await apiDelete(`/paciente-ejercicios/${assignment.paciente_id}/${assignment.ejercicio_id}`);
                              setExercisePatientAssignments(
                                exercisePatientAssignments.filter(
                                  a => !(a.paciente_id === assignment.paciente_id && a.ejercicio_id === assignment.ejercicio_id)
                                )
                              );
                              toast({
                                title: "Éxito",
                                description: "Ejercicio desasignado del paciente correctamente.",
                              });
                            } catch (error) {
                              console.error("Error removing exercise from patient:", error);
                              toast({
                                title: "Error",
                                description: "No se pudo desasignar el ejercicio del paciente.",
                                variant: "destructive",
                              });
                            }
                          }}
                          className="flex-shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : null;
                  })}
                {exercisePatientAssignments.filter(assignment => assignment.ejercicio_id === selectedExercise?.id).length === 0 && (
                  <p className="text-sm text-gray-500">No hay pacientes asignados a este ejercicio.</p>
                )}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold mb-2 break-words">Módulos asignados</h3>
              <div className="space-y-2">
                {moduleExercises
                  .filter(me => me.ejercicio_id === selectedExercise?.id)
                  .map(me => {
                    const module = modules.find(m => m.id === me.modulo_id);
                    return module ? (
                      <div key={me.modulo_id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-2 border rounded gap-2">
                        <span className="text-sm min-w-0 flex-1 overflow-hidden truncate">{module.titulo}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveExerciseFromModule(me.modulo_id, me.ejercicio_id)}
                          className="flex-shrink-0"
                        >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                    ) : null;
                  })}
                {moduleExercises.filter(me => me.ejercicio_id === selectedExercise?.id).length === 0 && (
                  <p className="text-sm text-gray-500">No hay módulos asignados a este ejercicio.</p>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Module Detail Dialog */}
      <Dialog open={isModuleDetailOpen} onOpenChange={setIsModuleDetailOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[600px] max-h-[80vh] overflow-y-auto mx-auto">
          <DialogHeader>
            <DialogTitle className="break-words">{selectedModule?.titulo}</DialogTitle>
            <DialogDescription className="break-words">
              {selectedModule?.descripcion}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 overflow-hidden">
            <div>
              <h3 className="text-sm font-semibold mb-2 break-words">Pacientes asignados</h3>
              <div className="space-y-2">
                {modulePatientAssignments
                  .filter(assignment => assignment.modulo_id === selectedModule?.id)
                  .map(assignment => {
                    const patient = patients.find(p => p.id === assignment.paciente_id);
                    return patient ? (
                      <div key={assignment.paciente_id} className="flex items-center justify-between p-2 border rounded">
                        <div>
                          <span className="text-sm font-medium">{patient.nombre} {patient.apellido}</span>
                          <p className="text-xs text-gray-500">
                            Asignado: {new Date(assignment.asignado_en).toLocaleDateString()}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            try {
                              await apiDelete(`/paciente-modulos/${assignment.paciente_id}/${assignment.modulo_id}`);
                              setModulePatientAssignments(
                                modulePatientAssignments.filter(
                                  a => !(a.paciente_id === assignment.paciente_id && a.modulo_id === assignment.modulo_id)
                                )
                              );
                              toast({
                                title: "Éxito",
                                description: "Módulo desasignado del paciente correctamente.",
                              });
                            } catch (error) {
                              console.error("Error removing module from patient:", error);
                              toast({
                                title: "Error",
                                description: "No se pudo desasignar el módulo del paciente.",
                                variant: "destructive",
                              });
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : null;
                  })}
                {modulePatientAssignments.filter(assignment => assignment.modulo_id === selectedModule?.id).length === 0 && (
                  <p className="text-sm text-gray-500">No hay pacientes asignados a este módulo.</p>
                )}
              </div>
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-sm font-semibold break-words">Ejercicios asignados</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    // TODO: Implement add exercise to module
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Añadir ejercicio
                </Button>
              </div>
              <div className="space-y-2">
                {moduleExercises
                  .filter(me => me.modulo_id === selectedModule?.id)
                  .map(me => {
                    const exercise = exercises.find(e => e.id === me.ejercicio_id);
                    return exercise ? (
                      <div key={me.ejercicio_id} className="flex items-center justify-between p-2 border rounded">
                        <div 
                          className="cursor-pointer flex-1"
                          onClick={() => {
                            setSelectedExercise(exercise);
                            setNewExercise({
                              titulo: exercise.titulo,
                              descripcion: exercise.descripcion || "",
                              categoria: exercise.categoria || "",
                              archivo_url: exercise.archivo_url || [],
                              archivo_ids: [],
                            });
                            // Pre-populate selected patients for this exercise
                            const assignedPatients = exercisePatientAssignments
                              .filter(assignment => assignment.ejercicio_id === exercise.id)
                              .map(assignment => assignment.paciente_id);
                            setSelectedPatients(assignedPatients);
                            // Fetch module exercises to show module assignments
                            fetchModuleExercises();
                            setIsExerciseDetailOpen(true);
                          }}
                        >
                          <p className="text-sm font-medium">{exercise.titulo}</p>
                          {exercise.categoria && (
                            <p className="text-xs text-gray-500">{exercise.categoria}</p>
                          )}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveExerciseFromModule(me.modulo_id, me.ejercicio_id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : null;
                  })}
                {moduleExercises.filter(me => me.modulo_id === selectedModule?.id).length === 0 && (
                  <p className="text-sm text-gray-500">No hay ejercicios asignados a este módulo.</p>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Exercise Dialog */}
      <Dialog open={isAddExerciseOpen} onOpenChange={setIsAddExerciseOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[600px] max-h-[80vh] overflow-y-auto mx-auto">
          <DialogHeader>
            <DialogTitle className="break-words">Nuevo Ejercicio</DialogTitle>
            <DialogDescription className="break-words">
              Completa la información para crear un nuevo ejercicio.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleAddExercise(); }}>
            <div className="space-y-4 py-4 overflow-hidden">
                <div className="space-y-2">
                <Label htmlFor="titulo" className="break-words">Título *</Label>
                  <Input
                  id="titulo"
                  value={newExercise.titulo}
                  onChange={(e) => setNewExercise({ ...newExercise, titulo: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                <Label htmlFor="descripcion" className="break-words">Descripción</Label>
                  <Textarea
                    id="descripcion"
                  value={newExercise.descripcion}
                  onChange={(e) => setNewExercise({ ...newExercise, descripcion: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                <Label htmlFor="categoria" className="break-words">Categoría</Label>
                <Select
                  value={newExercise.categoria}
                  onValueChange={(value) => setNewExercise({ ...newExercise, categoria: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona una categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    {categorias.map((categoria) => (
                      <SelectItem key={categoria} value={categoria}>
                        {categoria}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                </div>
                              <div className="space-y-2">
                <Label htmlFor="archivo_url" className="break-words">Archivos del Ejercicio</Label>
                <ExerciseFileUpload
                  onUploadComplete={handleFileUploadComplete}
                  disabled={false}
                  therapistId={user?.id}
                />
                {newExercise.archivo_url.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {newExercise.archivo_url.map((url, index) => (
                      <div key={index} className="p-3 border rounded-md bg-gray-50">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div className="flex items-center space-x-2 min-w-0 flex-1">
                            <FileText className="h-4 w-4 text-blue-600 flex-shrink-0" />
                            <span className="text-sm font-medium truncate">{newExercise.archivo_url[index]?.split('/').pop() || `archivo_${index + 1}`}</span>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleFileDelete(newExercise.archivo_ids[index])}
                            className="text-red-600 hover:text-red-800 flex-shrink-0"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
                <div className="space-y-2">
                  <Label className="break-words">Asignar a Pacientes</Label>
                  <div className="border rounded-md p-4 max-h-[200px] overflow-y-auto">
                    {loadingPatients ? (
                      <p className="text-sm text-gray-500">Cargando pacientes...</p>
                    ) : patients.length === 0 ? (
                      <p className="text-sm text-gray-500">No hay pacientes disponibles.</p>
                    ) : (
                      <div className="space-y-2">
                        {patients.map((patient) => (
                          <div key={patient.id} className="flex items-center space-x-2">
                            <Checkbox 
                              id={`patient-${patient.id}`}
                              checked={selectedPatients.includes(patient.id)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setSelectedPatients([...selectedPatients, patient.id]);
                                } else {
                                  setSelectedPatients(selectedPatients.filter(id => id !== patient.id));
                                }
                              }}
                            />
                            <label
                              htmlFor={`patient-${patient.id}`}
                              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 break-words"
                            >
                              <span className="break-words">{patient.nombre} {patient.apellido}</span>
                              {patient.edad && (
                                <span className="ml-2 text-xs text-gray-500">
                                  ({patient.edad} años)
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
                setIsAddExerciseOpen(false);
                setSelectedPatients([]);
              }} className="flex-shrink-0">
                  Cancelar
                </Button>
              <Button type="submit" className="flex-shrink-0">Guardar</Button>
              </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Exercise Dialog */}
      <Dialog open={isEditExerciseOpen} onOpenChange={setIsEditExerciseOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[600px] max-h-[80vh] overflow-y-auto mx-auto">
          <DialogHeader>
            <DialogTitle className="break-words">Editar Ejercicio</DialogTitle>
            <DialogDescription className="break-words">
              Modifica la información del ejercicio.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleEditExercise(); }}>
            <div className="space-y-4 py-4 overflow-hidden">
              <div className="space-y-2">
                <Label htmlFor="edit-titulo" className="break-words">Título *</Label>
                <Input
                  id="edit-titulo"
                  value={newExercise.titulo}
                  onChange={(e) => setNewExercise({ ...newExercise, titulo: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-descripcion" className="break-words">Descripción</Label>
                <Textarea
                  id="edit-descripcion"
                  value={newExercise.descripcion}
                  onChange={(e) => setNewExercise({ ...newExercise, descripcion: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-categoria" className="break-words">Categoría</Label>
                <Select
                  value={newExercise.categoria}
                  onValueChange={(value) => setNewExercise({ ...newExercise, categoria: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona una categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    {categorias.map((categoria) => (
                      <SelectItem key={categoria} value={categoria}>
                        {categoria}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-archivo_url" className="break-words">Archivos del Ejercicio</Label>
                <ExerciseFileUpload
                  onUploadComplete={handleFileUploadComplete}
                  disabled={false}
                  therapistId={user?.id}
                />
                {newExercise.archivo_url.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {newExercise.archivo_url.map((url, index) => (
                      <div key={index} className="p-3 border rounded-md bg-gray-50">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div className="flex items-center space-x-2 min-w-0 flex-1">
                            <FileText className="h-4 w-4 text-blue-600 flex-shrink-0" />
                            <span className="text-sm font-medium truncate">{newExercise.archivo_url[index]?.split('/').pop() || `archivo_${index + 1}`}</span>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleFileDelete(newExercise.archivo_ids[index])}
                            className="text-red-600 hover:text-red-800 flex-shrink-0"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label className="break-words">Pacientes Asignados</Label>
                <div className="border rounded-md p-4 max-h-[200px] overflow-y-auto">
                  {loadingPatients ? (
                    <p className="text-sm text-gray-500">Cargando pacientes...</p>
                  ) : patients.length === 0 ? (
                    <p className="text-sm text-gray-500">No hay pacientes disponibles.</p>
                  ) : (
                    <div className="space-y-2">
                      {patients.map((patient) => (
                        <div key={patient.id} className="flex items-center space-x-2">
                          <Checkbox 
                            id={`edit-patient-${patient.id}`}
                            checked={selectedPatients.includes(patient.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedPatients([...selectedPatients, patient.id]);
                              } else {
                                setSelectedPatients(selectedPatients.filter(id => id !== patient.id));
                              }
                            }}
                          />
                          <label
                            htmlFor={`edit-patient-${patient.id}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 break-words"
                          >
                            {patient.nombre} {patient.apellido}
                            {patient.edad && (
                              <span className="ml-2 text-xs text-gray-500">
                                ({patient.edad} años)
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
                setIsEditExerciseOpen(false);
                setSelectedPatients([]);
              }} className="flex-shrink-0">
              Cancelar
            </Button>
              <Button type="submit" className="flex-shrink-0">Guardar cambios</Button>
          </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Exercise Dialog */}
      <Dialog open={isDeleteExerciseDialogOpen} onOpenChange={setIsDeleteExerciseDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Confirmar eliminación</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar este ejercicio? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteExerciseDialogOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeleteExercise}>
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Module Dialog */}
      <Dialog open={isAddModuleOpen} onOpenChange={setIsAddModuleOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[600px] max-h-[90vh] overflow-y-auto mx-auto">
          <DialogHeader>
            <DialogTitle className="break-words">Nuevo Módulo</DialogTitle>
            <DialogDescription className="break-words">
              Completa la información para crear un nuevo módulo.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleAddModule(); }}>
            <div className="space-y-4 py-4 overflow-hidden">
                  <div className="space-y-2">
                <Label htmlFor="modulo-titulo" className="break-words">Título *</Label>
                    <Input
                  id="modulo-titulo"
                  value={newModule.titulo}
                  onChange={(e) => setNewModule({ ...newModule, titulo: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                <Label htmlFor="modulo-descripcion" className="break-words">Descripción</Label>
                    <Textarea
                  id="modulo-descripcion"
                  value={newModule.descripcion}
                  onChange={(e) => setNewModule({ ...newModule, descripcion: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                <Label className="break-words">Ejercicios</Label>
                <div className="border rounded-md p-4 max-h-[200px] overflow-y-auto">
                  {exercises.length === 0 ? (
                    <p className="text-sm text-gray-500">No hay ejercicios disponibles.</p>
                      ) : (
                        <div className="space-y-2">
                      {exercises.map((exercise) => (
                        <div key={exercise.id} className="flex items-center space-x-2">
                              <Checkbox 
                            id={`exercise-${exercise.id}`}
                            checked={selectedExercises.includes(exercise.id)}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                setSelectedExercises([...selectedExercises, exercise.id]);
                                  } else {
                                setSelectedExercises(selectedExercises.filter(id => id !== exercise.id));
                                  }
                                }}
                              />
                          <label
                            htmlFor={`exercise-${exercise.id}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 break-words"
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
                  <div className="space-y-2">
                    <Label className="break-words">Asignar a Pacientes</Label>
                    <div className="border rounded-md p-4 max-h-[200px] overflow-y-auto">
                      {loadingPatients ? (
                        <p className="text-sm text-gray-500">Cargando pacientes...</p>
                      ) : patients.length === 0 ? (
                        <p className="text-sm text-gray-500">No hay pacientes disponibles.</p>
                      ) : (
                        <div className="space-y-2">
                          {patients.map((patient) => (
                            <div key={patient.id} className="flex items-center space-x-2">
                              <Checkbox 
                                id={`module-patient-${patient.id}`}
                                checked={selectedPatients.includes(patient.id)}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    setSelectedPatients([...selectedPatients, patient.id]);
                                  } else {
                                    setSelectedPatients(selectedPatients.filter(id => id !== patient.id));
                                  }
                                }}
                              />
                              <label
                                htmlFor={`module-patient-${patient.id}`}
                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 break-words"
                              >
                                {patient.nombre} {patient.apellido}
                                {patient.edad && (
                                  <span className="ml-2 text-xs text-gray-500">
                                    ({patient.edad} años)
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
                setIsAddModuleOpen(false);
                setSelectedExercises([]);
                setSelectedPatients([]);
              }} className="flex-shrink-0">
                    Cancelar
                  </Button>
              <Button type="submit" className="flex-shrink-0">Guardar</Button>
                </DialogFooter>
              </form>
        </DialogContent>
      </Dialog>

      {/* Edit Module Dialog */}
      <Dialog open={isEditModuleOpen} onOpenChange={setIsEditModuleOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[600px] max-h-[80vh] overflow-y-auto mx-auto">
          <DialogHeader>
            <DialogTitle className="break-words">Editar Módulo</DialogTitle>
            <DialogDescription className="break-words">
              Modifica la información del módulo y gestiona sus ejercicios y pacientes asignados.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleEditModule(); }}>
            <div className="space-y-4 py-4 overflow-hidden">
              <div className="space-y-2">
                <Label htmlFor="edit-modulo-titulo" className="break-words">Título *</Label>
                <Input
                  id="edit-modulo-titulo"
                  value={newModule.titulo}
                  onChange={(e) => setNewModule({ ...newModule, titulo: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-modulo-descripcion" className="break-words">Descripción</Label>
                <Textarea
                  id="edit-modulo-descripcion"
                  value={newModule.descripcion}
                  onChange={(e) => setNewModule({ ...newModule, descripcion: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label className="break-words">Ejercicios del módulo</Label>
                <div className="border rounded-md p-4 max-h-[200px] overflow-y-auto">
                  {exercises.length === 0 ? (
                    <p className="text-sm text-gray-500">No hay ejercicios disponibles.</p>
                  ) : (
                    <div className="space-y-2">
                      {exercises.map((exercise) => (
                        <div key={exercise.id} className="flex items-center space-x-2">
                          <Checkbox 
                            id={`edit-exercise-${exercise.id}`}
                            checked={selectedExercises.includes(exercise.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedExercises([...selectedExercises, exercise.id]);
                              } else {
                                setSelectedExercises(selectedExercises.filter(id => id !== exercise.id));
                              }
                            }}
                          />
                          <label
                            htmlFor={`edit-exercise-${exercise.id}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 break-words"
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
              <div className="space-y-2">
                <Label className="break-words">Pacientes Asignados</Label>
                <div className="border rounded-md p-4 max-h-[200px] overflow-y-auto">
                  {loadingPatients ? (
                    <p className="text-sm text-gray-500">Cargando pacientes...</p>
                  ) : patients.length === 0 ? (
                    <p className="text-sm text-gray-500">No hay pacientes disponibles.</p>
                  ) : (
                    <div className="space-y-2">
                      {patients.map((patient) => (
                        <div key={patient.id} className="flex items-center space-x-2">
                          <Checkbox 
                            id={`edit-module-patient-${patient.id}`}
                            checked={selectedPatients.includes(patient.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedPatients([...selectedPatients, patient.id]);
                              } else {
                                setSelectedPatients(selectedPatients.filter(id => id !== patient.id));
                              }
                            }}
                          />
                          <label
                            htmlFor={`edit-module-patient-${patient.id}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 break-words"
                          >
                            {patient.nombre} {patient.apellido}
                            {patient.edad && (
                              <span className="ml-2 text-xs text-gray-500">
                                ({patient.edad} años)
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
                setSelectedPatients([]);
                setSelectedExercises([]);
                setSelectedModule(null);
              }} className="flex-shrink-0">
                Cancelar
              </Button>
              <Button type="submit" className="flex-shrink-0">Guardar cambios</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Module Dialog */}
      <Dialog open={isDeleteModuleDialogOpen} onOpenChange={setIsDeleteModuleDialogOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[500px] mx-auto">
          <DialogHeader>
            <DialogTitle className="break-words">Confirmar eliminación</DialogTitle>
            <DialogDescription className="break-words">
              ¿Estás seguro de que deseas eliminar este módulo? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteModuleDialogOpen(false)} className="flex-shrink-0">
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeleteModule} className="flex-shrink-0">
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BancoEjercicios;
