import { useState, useEffect, useRef } from "react";
import { 
  Save,
  Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { 
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from "@/components/ui/tabs";
import { toast } from "sonner";
import { format } from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import VideoUpload, { VideoUploadRef } from "@/components/VideoUpload";
import { apiGet, apiPost, formatDateForAPI, ScriptSegment } from "@/lib/api";
import { Patient, PatientFrontend } from "@/types/patient";

// Add type for session type
type SessionType = "psicoterapia" | "psicodelica";

interface BaseSessionData {
  paciente_id: number;
  terapeuta_id: string;
  fecha: string; // ISO string format for backend
  numero_sesion: number;
  tipo_sesion: "psicoterapia" | "psicodelica";
  video_url?: string;
  transcripcion?: string;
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

const NuevaSesion = () => {
  // Ref for video upload component
  const videoUploadRef = useRef<VideoUploadRef>(null);
  
  // Common state
  const [selectedPatient, setSelectedPatient] = useState("");
  const [patients, setPatients] = useState<PatientFrontend[]>([]);
  const [loading, setLoading] = useState(false);
  const [sessionType, setSessionType] = useState<SessionType>("psicoterapia");
  const [fecha, setFecha] = useState(format(new Date(), "yyyy-MM-dd"));
  const [numeroSesion, setNumeroSesion] = useState<number>(1);

  // Auth context
  const { user } = useAuth();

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

  // Video upload handlers
  const handleVideoUploadStart = () => {
    setIsVideoUploading(true);
  };

  const handleVideoUploadComplete = async (uploadedVideoUrl: string, _fileKey: string, transcript?: string, scriptSegments?: ScriptSegment[], scriptText?: string) => {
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
      const sessions = await apiGet(`/sesiones/paciente/${patientId}`);
      
      if (Array.isArray(sessions) && sessions.length > 0) {
        // Sessions are ordered by date (desc), so the first one is the most recent
        // Find the highest session number
        const maxSessionNumber = Math.max(...sessions.map(session => session.numero_sesion || 0));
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
    setSelectedPatient("");
    setFecha(format(new Date(), "yyyy-MM-dd"));
    setNumeroSesion(1);
    setSessionType("psicoterapia");
    
    // Reset psicoterapia fields
    setNotasPsicoterapia("");
    setTemasImportantes("");
    
    // Reset psicodelica fields
    setIntencion("");
    setTipoMedicina("");
    setCantidad(null);
    setObservaciones("");
    
    // Reset video upload and transcription
    setVideoUrl("");
    setIsVideoUploading(false);
    setTranscriptPreview("");
    setIsTranscriptLoading(false);
    
    // Reset video upload component
    if (videoUploadRef.current) {
      videoUploadRef.current.resetUpload();
    }
  };

  // Load patients from database
  useEffect(() => {
    const fetchPatients = async () => {
      setLoading(true);
      try {
        const data = await apiGet<Patient[]>('/pacientes/');        if (Array.isArray(data)) {
          console.log("Patients data received:", data);
          const mappedPatients: PatientFrontend[] = data.map(patient => ({
            id: patient.id.toString(),
            nombre: patient.nombre,
            apellido: patient.apellido,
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
          setPatients(mappedPatients);
        } else {
          console.error("Received invalid data format:", data);
          setPatients([]);
        }
      } catch (error) {
        console.error("Error fetching patients:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPatients();
  }, []);

  // Auto-calculate session number when patient is selected
  useEffect(() => {
    if (selectedPatient) {
      fetchNextSessionNumber(selectedPatient);
    } else {
      // Reset to 1 when no patient is selected
      setNumeroSesion(1);
    }
  }, [selectedPatient]);

  const handleSaveSession = async () => {
    console.log("handleSaveSession called");
    console.log("Selected patient:", selectedPatient);
    console.log("Session type:", sessionType);
    console.log("User:", user);
    
    if (!selectedPatient) {
      toast.error("Por favor, selecciona un paciente");
      return;
    }

    // Validate required fields based on session type
    if (sessionType === "psicoterapia") {
      console.log("Validating psicoterapia fields:", { notasPsicoterapia });
      if (!notasPsicoterapia.trim()) {
        toast.error("Las notas son requeridas para sesiones de psicoterapia");
        return;
      }
    } else if (sessionType === "psicodelica") {
      console.log("Validating psicodelica fields:", { intencion, tipoMedicina });
      if (!intencion.trim() || !tipoMedicina.trim()) {
        toast.error("La intención y tipo de medicina son requeridos para sesiones psicodélicas");
        return;
      }
    }

    try {
      console.log("Starting session save process...");
      setLoading(true);
      
      // Validate terapeuta_id
      if (!user?.id) {
        console.log("User ID validation failed:", user);
        toast.error("No se pudo obtener la información del terapeuta. Por favor, vuelve a iniciar sesión.");
        return;
      }
      
      console.log("Creating session with user ID:", user.id);
      
      const sessionData: SessionData = {
        paciente_id: parseInt(selectedPatient),
        terapeuta_id: user?.id || "",
        fecha: formatDateForAPI(fecha), // Convert date to full datetime format
        numero_sesion: numeroSesion,
        tipo_sesion: sessionType,
        video_url: videoUrl || undefined,
        transcripcion: transcriptPreview || undefined, // Include the transcript preview
        ...(sessionType === "psicoterapia" ? {
          notas: notasPsicoterapia,
          temas_importantes: temasImportantes
        } : {
          intencion,
          tipo_medicina: tipoMedicina,
          cantidad: cantidad || 0,
          observaciones
        })
      };

      console.log("Session data to send:", sessionData);

      const response = await apiPost('/sesiones/', sessionData);

      console.log("✅ Session saved successfully! About to show toast...");
      
      // Show success notification with more details
      const patientName = patients.find(p => p.id === selectedPatient)?.nombre || 'el paciente';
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
      
      console.log("✅ Fields reset complete");
      
    } catch (error) {
      console.error('Error saving session:', error);
      let errorMessage = "No se pudo guardar la sesión";
      
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage);
    } finally {
      setLoading(false);
      setIsTranscribing(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Nueva Sesión</h1>
      
      <div className="grid grid-cols-1 gap-8">
        {/* Session Details */}
        <div className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="patient">Paciente</Label>
                  <Select
                    value={selectedPatient}
                    onValueChange={setSelectedPatient}
                    disabled={loading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un paciente" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients.map((patient) => (
                        <SelectItem key={patient.id} value={patient.id}>
                          {patient.nombre} {patient.apellido}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="date">Fecha</Label>
                  <Input
                    type="date"
                    id="date"
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    disabled={loading}
                  />
                </div>

                <div>
                  <Label htmlFor="sessionNumber">Número de Sesión</Label>
                  <Input
                    type="number"
                    id="sessionNumber"
                    value={numeroSesion}
                    readOnly
                    disabled={loading}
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
                    disabled={loading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona el tipo de sesión" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="psicoterapia">Psicoterapia</SelectItem>
                      <SelectItem value="psicodelica">Psicodélica</SelectItem>
                    </SelectContent>
                  </Select>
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
                      disabled={loading}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="temas">Temas Importantes</Label>
                    <Textarea
                      id="temas"
                      value={temasImportantes}
                      onChange={(e) => setTemasImportantes(e.target.value)}
                      placeholder="Escribe los temas importantes tratados..."
                      disabled={loading}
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
                      disabled={loading}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="tipoMedicina">Tipo de Medicina</Label>
                    <Input
                      id="tipoMedicina"
                      value={tipoMedicina}
                      onChange={(e) => setTipoMedicina(e.target.value)}
                      placeholder="Escribe el tipo de medicina..."
                      disabled={loading}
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
                      disabled={loading}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="observaciones">Observaciones</Label>
                    <Textarea
                      id="observaciones"
                      value={observaciones}
                      onChange={(e) => setObservaciones(e.target.value)}
                      placeholder="Escribe las observaciones..."
                      disabled={loading}
                    />
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Video Upload Section */}
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <Label>Video de la Sesión (Opcional)</Label>
                {selectedPatient ? (
                  <VideoUpload
                    ref={videoUploadRef}
                    patientName={patients.find(p => p.id === selectedPatient)?.nombre || ""}
                    sessionDate={fecha}
                    sessionNumber={numeroSesion}
                    sessionType={sessionType}
                    onUploadStart={handleVideoUploadStart}
                    onUploadComplete={handleVideoUploadComplete}
                    onUploadError={handleVideoUploadError}
                    disabled={loading}
                    therapistId={user?.id}
                    patientId={selectedPatient}
                  />
                ) : (
                  <div className="text-sm text-muted-foreground p-4 border border-dashed rounded-lg text-center">
                    Selecciona un paciente para poder subir un video
                  </div>
                )}
                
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
                      disabled={loading}
                    />
                    <div className="text-xs text-gray-600">
                      Esta transcripción se guardará automáticamente con la sesión.
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Button
            className="w-full"
            onClick={() => {
              console.log("Button clicked!");
              console.log("Button disabled state:", loading || !selectedPatient || isVideoUploading || isTranscriptLoading);
              console.log("Loading:", loading);
              console.log("Selected patient:", selectedPatient);
              console.log("Video uploading:", isVideoUploading);
              console.log("Transcript loading:", isTranscriptLoading);
              handleSaveSession();
            }}
            disabled={loading || !selectedPatient || isVideoUploading || isTranscriptLoading}
          >
            {loading ? (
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
      </div>
    </div>
  );
};

export default NuevaSesion;
