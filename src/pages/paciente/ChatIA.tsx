import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Bot, AlertCircle, Loader2, Activity, Calendar } from "lucide-react"
import { useAuth } from "@/hooks/useAuth"
import { apiGet } from "@/lib/api"
import AIChat from "@/components/AIChat"

interface PatientSession {
  id: string;
  fecha: string;
  numero_sesion: number;
  transcripcion?: string;
  analisis_ia?: string;
}

interface PatientContextSummary {
  total_sessions: number;
  sessions_with_transcripts: number;
  sessions_with_analysis: number;
}

export default function ChatIA() {
  const { user } = useAuth();
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [sessions, setSessions] = useState<PatientSession[]>([]);
  const [contextSummary, setContextSummary] = useState<PatientContextSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Load patient sessions for AI context
  useEffect(() => {
    const loadPatientSessions = async () => {
      try {
        setIsLoadingSessions(true);
        const sessionsData = await apiGet<PatientSession[]>('/sesiones/paciente/mis-sesiones');
        setSessions(sessionsData);
        
        // Create context summary
        const summary: PatientContextSummary = {
          total_sessions: sessionsData.length,
          sessions_with_transcripts: sessionsData.filter(s => s.transcripcion).length,
          sessions_with_analysis: sessionsData.filter(s => s.analisis_ia).length
        };
        setContextSummary(summary);
        setError(null);
      } catch (err) {
        console.error('Error loading sessions:', err);
        setError('No pude cargar tus sesiones. Aún puedo ayudarte con preguntas generales.');
      } finally {
        setIsLoadingSessions(false);
      }
    };

    if (user?.role === 'paciente') {
      loadPatientSessions();
    }
  }, [user]);

  if (isLoadingSessions) {
    return (
      <div className="flex flex-col space-y-6">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin mr-3" />
          <span>Preparando tu asistente terapéutico...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-6">
      <h1 className="text-2xl font-bold text-therapy-navy mb-2">Chat con Asistente IA</h1>
      
      {contextSummary && (
        <Card className="bg-therapy-light-blue/10 border-therapy-teal/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 mb-4">
              <Bot className="h-5 w-5 text-therapy-teal" />
              <span className="font-medium text-therapy-navy">Datos Disponibles para tu Asistente</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-therapy-deep-purple" />
                <span>{contextSummary.total_sessions} Sesiones</span>
              </div>
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-therapy-sage" />
                <span>{contextSummary.sessions_with_transcripts} con Transcripción</span>
              </div>
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-therapy-navy" />
                <span>{contextSummary.sessions_with_analysis} con Análisis IA</span>
              </div>
            </div>
            <p className="text-xs text-gray-600 mt-3">
              Tu asistente tiene acceso completo a las transcripciones y análisis de IA de tus sesiones para brindarte apoyo personalizado y específico.
            </p>
          </CardContent>
        </Card>
      )}

      {error && (
        <Alert className="border-amber-200 bg-amber-50">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-800">{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex items-center gap-2 mb-4">
        <Badge variant="secondary" className="bg-green-100 text-green-800">
          <Bot className="h-3 w-3 mr-1" />
          Asistente Activo
        </Badge>
        <Badge variant="outline">
          Solo tu información personal
        </Badge>
      </div>
      
      <AIChat 
        title=""
        placeholder="Pregúntame sobre insights específicos de tus sesiones, patrones en tu progreso, o cualquier aspecto de tu journey terapéutico..."
        className="w-full"
        initialMessage={`¡Hola ${user?.name || 'Paciente'}! Soy tu asistente terapéutico virtual personal. Tengo acceso completo a tus ${sessions.length} sesiones de terapia, incluyendo transcripciones y análisis de IA, para poder ayudarte de manera personalizada.

Puedo ayudarte con:
• **Analizar el progreso de tus sesiones** - Con acceso a transcripciones y análisis
• **Recordar insights específicos** de tus conversaciones terapéuticas
• **Identificar patrones y crecimiento** a través de tus sesiones
• **Brindar apoyo personalizado** basado en tu journey específico
• **Responder preguntas detalladas** sobre tu proceso terapéutico
• **Conectar aprendizajes** entre diferentes sesiones

**Mis capacidades mejoradas:**
✓ Acceso a transcripciones completas de tus sesiones
✓ Análisis de IA de cada sesión para mejor contexto
✓ Capacidad de referenciar momentos específicos de tu terapia
✓ Seguimiento personalizado de tu progreso emocional

**Privacidad garantizada:** Solo tengo acceso a tu información personal. No tengo acceso a las notas privadas del terapeuta ni información de otros usuarios.

¿En qué aspecto de tu journey terapéutico te gustaría profundizar hoy?`}
      />

      {/* Privacy Notice */}
      <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="font-medium text-blue-900 mb-2">
          🔒 Privacidad y Confidencialidad
        </h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Tu conversación es completamente privada y confidencial</li>
          <li>• Solo tengo acceso a tus propias sesiones (sin notas del terapeuta)</li>
          <li>• No comparto información con otros usuarios o terapeutas</li>
          <li>• Mi objetivo es apoyar tu bienestar emocional de manera segura</li>
        </ul>
      </div>
    </div>
  )
}
