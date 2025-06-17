import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { apiGet } from '@/lib/api';
import { Calendar, Clock, Dumbbell, User, CalendarDays, CalendarPlus } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface PatientDashboardData {
  id: string;
  nombre: string;
  apellido: string;
  email: string;
  total_sesiones: number;
  total_tiempo_minutos: number;
  ejercicios_asignados: number;
  ultima_sesion?: string;
  proxima_cita?: string;
  fecha_ingreso?: string;
  sesiones_recientes: Array<{
    id: string;
    fecha: string;
    numero_sesion: number;
    duracion_minutos?: number;
  }>;
}

export default function PatientDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState<PatientDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
                          const response = await apiGet<PatientDashboardData>('/pacientes/paciente/dashboard');
         setDashboardData(response);
        setError(null);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        setError('Error al cargar los datos del dashboard');
      } finally {
        setLoading(false);
      }
    };

    if (user?.role === 'paciente') {
      fetchDashboardData();
    }
  }, [user]);

  const formatMinutesToHours = (minutes: number): string => {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}min` : `${hours}h`;
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8">
        <Skeleton className="h-10 w-80 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>
            Reintentar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">
          Bienvenido, {dashboardData?.nombre || user?.name}
        </h1>
        <p className="text-muted-foreground mt-2">
          Aquí tienes un resumen de tu progreso terapéutico
        </p>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sesiones</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {dashboardData?.total_sesiones || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              sesiones completadas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tiempo Total</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatMinutesToHours(dashboardData?.total_tiempo_minutos || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              tiempo de terapia
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ejercicios</CardTitle>
            <Dumbbell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">
              {dashboardData?.ejercicios_asignados || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              ejercicios asignados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">En Terapia</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {dashboardData?.fecha_ingreso ? 
                Math.floor((new Date().getTime() - new Date(dashboardData.fecha_ingreso).getTime()) / (1000 * 60 * 60 * 24)) + 'd'
                : 'N/A'
              }
            </div>
            <p className="text-xs text-muted-foreground">
              días en terapia
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Sessions & Important Dates */}
      {dashboardData?.sesiones_recientes && dashboardData.sesiones_recientes.length > 0 && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Sesiones Recientes</CardTitle>
            <CardDescription>Tus últimas sesiones de terapia</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {dashboardData.sesiones_recientes.map((session) => (
                <div key={session.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Badge variant="secondary">
                      Sesión #{session.numero_sesion}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {formatDate(session.fecha)}
                    </span>
                  </div>
                  {session.duracion_minutos && (
                    <div className="flex items-center space-x-1 text-sm text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>{session.duracion_minutos} min</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Important Dates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {dashboardData?.ultima_sesion && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5" />
                Última Sesión
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg">{formatDate(dashboardData.ultima_sesion)}</p>
            </CardContent>
          </Card>
        )}

        {dashboardData?.proxima_cita && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarPlus className="h-5 w-5" />
                Próxima Cita
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg">{formatDate(dashboardData.proxima_cita)}</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Sesiones</CardTitle>
            <CardDescription>Revisa tus sesiones anteriores y detalles</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/dashboard/paciente/sesiones')} className="w-full">
              Ver sesiones
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ejercicios</CardTitle>
            <CardDescription>Accede a tus ejercicios asignados</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/dashboard/paciente/ejercicios')} className="w-full">
              Ver ejercicios
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Chat IA</CardTitle>
            <CardDescription>Obtén ayuda de la IA para tus ejercicios</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/dashboard/paciente/chat-ia')} className="w-full">
              Iniciar chat
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 