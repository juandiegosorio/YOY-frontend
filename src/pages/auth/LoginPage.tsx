import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { createAuthFetchHeaders } from '@/lib/api';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function LoginPage() {
  const [role, setRole] = useState<'terapeuta' | 'paciente'>('paciente');
  const [email, setEmail] = useState('');
  const [contrasenia, setPassword] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  // Clear token expiration flag when login page loads
  useEffect(() => {
    sessionStorage.removeItem('tokenExpiredShown');
  }, []);
  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      try {
        const response = await fetch(`${API_URL}/auth/google-login`, {
          method: 'POST',
          headers: createAuthFetchHeaders(),
          body: JSON.stringify({
            token: tokenResponse.access_token,
            role: role,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ detail: 'Google login failed' }));
          
          // Handle user not found case
          if (response.status === 404 && errorData.detail?.includes('User not found')) {
            toast.error('Usuario no encontrado. Por favor regístrate primero.');
            navigate('/register');
            return;
          }
          
          throw new Error(errorData.detail);
        }

        const data = await response.json();
        // Store Google access token for Drive API
        localStorage.setItem('google_access_token', tokenResponse.access_token);
        await login(data.access_token, tokenResponse.access_token); // Pass both tokens
        if (data.must_change_password) {
          localStorage.setItem('mustChangePassword', 'true');
          navigate('/change-password');
        } else {
          localStorage.removeItem('mustChangePassword');
          navigate(`/dashboard/${role}`);
        }
        toast.success('Inicio de sesión con Google exitoso!');
      } catch (error) {
        console.error('Google login error:', error);
        toast.error(error instanceof Error ? error.message : 'Error al iniciar sesión con Google');
      }
    },
    onError: () => {
      toast.error('Error al iniciar sesión con Google');
    },
    scope: 'https://www.googleapis.com/auth/drive.file', // Added scope
  });
    const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_URL}/auth/login/patient`, {
        method: 'POST',
        headers: createAuthFetchHeaders(),
        body: JSON.stringify({
          email,
          contrasenia,
        }),
      });

      if (!response.ok) {
        throw new Error('Login failed');
      }

      const data = await response.json();
      console.log('Login response:', data); // Debug log
      await login(data.access_token); // Pass only the auth token for email login
      if (data.must_change_password) {
        console.log('Must change password detected, redirecting to change password page'); // Debug log
        localStorage.setItem('mustChangePassword', 'true');
        navigate('/change-password');
      } else {
        console.log('No password change required, redirecting to dashboard'); // Debug log
        localStorage.removeItem('mustChangePassword');
        navigate(`/dashboard/${role}`);
      }
    } catch (error) {
      console.error('Login error:', error);
      toast.error('Error al iniciar sesión');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Colorful background - same as landing page hero, no blur */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_40%_50%,_#ff0000_0%,_#ff00ff_30%,_#9966ff_50%,_#0000ff_70%,_#99ccff_90%,_#cccccc_100%)]"></div>
      {/* Semi-transparent overlay for better readability */}
      <div className="absolute inset-0 bg-black/20"></div>
      {/* Content */}
      <div className="relative z-10 w-full max-w-md">
        <Card className="w-full bg-white/95 backdrop-blur-sm border-0 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-center">Iniciar Sesión</CardTitle>
            <CardDescription className="text-center">
              Accede a tu cuenta para continuar
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="paciente" onValueChange={(value) => setRole(value as 'terapeuta' | 'paciente')}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="paciente">Paciente</TabsTrigger>
                <TabsTrigger value="terapeuta">Terapeuta</TabsTrigger>
              </TabsList>
              
              <TabsContent value="paciente">
                <form onSubmit={handleEmailLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Correo electrónico</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Contraseña</Label>
                    <Input
                      id="password"
                      type="password"
                      value={contrasenia}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full bg-therapy-magenta hover:bg-therapy-magenta/90">
                    Iniciar sesión
                  </Button>
                </form>
                <div className="flex justify-end mt-2">
                  <a href="/forgot-password" className="text-therapy-magenta hover:underline text-sm">¿Olvidaste tu contraseña?</a>
                </div>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">
                      O continúa con
                    </span>
                  </div>
                </div>
                
                <div className="mt-4">
                  <Button
                    onClick={() => googleLogin()}
                    variant="outline"
                    className="w-full"
                  >
                    <svg className="mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48px" height="48px"><path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"></path><path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"></path><path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"></path><path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.574l0.002-0.002l6.19,5.238C39.902,35.688,44,30.466,44,24C44,22.659,43.862,21.35,43.611,20.083z"></path></svg>
                    Continuar con Google
                  </Button>
                </div>
              </TabsContent>
              
              <TabsContent value="terapeuta">
                <div className="text-center space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Los terapeutas solo pueden iniciar sesión con Google
                  </p>
                  <div className="flex justify-center">
                    <Button
                      onClick={() => googleLogin()}
                      variant="outline"
                      className="w-full"
                    >
                      <svg className="mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48px" height="48px"><path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"></path><path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"></path><path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"></path><path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.574l0.002-0.002l6.19,5.238C39.902,35.688,44,30.466,44,24C44,22.659,43.862,21.35,43.611,20.083z"></path></svg>
                      Iniciar sesión con Google
                    </Button>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}