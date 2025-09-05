import { useState, useEffect } from "react";
import { 
  UserPlus, 
  Search, 
  MoreVertical, 
  Calendar, 
  FileText, 
  Trash2,
  Brain,
  Leaf,
  Eye,
  Copy,
  CheckCircle,
  Mail
} from "lucide-react";
import { apiGet, apiPost, apiDelete } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Patient, PatientFrontend, UnifiedPatient, CreateUnifiedPatientRequest, PatientCreationResponse } from '@/types/patient';
import InvitePatientModal from "@/components/InvitePatientModal";
import { COUNTRY_CODES } from "@/constants/countryCodes";

const MisPacientes = () => {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();
  
      // Component render/re-render

  const [patients, setPatients] = useState<UnifiedPatient[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [patientToDelete, setPatientToDelete] = useState<string | null>(null);
  const [isCredentialsDialogOpen, setIsCredentialsDialogOpen] = useState(false);
  const [patientCredentials, setPatientCredentials] = useState<{
    email: string;
    password: string;
    patientName: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [newPatient, setNewPatient] = useState<{
    email: string;
    nombre: string;
    apellido: string;
    edad: number | null;
    estado_civil: string | null;
    profesion_ocupacion: string | null;
    nivel_escolaridad: string | null;
    propuesta_terapia: string | null;
    ha_hecho_terapia: boolean | null;
    ha_hecho_psicodelicos: boolean | null;
    ha_hecho_constelaciones: boolean | null;
    telefono: string;
    fecha_nacimiento: string;
    whatsapp_mensajeria_consentimiento: boolean;
  }>({
    email: '',
    nombre: '',
    apellido: '',
    edad: null,
    estado_civil: null,
    profesion_ocupacion: null,
    nivel_escolaridad: null,
    propuesta_terapia: null,
    ha_hecho_terapia: null,
    ha_hecho_psicodelicos: null,
    ha_hecho_constelaciones: null,
    telefono: '',
    fecha_nacimiento: '',
    whatsapp_mensajeria_consentimiento: false,
  });
  const [loading, setLoading] = useState(true);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isCreatingPatient, setIsCreatingPatient] = useState(false);
  const [countryCode, setCountryCode] = useState('+57'); // Default to Colombia
  const [phoneNumber, setPhoneNumber] = useState('');
  // Removed WhatsApp test dialog state

  useEffect(() => {
    const fetchPatients = async () => {
      if (!user || !user.id) {
        // Auth user or user.id not available, aborting fetch
        setLoading(false);
        setPatients([]);
        return;
      }      
      
      // Attempting to fetch unified patients for therapist
      setLoading(true);
      try {
        const data = await apiGet<UnifiedPatient[]>('/pacientes/');
        
        // Response data received
        
        if (Array.isArray(data)) {
          // Unified patients data processed
          setPatients(data);
          
          // Fetch session counts for all patients
          await fetchSessionCounts(data);
        } else {
          console.warn('[MisPacientes] fetchPatients: Response data is not an array:', data);
          setPatients([]);
        }
      } catch (error) {
        console.error('[MisPacientes] Error fetching patients:', error);
        
        if (error instanceof Error && error.message.includes('Token expired')) {
          // Token expired error, not showing error toast
          setPatients([]);
          setLoading(false);
          return;
        }
        
        toast.error("Error al cargar pacientes", {
          description: error instanceof Error ? error.message : "No se pudieron cargar los pacientes. Por favor, intenta de nuevo.",
        });
        setPatients([]);
      } finally {
        setLoading(false);
      }
    };

    // useEffect for fetching patients
    
    if (!isAuthLoading && isAuthenticated && user && localStorage.getItem('access_token')) {
              // Auth loaded and user is authenticated, calling fetchPatients
      fetchPatients();
    } else if (!isAuthLoading && !isAuthenticated) {
              // Auth loaded but user is NOT authenticated, clearing patients
      setPatients([]);
      setLoading(false);
    } else {
              // Auth is still loading or no token available, waiting
      setLoading(false);
    }
  }, [user, isAuthenticated, isAuthLoading]);

  useEffect(() => {
    // Current patients state
  }, [patients]);

  const filteredPatients = patients.filter(patient =>
    patient.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
    patient.apellido.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Helper function to allow only letters, spaces, and accented characters
  const handleLettersOnlyChange = (value: string, fieldName: string) => {
    // Regex to allow only letters (including accented characters), spaces, apostrophes, and hyphens
    const lettersOnlyRegex = /^[a-zA-ZÀ-ÿ\u00f1\u00d1\s''-]*$/;
    
    if (lettersOnlyRegex.test(value)) {
      setNewPatient({ ...newPatient, [fieldName]: value || null });
    }
  };

  const handleAddPatient = async () => {
    // Validation for required fields only
    if (!newPatient.nombre?.trim() || !newPatient.apellido?.trim() || !newPatient.email?.trim() || !phoneNumber?.trim()) {
      toast.error("Error de validación", {
        description: "Por favor, rellena todos los campos obligatorios (nombre, apellido, email y teléfono).",
      });
      return;
    }

    // Email format validation (comprehensive)
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const cleanEmail = newPatient.email.trim().toLowerCase();
    
    if (!emailRegex.test(cleanEmail)) {
      toast.error("Error de validación", {
        description: "Por favor, ingresa un email válido. Ejemplo: usuario@dominio.com",
      });
      return;
    }
    
    // Check for common email issues
    if (cleanEmail.length < 5) {
      toast.error("Error de validación", {
        description: "El email es demasiado corto.",
      });
      return;
    }
    
    if (cleanEmail.length > 254) {
      toast.error("Error de validación", {
        description: "El email es demasiado largo.",
      });
      return;
    }
    
    // Check for valid domain structure
    const parts = cleanEmail.split('@');
    if (parts.length !== 2) {
      toast.error("Error de validación", {
        description: "El email debe contener exactamente un símbolo @.",
      });
      return;
    }
    
    const [localPart, domain] = parts;
    
    if (localPart.length === 0 || localPart.length > 64) {
      toast.error("Error de validación", {
        description: "La parte local del email (antes del @) no es válida.",
      });
      return;
    }
    
    if (domain.length === 0 || domain.length > 253) {
      toast.error("Error de validación", {
        description: "El dominio del email no es válido.",
      });
      return;
    }
    
    // Check for valid domain format
    const domainRegex = /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!domainRegex.test(domain)) {
      toast.error("Error de validación", {
        description: "El dominio del email no tiene un formato válido.",
      });
      return;
    }

    // Age validation
    if (newPatient.edad !== null && newPatient.edad < 0) {
      toast.error("Error de validación", {
        description: "La edad no puede ser negativa.",
      });
      return;
    }
    
    if (newPatient.edad !== null && newPatient.edad > 150) {
      toast.error("Error de validación", {
        description: "La edad no puede ser mayor a 150 años.",
      });
      return;
    }

    // Phone format validation (comprehensive)
    const fullPhoneNumber = countryCode + phoneNumber;
    const cleanPhone = phoneNumber.replace(/[\s\-\(\)]/g, '');
    
    // Check minimum length first (at least 7 digits for a valid phone number)
    if (cleanPhone.length < 7) {
      toast.error("Error de validación", {
        description: "El número de teléfono debe tener al menos 7 dígitos.",
      });
      return;
    }
    
    // Check maximum length (no more than 12 digits for the number part)
    if (cleanPhone.length > 12) {
      toast.error("Error de validación", {
        description: "El número de teléfono es demasiado largo.",
      });
      return;
    }
    
    // Validate phone format (only digits after country code)
    const phoneRegex = /^[1-9][\d]{6,11}$/;
    if (!phoneRegex.test(cleanPhone)) {
      toast.error("Error de validación", {
        description: "Por favor, ingresa un número de teléfono válido. Solo números, sin el código de país.",
      });
      return;
    }

    // Update newPatient with the complete phone number
    newPatient.telefono = fullPhoneNumber;

    if (!user || !user.id) {
      toast.error("Error de Autenticación", {
        description: "No se pudo obtener la ID del terapeuta. Por favor, asegúrate de haber iniciado sesión.",
      });
      return;
    }

    setIsCreatingPatient(true);
    try {
      // Clean up data - convert empty strings to null for optional fields
      const cleanPatientData = {
        ...newPatient,
        edad: newPatient.edad || null,
        estado_civil: newPatient.estado_civil?.trim() || null,
        profesion_ocupacion: newPatient.profesion_ocupacion?.trim() || null,
        nivel_escolaridad: newPatient.nivel_escolaridad?.trim() || null,
        propuesta_terapia: newPatient.propuesta_terapia?.trim() || null,
        ha_hecho_terapia: newPatient.ha_hecho_terapia,
        ha_hecho_psicodelicos: newPatient.ha_hecho_psicodelicos,
        ha_hecho_constelaciones: newPatient.ha_hecho_constelaciones,
        fecha_nacimiento: newPatient.fecha_nacimiento?.trim() || null,
        whatsapp_mensajeria_consentimiento: !!newPatient.whatsapp_mensajeria_consentimiento,
      };

      // Create unified patient data
      const unifiedPatientData: CreateUnifiedPatientRequest = {
        // Required fields
        email: cleanPatientData.email.toLowerCase(),
        telefono_paciente: cleanPatientData.telefono,
        
        // Patient personal information
        nombre: cleanPatientData.nombre,
        apellido: cleanPatientData.apellido,
        edad: cleanPatientData.edad,
        estado_civil: cleanPatientData.estado_civil,
        profesion_ocupacion: cleanPatientData.profesion_ocupacion,
        nivel_escolaridad: cleanPatientData.nivel_escolaridad,
        ha_hecho_terapia: cleanPatientData.ha_hecho_terapia,
        ha_hecho_psicodelicos: cleanPatientData.ha_hecho_psicodelicos,
        ha_hecho_constelaciones: cleanPatientData.ha_hecho_constelaciones,
        propuesta_terapia: cleanPatientData.propuesta_terapia,
        tipo_servicio: null, // Will be derived from sessions
        telefono: cleanPatientData.telefono,
        whatsapp_mensajeria_consentimiento: cleanPatientData.whatsapp_mensajeria_consentimiento,
        fecha_nacimiento: cleanPatientData.fecha_nacimiento,
        
        // Therapy-specific information (optional)
        fecha_ingreso: new Date().toISOString().split('T')[0], // Today's date
        estado_terapia: "activo",
        notas_terapeuticas: null,
        objetivos_terapia: null,
        plan_tratamiento: null
      };

              // Sending unified patient data to API
      
      const createdPatientResponse = await apiPost<PatientCreationResponse>('/pacientes/', unifiedPatientData);
              // API Response received
      
      // Check if the response has the expected structure
      if (!createdPatientResponse || !createdPatientResponse.patient_id) {
        console.error('[MisPacientes] Invalid response structure:', createdPatientResponse);
        toast.error("Error al crear paciente", {
          description: "La respuesta del servidor no tiene el formato esperado.",
        });
        return;
      }

      // Show success message
      toast.success("¡Paciente creado con éxito!", {
        description: `${newPatient.nombre} ${newPatient.apellido} ha sido creado correctamente.`,
        duration: 5000,
      });

      // Show credentials dialog
      setPatientCredentials({
        email: createdPatientResponse.email,
        password: createdPatientResponse.temporary_password,
        patientName: `${newPatient.nombre} ${newPatient.apellido}`
      });
      setIsCredentialsDialogOpen(true);

      // Close the add patient dialog
      setIsAddPatientOpen(false);
      
      // Reset the form
      setNewPatient({
        email: '',
        nombre: '',
        apellido: '',
        edad: null,
        estado_civil: null,
        profesion_ocupacion: null,
        nivel_escolaridad: null,
        propuesta_terapia: null,
        ha_hecho_terapia: null,
        ha_hecho_psicodelicos: null,
        ha_hecho_constelaciones: null,
        telefono: '',
        fecha_nacimiento: '',
        whatsapp_mensajeria_consentimiento: false,
      });
      setCountryCode('+57');
      setPhoneNumber('');

      // Note: Patient list will be refreshed when credentials dialog is closed
      
    } catch (error) {
      console.error('[MisPacientes] Error creating unified patient:', error);
      
      // Handle specific error cases
      if (error instanceof Error && error.message.includes('already exists')) {
        toast.error("Email ya existe", {
          description: "Ya existe un usuario con este email. Por favor, usa un email diferente.",
        });
      } else {
        toast.error("Error al crear paciente", {
          description: error instanceof Error ? error.message : "No se pudo crear el paciente. Por favor, intenta de nuevo.",
        });
      }
    } finally {
      setIsCreatingPatient(false);
    }
  };

  const handleDeletePatient = async () => {
    if (!patientToDelete) return;

    const patientName = patients.find(p => p.id === patientToDelete);
    const patientDisplayName = patientName ? `${patientName.nombre} ${patientName.apellido}` : 'el paciente';

    try {
      await apiDelete(`/pacientes/${patientToDelete}`);
      
      setPatients(prevPatients => prevPatients.filter(p => p.id !== patientToDelete));
      setIsDeleteDialogOpen(false);
      setPatientToDelete(null);
      
      toast.success(`${patientDisplayName} eliminado correctamente`, {
        description: "El paciente y todos sus datos asociados han sido eliminados permanentemente.",
      });
    } catch (error) {
      console.error('[MisPacientes] Error deleting patient:', error);
      
      // Parse specific error messages for better user feedback
      let errorMessage = "No se pudo eliminar el paciente. Por favor, intenta de nuevo.";
      
      if (error instanceof Error) {
        const errorStr = error.message.toLowerCase();
        
        if (errorStr.includes('foreign key') || errorStr.includes('constraint')) {
          errorMessage = "No se puede eliminar el paciente porque tiene datos asociados (sesiones, ejercicios, etc.). Los administradores del sistema han sido notificados.";
        } else if (errorStr.includes('permission') || errorStr.includes('forbidden')) {
          errorMessage = "No tienes permisos para eliminar este paciente.";
        } else if (errorStr.includes('not found')) {
          errorMessage = "El paciente ya no existe o ha sido eliminado.";
        } else if (errorStr.includes('network') || errorStr.includes('connection')) {
          errorMessage = "Error de conexión. Verifica tu conexión a internet e intenta de nuevo.";
        }
      }
      
      toast.error("Error al eliminar paciente", {
        description: errorMessage,
        duration: 8000, // Longer duration for error messages
      });
    }
  };

  const openDeleteDialog = (id: string) => {
    setPatientToDelete(id);
    setIsDeleteDialogOpen(true);
  };

  const [patientSessionCounts, setPatientSessionCounts] = useState<Record<string, number>>({});

  const getSessionMetricsBadges = (patient: UnifiedPatient) => {
    const sessionCount = patientSessionCounts[patient.id] || patient.total_sesiones || 0;
    const totalMinutes = patient.total_tiempo_minutos || 0;
    const totalHours = Math.floor(totalMinutes / 60);
    const remainingMinutes = totalMinutes % 60;
    
    const sessionBadge = sessionCount === 0 ? (
      <Badge variant="outline" className="text-gray-500">
        Sin sesiones
      </Badge>
    ) : (
      <Badge variant="default" className="bg-blue-500 text-white">
        {sessionCount} {sessionCount === 1 ? 'sesión' : 'sesiones'}
      </Badge>
    );

    const timeBadge = totalMinutes > 0 ? (
      <Badge variant="secondary" className="bg-green-100 text-green-800">
        {totalHours > 0 ? `${totalHours}h ${remainingMinutes}m` : `${totalMinutes}m`}
      </Badge>
    ) : null;

    return (
      <div className="flex space-x-1 mt-2">
        {sessionBadge}
        {timeBadge}
      </div>
    );
  };

  const fetchSessionCounts = async (patients: UnifiedPatient[]) => {
    const counts: Record<string, number> = {};
    
    // Fetch session counts for all patients in parallel
    await Promise.all(
      patients.map(async (patient) => {
        try {
          const sessions = await apiGet<any[]>(`/sesiones/paciente/${patient.id}`);
          counts[patient.id] = Array.isArray(sessions) ? sessions.length : 0;
        } catch (error) {
          // Could not fetch sessions for patient
          counts[patient.id] = 0;
        }
      })
    );
    
    setPatientSessionCounts(counts);
  };

  const handlePatientClick = (patientId: string) => {
    navigate(`/dashboard/terapeuta/pacientes/${patientId}`);
  };

  const copyToClipboard = async (text: string, fieldName: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      toast.success(`${fieldName} copiado al portapapeles`);
      
      // Reset the copied state after 2 seconds
      setTimeout(() => {
        setCopiedField(null);
      }, 2000);
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      toast.error('Error al copiar al portapapeles');
    }
  };

  const refreshPatientsList = async () => {
    if (!user || !user.id) {
      // User not available
      return;
    }      
    
          // Refreshing patients list
    setLoading(true);
    try {
      const data = await apiGet<UnifiedPatient[]>('/pacientes/');
      
      if (Array.isArray(data)) {
        // Updated patients data
        setPatients(data);
        
        // Fetch session counts for all patients
        await fetchSessionCounts(data);
      } else {
        console.warn('[refreshPatientsList] Response data is not an array:', data);
        setPatients([]);
      }
    } catch (error) {
      console.error('[refreshPatientsList] Error refreshing patients list:', error);
      // Don't show error toast here since it might be during a successful operation
    } finally {
      setLoading(false);
    }
  };

  const handleInvitationSent = () => {
    // Optionally refresh the patients list or show a success message
    refreshPatientsList();
  };

  const renderPatientCard = (patient: UnifiedPatient) => (
    <Card key={patient.id} className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
      <div onClick={() => handlePatientClick(patient.id)}>
        <CardHeader className="p-4 bg-therapy-light-cream/30">
          <div className="flex justify-between items-start">
            <div className="flex items-center space-x-4">
              <Avatar>
                <AvatarFallback>{patient.nombre?.[0]?.toUpperCase()}{patient.apellido?.[0]?.toUpperCase()}</AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-md">{patient.nombre} {patient.apellido}</CardTitle>
                <p className="text-sm text-gray-500">
                  {patient.edad ? `${patient.edad} años` : 'Edad no especificada'}
                </p>
                <p className="text-xs text-blue-600 mt-1">{patient.email}</p>
                {patient.telefono_paciente && <p className="text-xs text-gray-500">{patient.telefono_paciente}</p>}
                {patient.profesion_ocupacion && <p className="text-xs text-gray-500 mt-1">{patient.profesion_ocupacion}</p>}
                {getSessionMetricsBadges(patient)}
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-white">
                <DropdownMenuItem 
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePatientClick(patient.id);
                  }}
                  className="flex items-center cursor-pointer"
                >
                  <Eye className="mr-2 h-4 w-4" />
                  <span>Ver detalle</span>
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={(e) => {
                    e.stopPropagation();
                    openDeleteDialog(patient.id);
                  }} 
                  className="flex items-center cursor-pointer text-red-600"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  <span>Eliminar</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent className="p-4">
          <div className="space-y-2">
            <div>
              <h3 className="text-sm font-semibold">Fecha de registro</h3>
              <p className="text-sm">{patient.fecha_creacion ? new Date(patient.fecha_creacion).toLocaleDateString() : 'N/A'}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Historial Terapéutico</h3>
              <ul className="text-sm list-disc list-inside">
                  <li>Terapia previa: {patient.ha_hecho_terapia === null ? 'N/A' : patient.ha_hecho_terapia ? 'Sí' : 'No'}</li>
                  <li>Psicodélicos previos: {patient.ha_hecho_psicodelicos === null ? 'N/A' : patient.ha_hecho_psicodelicos ? 'Sí' : 'No'}</li>
                  <li>Constelaciones previas: {patient.ha_hecho_constelaciones === null ? 'N/A' : patient.ha_hecho_constelaciones ? 'Sí' : 'No'}</li>
              </ul>
            </div>
            {patient.propuesta_terapia && (
              <div className="mt-2">
                  <h3 className="text-sm font-semibold">Propuesta Terapia</h3>
                  <p className="text-sm text-gray-600">{patient.propuesta_terapia}</p>
              </div>
            )}
          </div>
        </CardContent>
      </div>
    </Card>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-lg font-semibold">Cargando pacientes...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <Button onClick={() => setIsAddPatientOpen(true)}>
          <UserPlus className="mr-2 h-4 w-4" />
          Nuevo Paciente
        </Button>
        <div className="flex items-center gap-2">
          <Button 
            onClick={() => setIsInviteModalOpen(true)}
            className="flex items-center gap-2"
          >
            <Mail className="h-4 w-4" />
            Invitar Paciente
          </Button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
        <Input
          placeholder="Buscar por nombre o apellido..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 pr-4 py-2"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredPatients.map(renderPatientCard)}
      </div>
      
      {!loading && filteredPatients.length === 0 && (
        <div className="text-center py-10 px-4">
          <p className="text-gray-500">
            {searchQuery ? 
              `No se encontraron pacientes que coincidan con "${searchQuery}".` :
              "No tienes pacientes registrados."}
          </p>
        </div>
      )}

      <Dialog open={isAddPatientOpen} onOpenChange={setIsAddPatientOpen}>
         <DialogContent className="w-[calc(100vw-2rem)] max-w-[600px] max-h-[90vh] overflow-y-auto mx-auto p-6">
           <DialogHeader>
             <DialogTitle className="break-words">Añadir nuevo paciente</DialogTitle>
             <DialogDescription className="break-words">
               Completa la información para registrar un nuevo paciente. Se creará una cuenta de usuario con las credenciales proporcionadas. Campos marcados con * son obligatorios.
             </DialogDescription>
           </DialogHeader>
                        <form onSubmit={(e) => { e.preventDefault(); handleAddPatient(); }}>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
               {/* Login Credentials Section */}
               <div className="space-y-1 md:col-span-2">
                 <Label className="text-sm font-semibold text-blue-600 break-words">Credenciales de Acceso</Label>
                 <p className="text-xs text-gray-500 break-words">Estos datos se usarán para que el paciente pueda iniciar sesión</p>
               </div>
               <div className="space-y-1">
                 <Label htmlFor="email" className="break-words">Email * (para login)</Label>
                 <Input
                   id="email"
                   type="email"
                   value={newPatient.email}
                   onChange={(e) => setNewPatient({ ...newPatient, email: e.target.value })}
                   placeholder="email@ejemplo.com"
                   required
                 />
                 <p className="text-xs text-gray-500 break-words">Este email será usado para el login del paciente</p>
               </div>
               <div className="space-y-1">
                 <Label htmlFor="telefono" className="break-words">Teléfono *</Label>
                 <div className="flex gap-2">
                   <Select value={countryCode} onValueChange={setCountryCode}>
                     <SelectTrigger className="w-32">
                       <SelectValue placeholder="País" />
                     </SelectTrigger>
                     <SelectContent className="max-h-[200px] overflow-y-auto">
                       {COUNTRY_CODES.map((country) => (
                         <SelectItem key={country.code} value={country.code}>
                           <span className="flex items-center gap-2">
                             <span>{country.flag}</span>
                             <span>{country.code}</span>
                           </span>
                         </SelectItem>
                       ))}
                     </SelectContent>
                   </Select>
                   <Input
                     id="telefono"
                     type="tel"
                     value={phoneNumber}
                     onChange={(e) => {
                       // Only allow digits
                       const value = e.target.value.replace(/\D/g, '');
                       setPhoneNumber(value);
                     }}
                     placeholder="1234567890"
                     className="flex-1"
                     required
                   />
                 </div>
                 <p className="text-xs text-gray-500">
                   Número completo: {countryCode}{phoneNumber}
                 </p>
               </div>
               
               {/* Personal Information Section */}
               <div className="space-y-1 md:col-span-2">
                 <Label className="text-sm font-semibold text-green-600 break-words">Información Personal</Label>
               </div>
               <div className="space-y-1"> 
                 <Label htmlFor="nombre" className="break-words">Nombre *</Label>
                 <Input
                   id="nombre"
                   value={newPatient.nombre}
                   onChange={(e) => handleLettersOnlyChange(e.target.value, 'nombre')}
                   placeholder="Nombre del paciente"
                   required 
                 />
               </div>
               <div className="space-y-1">
                 <Label htmlFor="apellido" className="break-words">Apellido *</Label>
                 <Input
                   id="apellido"
                   value={newPatient.apellido}
                   onChange={(e) => handleLettersOnlyChange(e.target.value, 'apellido')}
                   placeholder="Apellido del paciente"
                   required
                 />
               </div>
               <div className="space-y-1">
                 <Label htmlFor="edad" className="break-words">Edad</Label>
                 <Input
                   id="edad"
                   type="number"
                   value={newPatient.edad === null ? '' : newPatient.edad} 
                   onChange={(e) => {
                     const value = e.target.value;
                     if (value === '') {
                       setNewPatient({ ...newPatient, edad: null });
                     } else {
                       const numValue = parseInt(value, 10);
                       if (!isNaN(numValue) && numValue >= 0) {
                         setNewPatient({ ...newPatient, edad: numValue });
                       }
                     }
                   }}
                   onKeyDown={(e) => {
                     // Prevent minus sign, e, and other non-numeric characters
                     if (['-', 'e', 'E', '+'].includes(e.key)) {
                       e.preventDefault();
                     }
                   }}
                   placeholder="Edad (opcional)"
                   min="0"
                 />
               </div>
               <div className="space-y-1">
                 <Label htmlFor="fecha_nacimiento" className="break-words">Fecha de Nacimiento</Label>
                 <Input
                   id="fecha_nacimiento"
                   type="date"
                   value={newPatient.fecha_nacimiento}
                   onChange={(e) => setNewPatient({ ...newPatient, fecha_nacimiento: e.target.value })}
                   placeholder="Fecha de nacimiento"
                 />
               </div>
               <div className="space-y-1">
                 <Label htmlFor="estado_civil" className="break-words">Estado Civil</Label>
                 <Input
                   id="estado_civil"
                   value={newPatient.estado_civil || ''}
                   onChange={(e) => handleLettersOnlyChange(e.target.value, 'estado_civil')}
                   placeholder="Ej: Soltero/a, Casado/a"
                 />
               </div>
               <div className="space-y-1">
                 <Label htmlFor="profesion_ocupacion" className="break-words">Profesión/Ocupación</Label>
                 <Input
                   id="profesion_ocupacion"
                   value={newPatient.profesion_ocupacion || ''}
                   onChange={(e) => handleLettersOnlyChange(e.target.value, 'profesion_ocupacion')}
                   placeholder="Ej: Ingeniero, Estudiante"
                 />
               </div>
               <div className="space-y-1">
                 <Label htmlFor="nivel_escolaridad" className="break-words">Nivel Escolaridad</Label>
                 <Input
                   id="nivel_escolaridad"
                   value={newPatient.nivel_escolaridad || ''}
                   onChange={(e) => handleLettersOnlyChange(e.target.value, 'nivel_escolaridad')}
                   placeholder="Ej: Bachiller, Universitario"
                 />
               </div>
               <div className="space-y-1 md:col-span-2">
                 <Label htmlFor="propuesta_terapia" className="break-words">Propuesta Terapia</Label>
                 <Textarea
                   id="propuesta_terapia"
                   value={newPatient.propuesta_terapia || ''}
                   onChange={(e) => setNewPatient({ ...newPatient, propuesta_terapia: e.target.value || null })}
                   placeholder="Describe brevemente la propuesta inicial (opcional)"
                   rows={3}
                 />
               </div>
               <div className="space-y-2 md:col-span-2">
                 <Label className="break-words">Historial Previo (Opcional)</Label>
                 <div className="flex items-center space-x-2">
                   <Checkbox 
                     id="ha_hecho_terapia" 
                     checked={!!newPatient.ha_hecho_terapia} 
                     onCheckedChange={(checked) => setNewPatient({...newPatient, ha_hecho_terapia: checked === 'indeterminate' ? null : checked})} 
                   />
                   <Label htmlFor="ha_hecho_terapia" className="break-words">¿Ha hecho terapia antes?</Label>
                 </div>
                 <div className="flex items-center space-x-2">
                   <Checkbox 
                     id="ha_hecho_psicodelicos" 
                     checked={!!newPatient.ha_hecho_psicodelicos} 
                     onCheckedChange={(checked) => setNewPatient({...newPatient, ha_hecho_psicodelicos: checked === 'indeterminate' ? null : checked})} 
                   />
                   <Label htmlFor="ha_hecho_psicodelicos" className="break-words">¿Ha usado psicodélicos antes?</Label>
                 </div>
                 <div className="flex items-center space-x-2">
                   <Checkbox 
                     id="ha_hecho_constelaciones" 
                     checked={!!newPatient.ha_hecho_constelaciones} 
                     onCheckedChange={(checked) => setNewPatient({...newPatient, ha_hecho_constelaciones: checked === 'indeterminate' ? null : checked})} 
                   />
                   <Label htmlFor="ha_hecho_constelaciones" className="break-words">¿Ha hecho constelaciones antes?</Label>
                 </div>

               </div>
             </div>

             {/* WhatsApp Consent - Clearly visible at the end */}
             <div className="border-t pt-6 mt-6 mb-6">
               <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                 <div className="flex items-start space-x-3">
                   <Checkbox 
                     id="whatsapp_consent" 
                     checked={Boolean(newPatient.whatsapp_mensajeria_consentimiento)}
                     onCheckedChange={(checked) => setNewPatient({
                       ...newPatient, 
                       whatsapp_mensajeria_consentimiento: checked === 'indeterminate' ? false : Boolean(checked)
                     })}
                     className="mt-1"
                   />
                   <div className="flex-1">
                     <Label htmlFor="whatsapp_consent" className="text-sm font-medium text-blue-900">
                       Consentimiento de WhatsApp
                     </Label>
                     <p className="text-sm text-blue-700 mt-1">
                       Consiento recibir mensajes de WhatsApp al número indicado para temas relacionados con cobranza y comunicaciones del tratamiento.
                     </p>
                   </div>
                 </div>
               </div>
             </div>

             <DialogFooter>
               <Button type="button" variant="outline" onClick={() => setIsAddPatientOpen(false)} disabled={isCreatingPatient} className="flex-shrink-0">
                 Cancelar
               </Button>
               <Button type="submit" disabled={isCreatingPatient} className="flex-shrink-0">
                 {isCreatingPatient ? "Creando paciente..." : "Guardar paciente"}
               </Button>
             </DialogFooter>
           </form>
         </DialogContent>
       </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[500px] mx-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2 text-red-600">
              <Trash2 className="w-5 h-5" />
              <span>Confirmar eliminación de paciente</span>
            </DialogTitle>
            <DialogDescription className="space-y-3">
              <p>
                ¿Estás seguro de que deseas eliminar permanentemente a{' '}
                <strong>{patients.find(p => p.id === patientToDelete)?.nombre} {patients.find(p => p.id === patientToDelete)?.apellido}</strong>?
              </p>
              <div className="bg-red-50 p-3 rounded-lg border border-red-200">
                <p className="text-sm text-red-800 font-medium">⚠️ Esta acción eliminará permanentemente:</p>
                <ul className="text-sm text-red-700 mt-2 space-y-1">
                  <li>• Los datos personales del paciente</li>
                  <li>• Todas las sesiones registradas</li>
                  <li>• Ejercicios y módulos asignados</li>
                  <li>• Conversaciones con IA</li>
                  <li>• La cuenta de usuario del paciente</li>
                </ul>
              </div>
              <p className="text-sm font-medium text-gray-700">
                Esta acción no se puede deshacer. El paciente perderá acceso a su cuenta.
              </p>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="space-x-2">
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)} className="flex-shrink-0">
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeletePatient} className="bg-red-600 hover:bg-red-700 flex-shrink-0">
              Sí, eliminar permanentemente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Removed WhatsApp Test Dialog */}

      {/* Credentials Dialog */}
      <Dialog open={isCredentialsDialogOpen} onOpenChange={() => {
        // Prevent closing by clicking outside or pressing escape - user must click "Entendido"
      }}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[500px] mx-auto" onPointerDownOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <span>¡Paciente creado exitosamente!</span>
            </DialogTitle>
            <DialogDescription>
              Se han generado las credenciales de acceso para <strong>{patientCredentials?.patientName}</strong>. 
              Guarda estas credenciales de forma segura y compártelas con el paciente.
            </DialogDescription>
          </DialogHeader>
          
          {patientCredentials && (
            <div className="space-y-4 py-4">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <h4 className="font-semibold text-blue-900 mb-3">Credenciales de Acceso</h4>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-white rounded border">
                    <div>
                      <Label className="text-sm font-medium text-gray-600">Email</Label>
                      <p className="text-sm font-mono">{patientCredentials.email}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(patientCredentials.email, 'Email')}
                      className="ml-2"
                    >
                      {copiedField === 'Email' ? (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-white rounded border">
                    <div>
                      <Label className="text-sm font-medium text-gray-600">Contraseña Temporal</Label>
                      <p className="text-sm font-mono">{patientCredentials.password}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(patientCredentials.password, 'Contraseña')}
                      className="ml-2"
                    >
                      {copiedField === 'Contraseña' ? (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
              
              <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                <p className="text-sm text-amber-800">
                  <strong>Importante:</strong> El paciente deberá cambiar esta contraseña temporal en su primer inicio de sesión.
                  Asegúrate de proporcionar estas credenciales de forma segura.
                </p>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button 
              onClick={async () => {
                setIsCredentialsDialogOpen(false);
                setPatientCredentials(null);
                setCopiedField(null);
                
                // Refresh the patient list to show the newly created patient
                await refreshPatientsList();
              }}
              className="w-full flex-shrink-0"
            >
              Entendido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <InvitePatientModal
        open={isInviteModalOpen}
        onOpenChange={setIsInviteModalOpen}
        onInvitationSent={handleInvitationSent}
      />
    </div>
  );
};

export default MisPacientes;