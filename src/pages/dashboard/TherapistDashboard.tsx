import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

export default function TherapistDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8">Bienvenido, {user?.name}</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Mis Pacientes</CardTitle>
            <CardDescription>Gestiona tus pacientes y sus sesiones</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/dashboard/terapeuta/pacientes')} className="w-full">
              Ver pacientes
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Nueva Sesión</CardTitle>
            <CardDescription>Programa una nueva sesión con un paciente</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/dashboard/terapeuta/nueva-sesion')} className="w-full">
              Crear sesión
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Banco de Ejercicios</CardTitle>
            <CardDescription>Gestiona ejercicios y recursos</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/dashboard/terapeuta/banco-ejercicios')} className="w-full">
              Ver ejercicios
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Consultar IA</CardTitle>
            <CardDescription>Obtén ayuda de la IA para tus sesiones</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/dashboard/terapeuta/consultar-ia')} className="w-full">
              Consultar IA
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Perfil</CardTitle>
            <CardDescription>Gestiona tu información personal</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/dashboard/terapeuta/perfil')} className="w-full">
              Ver perfil
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 