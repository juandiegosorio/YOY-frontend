import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar, Video, FileText, Clock, User, Loader2, Brain, Users, Settings } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { useEffect, useState } from "react"
import { apiGet } from "@/lib/api"
import { Alert, AlertDescription } from "@/components/ui/alert"
import FilePreview from "@/components/FilePreview"
import { toast } from "sonner"

interface Session {
  id: string;
  fecha: string;
  numero_sesion: number;
  video_url?: string;
  transcripcion?: string;
  analisis_ia?: string;
  analisis_ia_paciente?: string;
  duracion_minutos?: number;
  tipo_sesion_id: string;
  notas?: string;
  temas_importantes?: string;
  intencion?: string;
  observaciones?: string;
  campos_datos?: Record<string, any>;
  num_voces?: number;
  created_at?: string;
}

interface TipoSesion {
  id: string;
  nombre: string;
  descripcion?: string;
  campos: any[];
}

export default function SesionesAnteriores() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [loadingSession, setLoadingSession] = useState(false);
  const [sessionTypes, setSessionTypes] = useState<TipoSesion[]>([]);
  const [openDialog, setOpenDialog] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch sessions and session types in parallel
        const [sessionsData, sessionTypesData] = await Promise.all([
          apiGet<Session[]>('/sesiones/paciente/mis-sesiones'),
          apiGet<TipoSesion[]>('/tipos-sesion/').catch(() => []) // Graceful fallback
        ]);
        
        setSessions(sessionsData);
        setSessionTypes(sessionTypesData);
        setError(null);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Error al cargar las sesiones');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const fetchSessionDetail = async (sessionId: string) => {
    try {
      setLoadingSession(true);
      const sessionDetail = await apiGet<Session>(`/sesiones/paciente/sesion/${sessionId}`);
      setSelectedSession(sessionDetail);
    } catch (err) {
      console.error('Error fetching session detail:', err);
      setError('Error al cargar los detalles de la sesión');
    } finally {
      setLoadingSession(false);
    }
  };

  const handleSessionClick = (sessionId: string) => {
    setOpenDialog(sessionId);
    fetchSessionDetail(sessionId);
  };

  const getSessionTypeInfo = (session: Session) => {
    const sessionTypeData = sessionTypes.find(type => type.id === session.tipo_sesion_id);
    
    return {
      name: sessionTypeData?.nombre || 'Tipo desconocido',
      icon: ['psicoterapia'].includes(sessionTypeData?.nombre.toLowerCase() || '') ? 'brain' : 'leaf',
      isLegacy: ['psicoterapia', 'psicodelica'].includes(sessionTypeData?.nombre.toLowerCase() || '')
    };
  };

  const handleVideoDownload = async (sessionId: string) => {
    try {
      const response = await apiGet(`/sesiones/paciente/sesion/${sessionId}/download-video`) as {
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
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (dateString: string): string => {
    return new Date(dateString).toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDuration = (minutes?: number): string => {
    if (!minutes) return 'N/A';
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}min` : `${hours}h`;
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-10 w-64 mb-6" />
        <div className="grid gap-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-3/4" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">Sesiones Anteriores</h1>
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Sesiones Anteriores</h1>
        <p className="text-muted-foreground mt-2">
          Aquí puedes revisar todas tus sesiones de terapia anteriores
        </p>
      </div>

      {sessions.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">
              No tienes sesiones registradas aún
            </p>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="h-[calc(100vh-200px)]">
          <div className="grid gap-4">
            {sessions.map((session) => (
              <Dialog key={session.id} open={openDialog === session.id} onOpenChange={(open) => {
                if (!open) {
                  setOpenDialog(null);
                  setSelectedSession(null);
                }
              }}>
                <DialogTrigger asChild>
                  <Card 
                    className="cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => handleSessionClick(session.id)}
                  >
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Badge variant="outline">
                            Sesión #{session.numero_sesion}
                          </Badge>
                          <span className="text-lg">
                            {formatDate(session.fecha)}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            <span>{formatTime(session.fecha)}</span>
                          </div>
                          {session.duracion_minutos && (
                            <div className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              <span>{formatDuration(session.duracion_minutos)}</span>
                            </div>
                          )}
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">
                            {getSessionTypeInfo(session).name}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          {session.video_url && (
                            <Badge variant="secondary" className="flex items-center gap-1">
                              <Video className="h-3 w-3" />
                              Video
                            </Badge>
                          )}
                          {session.transcripcion && (
                            <Badge variant="secondary" className="flex items-center gap-1">
                              <FileText className="h-3 w-3" />
                              Transcripción
                            </Badge>
                          )}
                          {session.analisis_ia_paciente && (
                            <Badge variant="secondary" className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              Análisis IA
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-3">
                      <Badge variant="outline">
                        Sesión #{session.numero_sesion}
                      </Badge>
                      <span>{formatDate(session.fecha)} - {formatTime(session.fecha)}</span>
                      {session.duracion_minutos && (
                        <Badge variant="secondary">
                          {formatDuration(session.duracion_minutos)}
                        </Badge>
                      )}
                    </DialogTitle>
                  </DialogHeader>
                  
                  {loadingSession ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                      <span className="ml-2">Cargando detalles...</span>
                    </div>
                  ) : selectedSession ? (
                    <div className="space-y-6">
                      {/* Session Type and Basic Info */}
                      <div className="grid grid-cols-1 gap-4">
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

                      {/* Basic Session Information Fields */}
                      {(selectedSession.notas || selectedSession.temas_importantes || selectedSession.intencion || selectedSession.observaciones) && (
                        <div className="border-t pt-4">
                          <h4 className="font-semibold mb-4 flex items-center text-lg">
                            <FileText className="w-5 h-5 mr-2" />
                            Información de la Sesión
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
                            Campos Específicos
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

                      {/* Video Section */}
                      {selectedSession.video_url && (
                        <div className="border-t pt-4">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold flex items-center">
                              <Video className="w-4 h-4 mr-2" />
                              Video de la Sesión
                            </h4>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleVideoDownload(selectedSession.id)}
                              className="flex items-center gap-2"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                              Descargar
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
                        <div className="border-t pt-4">
                          <h4 className="font-semibold mb-2 flex items-center">
                            <FileText className="w-4 h-4 mr-2" />
                            Transcripción de la Sesión
                          </h4>
                          <div className="bg-gray-50 p-4 rounded-lg max-h-60 overflow-y-auto">
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">
                              {selectedSession.transcripcion}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Number of Speakers */}
                      {selectedSession.video_url && selectedSession.transcripcion && selectedSession.num_voces && (
                        <div className="border-t pt-4">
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
                      {selectedSession.analisis_ia_paciente && (
                        <div className="border-t pt-4">
                          <h4 className="font-semibold mb-2 flex items-center">
                            <Brain className="w-4 h-4 mr-2" />
                            Análisis de Inteligencia Artificial
                          </h4>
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

                      {/* Session Timestamps */}
                      <div className="pt-4 border-t">
                        <div className="text-xs text-gray-500 space-y-1">
                          <div>
                            <span className="font-medium">Fecha de sesión:</span> {new Date(selectedSession.fecha).toLocaleString()}
                          </div>
                          {selectedSession.created_at && (
                            <div>
                              <span className="font-medium">Registrada:</span> {new Date(selectedSession.created_at).toLocaleString()}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Empty State */}
                      {!selectedSession.video_url && !selectedSession.transcripcion && !selectedSession.analisis_ia_paciente && 
                       !selectedSession.notas && !selectedSession.temas_importantes && !selectedSession.intencion && 
                       !selectedSession.observaciones && (!selectedSession.campos_datos || Object.keys(selectedSession.campos_datos).length === 0) && (
                        <div className="text-center py-8 text-muted-foreground">
                          <p>No hay contenido adicional disponible para esta sesión.</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>Error al cargar los detalles de la sesión.</p>
                    </div>
                  )}
                </DialogContent>
              </Dialog>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  )
}
