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
  Eye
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
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Patient, PatientFrontend } from '@/types/patient';

const MisPacientes = () => {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();
  
  console.log('[MisPacientes] Component Render/Re-render. User:', user, 'isAuthenticated:', isAuthenticated, 'isAuthLoading:', isAuthLoading);

  const [patients, setPatients] = useState<PatientFrontend[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [patientToDelete, setPatientToDelete] = useState<string | null>(null);
  const [newPatient, setNewPatient] = useState<{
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
  }>({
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
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPatients = async () => {
      if (!user || !user.id) {
        console.log('[MisPacientes] fetchPatients: Auth user or user.id not available. Aborting fetch.');
        setLoading(false);
        setPatients([]);
        return;
      }      
      
      console.log('[MisPacientes] fetchPatients: Attempting to fetch patients for therapist:', user.id);
      setLoading(true);
      try {
        const data = await apiGet<Patient[]>('/pacientes/');
        
        console.log('[MisPacientes] fetchPatients: Response data:', data);
        
        if (Array.isArray(data)) {
          const mappedPatients = data.map(patient => ({
            id: patient.id.toString(),
            nombre: patient.nombre?.trim() || '',
            apellido: patient.apellido?.trim() || '',
            edad: patient.edad,
            estado_civil: patient.estado_civil,
            profesion_ocupacion: patient.profesion_ocupacion,
            nivel_escolaridad: patient.nivel_escolaridad,
            ha_hecho_terapia: patient.ha_hecho_terapia,
            ha_hecho_psicodelicos: patient.ha_hecho_psicodelicos,
            ha_hecho_constelaciones: patient.ha_hecho_constelaciones,
            propuesta_terapia: patient.propuesta_terapia,
            tipo_servicio: patient.tipo_servicio,
            fecha_creacion: patient.fecha_creacion,
            terapeuta_id: patient.terapeuta_id
          }));
          console.log('[MisPacientes] fetchPatients: Mapped patients:', mappedPatients);
          setPatients(mappedPatients);
          
          // Fetch session counts for all patients
          await fetchSessionCounts(mappedPatients);
        } else {
          console.warn('[MisPacientes] fetchPatients: Response data is not an array:', data);
          setPatients([]);
        }
      } catch (error) {
        console.error('[MisPacientes] Error fetching patients:', error);
        
        if (error instanceof Error && error.message.includes('Token expired')) {
          console.log('[MisPacientes] Token expired error, not showing error toast');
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

    console.log('[MisPacientes] useEffect for fetching patients. isAuthLoading:', isAuthLoading, 'isAuthenticated:', isAuthenticated);
    
    if (!isAuthLoading && isAuthenticated && user && localStorage.getItem('access_token')) {
      console.log('[MisPacientes] Auth loaded and user is authenticated. Calling fetchPatients.');
      fetchPatients();
    } else if (!isAuthLoading && !isAuthenticated) {
      console.log('[MisPacientes] Auth loaded but user is NOT authenticated. Clearing patients and stopping load indicator.');
      setPatients([]);
      setLoading(false);
    } else {
      console.log('[MisPacientes] Auth is still loading or no token available. Waiting...');
      setLoading(false);
    }
  }, [user, isAuthenticated, isAuthLoading]);

  useEffect(() => {
    console.log('Current patients state:', patients);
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
    console.log('[MisPacientes] handleAddPatient called. User:', user, 'isAuthenticated:', isAuthenticated, 'isAuthLoading:', isAuthLoading, 'newPatient:', newPatient);

    if (!newPatient.nombre || !newPatient.apellido) {
      console.log('[MisPacientes] Validation failed: nombre or apellido missing.');
      toast.error("Error de validación", {
        description: "Por favor, rellena los campos obligatorios (nombre y apellido).",
      });
      return;
    }

    if (!user || !user.id) {
      console.log('[MisPacientes] Auth check failed: user or user.id missing. User:', user);
      toast.error("Error de Autenticación", {
        description: "No se pudo obtener la ID del terapeuta. Por favor, asegúrate de haber iniciado sesión.",
      });
      return;
    }

    console.log('[MisPacientes] All checks passed. Proceeding to create patient.');

    try {
      // Backend expects non-null values for most fields, provide defaults
      const patientDataToSend = {
        nombre: newPatient.nombre,
        apellido: newPatient.apellido,
        edad: newPatient.edad || 0, // Backend expects int, not null
        estado_civil: newPatient.estado_civil || "", // Backend expects str, not null
        profesion_ocupacion: newPatient.profesion_ocupacion || "", // Backend expects str, not null
        nivel_escolaridad: newPatient.nivel_escolaridad || "", // Backend expects str, not null
        ha_hecho_terapia: newPatient.ha_hecho_terapia ?? false, // Backend expects bool, not null
        ha_hecho_psicodelicos: newPatient.ha_hecho_psicodelicos, // This can be null (Optional)
        ha_hecho_constelaciones: newPatient.ha_hecho_constelaciones, // This can be null (Optional)
        propuesta_terapia: newPatient.propuesta_terapia || "", // Backend expects str, not null
        // tipo_servicio removed - will be derived from sessions
        // Note: NO terapeuta_id here - backend handles this automatically
      };
        console.log('[MisPacientes] Sending patient data to API:', patientDataToSend);
      
      const createdPatientResponse = await apiPost<Patient>('/pacientes/', patientDataToSend);
      console.log('[MisPacientes] API Response:', createdPatientResponse);
      
      // Check if the response has the expected structure
      if (!createdPatientResponse || !createdPatientResponse.id) {
        console.error('[MisPacientes] Invalid response structure:', createdPatientResponse);
        toast.error("Error al crear paciente", {
          description: "La respuesta del servidor no tiene el formato esperado.",
        });
        return;
      }

      // Add the newly created patient to the state
      const newPatientFrontend: PatientFrontend = {
        id: createdPatientResponse.id.toString(),
        nombre: createdPatientResponse.nombre?.trim() || '',
        apellido: createdPatientResponse.apellido?.trim() || '',
        edad: createdPatientResponse.edad,
        estado_civil: createdPatientResponse.estado_civil,
        profesion_ocupacion: createdPatientResponse.profesion_ocupacion,
        nivel_escolaridad: createdPatientResponse.nivel_escolaridad,
        ha_hecho_terapia: createdPatientResponse.ha_hecho_terapia,
        ha_hecho_psicodelicos: createdPatientResponse.ha_hecho_psicodelicos,
        ha_hecho_constelaciones: createdPatientResponse.ha_hecho_constelaciones,
        propuesta_terapia: createdPatientResponse.propuesta_terapia,
        tipo_servicio: createdPatientResponse.tipo_servicio, // Now nullable - derived from sessions
        fecha_creacion: createdPatientResponse.fecha_creacion,
        terapeuta_id: createdPatientResponse.terapeuta_id
      };

      console.log('[MisPacientes] New patient frontend object:', newPatientFrontend);

      setPatients(prevPatients => [...prevPatients, newPatientFrontend]);
      setIsAddPatientOpen(false);
      
      // Reset the form
      setNewPatient({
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
      });
      
      toast.success("Paciente creado con éxito", {
        description: `${newPatientFrontend.nombre} ${newPatientFrontend.apellido} ha sido añadido a tu lista de pacientes.`,
      });
      
    } catch (error) {
      console.error('[MisPacientes] Error creating patient:', error);
      toast.error("Error al crear paciente", {
        description: error instanceof Error ? error.message : "No se pudo crear el paciente. Por favor, intenta de nuevo.",
      });
    }
  };

  const handleDeletePatient = async () => {
    if (!patientToDelete) return;

    try {
      await apiDelete(`/pacientes/${patientToDelete}`);
      
      setPatients(prevPatients => prevPatients.filter(p => p.id !== patientToDelete));
      setIsDeleteDialogOpen(false);
      setPatientToDelete(null);
      
      toast.success("Paciente eliminado", {
        description: "El paciente ha sido eliminado de tu lista correctamente.",
      });
    } catch (error) {
      console.error('[MisPacientes] Error deleting patient:', error);
      toast.error("Error al eliminar paciente", {
        description: error instanceof Error ? error.message : "No se pudo eliminar el paciente. Por favor, intenta de nuevo.",
      });
    }
  };

  const openDeleteDialog = (id: string) => {
    setPatientToDelete(id);
    setIsDeleteDialogOpen(true);
  };

  const [patientSessionCounts, setPatientSessionCounts] = useState<Record<string, number>>({});

  const getSessionCountBadge = (patientId: string) => {
    const sessionCount = patientSessionCounts[patientId] || 0;
    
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

  const fetchSessionCounts = async (patients: PatientFrontend[]) => {
    const counts: Record<string, number> = {};
    
    // Fetch session counts for all patients in parallel
    await Promise.all(
      patients.map(async (patient) => {
        try {
          const sessions = await apiGet<any[]>(`/sesiones/paciente/${patient.id}`);
          counts[patient.id] = Array.isArray(sessions) ? sessions.length : 0;
        } catch (error) {
          console.log(`Could not fetch sessions for patient ${patient.id}`);
          counts[patient.id] = 0;
        }
      })
    );
    
    setPatientSessionCounts(counts);
  };

  const handlePatientClick = (patientId: string) => {
    navigate(`/dashboard/terapeuta/pacientes/${patientId}`);
  };

  const renderPatientCard = (patient: PatientFrontend) => (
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
                {patient.profesion_ocupacion && <p className="text-xs text-gray-500 mt-1">{patient.profesion_ocupacion}</p>}
                <div className="flex space-x-1 mt-2">
                  {getSessionCountBadge(patient.id)}
                </div>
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
         <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
           <DialogHeader>
             <DialogTitle>Añadir nuevo paciente</DialogTitle>
             <DialogDescription>
               Completa la información para registrar un nuevo paciente. Campos marcados con * son obligatorios.
             </DialogDescription>
           </DialogHeader>
           <form onSubmit={(e) => { e.preventDefault(); handleAddPatient(); }}>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
               <div className="space-y-1"> 
                 <Label htmlFor="nombre">Nombre *</Label>
                 <Input
                   id="nombre"
                   value={newPatient.nombre}
                   onChange={(e) => handleLettersOnlyChange(e.target.value, 'nombre')}
                   placeholder="Nombre del paciente"
                   required 
                 />
               </div>
               <div className="space-y-1">
                 <Label htmlFor="apellido">Apellido *</Label>
                 <Input
                   id="apellido"
                   value={newPatient.apellido}
                   onChange={(e) => handleLettersOnlyChange(e.target.value, 'apellido')}
                   placeholder="Apellido del paciente"
                   required
                 />
               </div>
               <div className="space-y-1">
                 <Label htmlFor="edad">Edad</Label>
                 <Input
                   id="edad"
                   type="number"
                   value={newPatient.edad === null ? '' : newPatient.edad} 
                   onChange={(e) => setNewPatient({ ...newPatient, edad: e.target.value ? parseInt(e.target.value, 10) : null })}
                   placeholder="Edad (opcional)"
                   min="0" 
                 />
               </div>
               <div className="space-y-1">
                 <Label htmlFor="estado_civil">Estado Civil</Label>
                 <Input
                   id="estado_civil"
                   value={newPatient.estado_civil || ''}
                   onChange={(e) => handleLettersOnlyChange(e.target.value, 'estado_civil')}
                   placeholder="Ej: Soltero/a, Casado/a"
                 />
               </div>
               <div className="space-y-1">
                 <Label htmlFor="profesion_ocupacion">Profesión/Ocupación</Label>
                 <Input
                   id="profesion_ocupacion"
                   value={newPatient.profesion_ocupacion || ''}
                   onChange={(e) => handleLettersOnlyChange(e.target.value, 'profesion_ocupacion')}
                   placeholder="Ej: Ingeniero, Estudiante"
                 />
               </div>
               <div className="space-y-1">
                 <Label htmlFor="nivel_escolaridad">Nivel Escolaridad</Label>
                 <Input
                   id="nivel_escolaridad"
                   value={newPatient.nivel_escolaridad || ''}
                   onChange={(e) => handleLettersOnlyChange(e.target.value, 'nivel_escolaridad')}
                   placeholder="Ej: Bachiller, Universitario"
                 />
               </div>
               <div className="space-y-1 md:col-span-2">
                 <Label htmlFor="propuesta_terapia">Propuesta Terapia</Label>
                 <Textarea
                   id="propuesta_terapia"
                   value={newPatient.propuesta_terapia || ''}
                   onChange={(e) => setNewPatient({ ...newPatient, propuesta_terapia: e.target.value || null })}
                   placeholder="Describe brevemente la propuesta inicial (opcional)"
                   rows={3}
                 />
               </div>
               <div className="space-y-2 md:col-span-2">
                 <Label>Historial Previo (Opcional)</Label>
                 <div className="flex items-center space-x-2">
                   <Checkbox 
                     id="ha_hecho_terapia" 
                     checked={!!newPatient.ha_hecho_terapia} 
                     onCheckedChange={(checked) => setNewPatient({...newPatient, ha_hecho_terapia: checked === 'indeterminate' ? null : checked})} 
                   />
                   <Label htmlFor="ha_hecho_terapia">¿Ha hecho terapia antes?</Label>
                 </div>
                 <div className="flex items-center space-x-2">
                   <Checkbox 
                     id="ha_hecho_psicodelicos" 
                     checked={!!newPatient.ha_hecho_psicodelicos} 
                     onCheckedChange={(checked) => setNewPatient({...newPatient, ha_hecho_psicodelicos: checked === 'indeterminate' ? null : checked})} 
                   />
                   <Label htmlFor="ha_hecho_psicodelicos">¿Ha usado psicodélicos antes?</Label>
                 </div>
                 <div className="flex items-center space-x-2">
                   <Checkbox 
                     id="ha_hecho_constelaciones" 
                     checked={!!newPatient.ha_hecho_constelaciones} 
                     onCheckedChange={(checked) => setNewPatient({...newPatient, ha_hecho_constelaciones: checked === 'indeterminate' ? null : checked})} 
                   />
                   <Label htmlFor="ha_hecho_constelaciones">¿Ha hecho constelaciones antes?</Label>
                 </div>
               </div>
             </div>
             <DialogFooter>
               <Button type="button" variant="outline" onClick={() => setIsAddPatientOpen(false)}>
                 Cancelar
               </Button>
               <Button type="submit">
                 Guardar paciente
               </Button>
             </DialogFooter>
           </form>
         </DialogContent>
       </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Confirmar eliminación</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar a este paciente de tu lista? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeletePatient}>
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MisPacientes;