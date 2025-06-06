import AIChat from "@/components/AIChat";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Calendar, BookOpen, Activity } from "lucide-react";
import { useEffect, useState } from "react";
import { apiGet } from "@/lib/api";

interface ContextSummary {
  user_type: string;
  statistics: {
    total_patients: number;
    total_sessions: number;
    exercises_created: number;
    modules_created: number;
  };
  data_summary: {
    sessions_count: number;
    exercises_count: number;
    modules_count: number;
    patients_count: number;
  };
}

const ConsultarIA = () => {
  const { user } = useAuth();
  const [contextSummary, setContextSummary] = useState<ContextSummary | null>(null);

  useEffect(() => {
    const fetchContextSummary = async () => {
      try {
        const summary = await apiGet<ContextSummary>("/ai-agent/context");
        setContextSummary(summary);
      } catch (error) {
        console.error("Error fetching context summary:", error);
      }
    };

    if (user?.id) {
      fetchContextSummary();
    }
  }, [user?.id]);

  return (
    <div className="flex flex-col space-y-6">
      <h1 className="text-2xl font-bold text-therapy-navy mb-2">Consultar IA</h1>
      
      {contextSummary && (
        <Card className="bg-therapy-light-blue/10 border-therapy-teal/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg text-therapy-navy flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Datos Disponibles para la IA
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-therapy-teal" />
                <span>{contextSummary.statistics.total_patients} Pacientes</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-therapy-deep-purple" />
                <span>{contextSummary.statistics.total_sessions} Sesiones</span>
              </div>
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-therapy-sage" />
                <span>{contextSummary.statistics.exercises_created} Ejercicios</span>
              </div>
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-therapy-navy" />
                <span>{contextSummary.statistics.modules_created} Módulos</span>
              </div>
            </div>
            <p className="text-xs text-gray-600 mt-3">
              La IA tiene acceso completo a tu información profesional: detalles de pacientes, historial de sesiones, 
              ejercicios asignados, progreso terapéutico y estadísticas de tu práctica.
            </p>
          </CardContent>
        </Card>
      )}
      
      <AIChat 
        title=""
        placeholder="Pregunta sobre tus pacientes, sesiones, técnicas terapéuticas o cualquier consulta profesional..."
        className="w-full"
        therapistId={user?.id}
        initialMessage="Hola, soy tu asistente de IA especializado. Tengo acceso a la información de todos tus pacientes, sesiones recientes y actividad terapéutica. ¿En qué puedo ayudarte hoy? Puedes preguntarme sobre patrones en tus pacientes, análisis de sesiones, recomendaciones terapéuticas o cualquier consulta profesional."
      />
    </div>
  );
};

export default ConsultarIA;
