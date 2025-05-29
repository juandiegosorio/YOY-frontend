import { useAuth } from '@/hooks/useAuth';
import { useNavigate, useLocation } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useEffect } from 'react';

export default function TherapistDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Determine active tab based on current path
  const getActiveTab = () => {
    if (location.pathname.includes('/pacientes')) return 'patients';
    if (location.pathname.includes('/consultar-ia')) return 'ai-chat';
    if (location.pathname.includes('/ejercicios')) return 'exercises';
    return 'patients';
  };

  const handleTabChange = (value: string) => {
    switch (value) {
      case 'patients':
        navigate('/dashboard/terapeuta/pacientes');
        break;
      case 'ai-chat':
        navigate('/dashboard/terapeuta/consultar-ia');
        break;
      case 'exercises':
        navigate('/dashboard/terapeuta/ejercicios');
        break;
    }
  };

  // Auto-navigate to patients tab on initial load
  useEffect(() => {
    if (location.pathname === '/dashboard/terapeuta') {
      navigate('/dashboard/terapeuta/pacientes');
    }
  }, [location.pathname, navigate]);

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8">Bienvenido, {user?.name}</h1>
      
      <Tabs value={getActiveTab()} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="patients">Mis Pacientes</TabsTrigger>
          <TabsTrigger value="ai-chat">AI Chat</TabsTrigger>
          <TabsTrigger value="exercises">Banco de Ejercicios</TabsTrigger>
        </TabsList>
        
        <TabsContent value={getActiveTab()} className="mt-6">
          <div className="text-center py-8 text-gray-500">
            Selecciona una pestaña para ver el contenido
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
} 