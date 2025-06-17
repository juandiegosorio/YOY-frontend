import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar, Video, FileText, Clock, User, Loader2, ExternalLink } from "lucide-react"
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

interface Session {
  id: string;
  fecha: string;
  numero_sesion: number;
  video_url?: string;
  transcripcion?: string;
  analisis_ia?: string;
  duracion_minutos?: number;
  tipo_sesion_id: string;
}

export default function SesionesAnteriores() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [loadingSession, setLoadingSession] = useState(false);

  useEffect(() => {
    const fetchSessions = async () => {
      try {
        setLoading(true);
        const sessionsData = await apiGet<Session[]>('/sesiones/paciente/mis-sesiones');
        setSessions(sessionsData);
        setError(null);
      } catch (err) {
        console.error('Error fetching sessions:', err);
        setError('Error al cargar las sesiones');
      } finally {
        setLoading(false);
      }
    };

    fetchSessions();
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
              <Dialog key={session.id}>
                <DialogTrigger asChild>
                  <Card className="cursor-pointer hover:bg-gray-50 transition-colors">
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
                            Sesión de terapia completada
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
                          {session.analisis_ia && (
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
                  ) : (
                    <div className="grid gap-4" onClick={() => fetchSessionDetail(session.id)}>
                      {/* Video Section */}
                      {session.video_url && (
                        <div className="rounded-lg border p-4">
                          <h3 className="flex items-center gap-2 font-semibold mb-3">
                            <Video className="h-5 w-5" />
                            Grabación de la Sesión
                          </h3>
                          <div className="bg-gray-50 rounded-lg p-6 text-center">
                            <div className="mb-4">
                              <Video className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                              <p className="text-sm text-gray-600 mb-4">
                                El video de esta sesión está disponible en Google Drive
                              </p>
                            </div>
                            <Button
                              onClick={() => window.open(session.video_url, '_blank')}
                              className="bg-blue-600 hover:bg-blue-700 text-white"
                            >
                              <ExternalLink className="h-4 w-4 mr-2" />
                              Ver Video en Google Drive
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Transcription Section */}
                      {session.transcripcion && (
                        <div className="rounded-lg border p-4">
                          <h3 className="flex items-center gap-2 font-semibold mb-3">
                            <FileText className="h-5 w-5" />
                            Transcripción de la Sesión
                          </h3>
                          <ScrollArea className="h-64">
                            <div className="whitespace-pre-wrap text-sm text-gray-700 leading-relaxed">
                              {session.transcripcion}
                            </div>
                          </ScrollArea>
                        </div>
                      )}

                      {/* AI Analysis Section */}
                      {session.analisis_ia && (
                        <div className="rounded-lg border p-4">
                          <h3 className="flex items-center gap-2 font-semibold mb-3">
                            <User className="h-5 w-5" />
                            Análisis de Inteligencia Artificial
                          </h3>
                          <ScrollArea className="h-64">
                            <div className="whitespace-pre-wrap text-sm text-gray-700 leading-relaxed">
                              {session.analisis_ia}
                            </div>
                          </ScrollArea>
                        </div>
                      )}

                      {/* Empty State */}
                      {!session.video_url && !session.transcripcion && !session.analisis_ia && (
                        <div className="text-center py-8 text-muted-foreground">
                          <p>No hay contenido adicional disponible para esta sesión.</p>
                        </div>
                      )}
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
