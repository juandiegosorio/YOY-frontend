import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export default function AuthRedirectHandler() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, user } = useAuth();

  useEffect(() => {
    const handleAuthRedirect = async () => {
      const params = new URLSearchParams(location.search);
      const token = params.get('token');
      const error = params.get('error');

      if (error) {
        toast.error('Error de autenticación');
        navigate('/login');
        return;
      }

      if (token) {
        try {
          await login(token);
          // Wait for user data to be loaded
          if (user) {
            // Navigate based on user role
            if (user.role === 'terapeuta') {
              navigate('/dashboard/terapeuta');
            } else if (user.role === 'paciente') {
              navigate('/dashboard/paciente');
            } else {
              navigate('/');
            }
          }
        } catch (error) {
          toast.error('Error al iniciar sesión');
          navigate('/login');
        }
      } else {
        navigate('/login');
      }
    };

    handleAuthRedirect();
  }, [location, login, navigate, user]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
    </div>
  );
} 