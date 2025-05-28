import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function UnauthorizedPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center">Acceso no autorizado</CardTitle>
          <CardDescription className="text-center">
            No tienes permiso para acceder a esta página
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-muted-foreground">
            Lo sentimos, pero no tienes los permisos necesarios para acceder a esta página.
            Por favor, contacta al administrador si crees que esto es un error.
          </p>
          <div className="flex justify-center space-x-4">
            <Button variant="outline" onClick={() => navigate(-1)}>
              Volver atrás
            </Button>
            <Button onClick={() => navigate('/')}>
              Ir al inicio
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 