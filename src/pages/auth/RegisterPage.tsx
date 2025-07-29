import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Mail, Lock } from 'lucide-react';

export default function RegisterPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Colorful background - same as landing page hero, no blur */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_40%_50%,_#ff0000_0%,_#ff00ff_30%,_#9966ff_50%,_#0000ff_70%,_#99ccff_90%,_#cccccc_100%)]"></div>
      {/* Semi-transparent overlay for better readability */}
      <div className="absolute inset-0 bg-black/20"></div>
      {/* Content */}
      <div className="relative z-10 w-full max-w-md">
        <Card className="w-full bg-white/95 backdrop-blur-sm border-0 shadow-2xl">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-therapy-magenta/10">
              <Lock className="h-8 w-8 text-therapy-magenta" />
            </div>
            <CardTitle className="text-2xl font-bold">Registro Cerrado</CardTitle>
            <CardDescription className="text-center">
              El registro público está temporalmente deshabilitado
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center space-y-4">
              <div className="flex items-center justify-center space-x-2 text-gray-600">
                <Mail className="h-5 w-5" />
                <span className="text-sm">Solo usuarios invitados</span>
              </div>
              <p className="text-sm text-gray-600">
                Actualmente, solo los usuarios que han sido invitados por un terapeuta pueden registrarse en la aplicación.
              </p>
              <p className="text-sm text-gray-600">
                Si has recibido una invitación, revisa tu correo electrónico para el enlace de registro.
              </p>
            </div>
            
            <div className="space-y-3">
              <Button 
                onClick={() => navigate('/login')} 
                className="w-full bg-therapy-magenta hover:bg-therapy-magenta/90"
              >
                Ir al Inicio de Sesión
              </Button>
              <Button 
                onClick={() => navigate('/')} 
                variant="outline" 
                className="w-full"
              >
                Volver al Inicio
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 