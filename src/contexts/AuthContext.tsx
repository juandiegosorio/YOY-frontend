import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'terapeuta' | 'paciente';
  google_id?: string;
  created_at: string;
  picture?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string) => Promise<void>;
  logout: () => void;
  updateUser: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    console.log('[AuthContext] useEffect started. Initial isLoading:', isLoading);
    const token = localStorage.getItem('access_token');
    console.log('[AuthContext] Token from localStorage:', token);
    console.log('[AuthContext] VITE_API_URL:', import.meta.env.VITE_API_URL);


    if (token) {
      console.log('[AuthContext] Token found, calling fetchUser.');
      fetchUser(token);
    } else {
      console.log('[AuthContext] No token found, setting isLoading to false.');
      setIsLoading(false);
    }
  }, []);

  const fetchUser = async (token: string) => {
    console.log('[AuthContext] fetchUser called with token.');
    // setIsLoading(true); // Already true or managed by initial state
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/me`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Failed to fetch user');
      }
      
      const userData = await response.json();
      setUser(userData);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('[AuthContext] Error fetching user:', error);
      localStorage.removeItem('access_token');
      setUser(null);
      setIsAuthenticated(false);
      toast.error('Error al obtener datos del usuario');
    } finally {
      console.log('[AuthContext] fetchUser finally block, setting isLoading to false.');
      setIsLoading(false);
    }
  };

  const login = async (token: string) => {
    console.log('[AuthContext] login called.');
    try {
      localStorage.setItem('access_token', token);
      setIsLoading(true); // Set loading true before fetching user
      await fetchUser(token);
      // fetchUser will set isLoading to false in its finally block
      toast.success('Inicio de sesión exitoso');
    } catch (error) {
      console.error('[AuthContext] Login error:', error);
      toast.error('Error al iniciar sesión');
      setIsLoading(false); // Ensure loading is false on login error
      throw error;
    }
  };

  const logout = () => {
    console.log('[AuthContext] logout called.');
    localStorage.removeItem('access_token');
    setUser(null);
    setIsAuthenticated(false);
    navigate('/');
    toast.success('Sesión cerrada');
  };

  const updateUser = async (data: Partial<User>) => {
    if (!user) throw new Error('No hay usuario autenticado');
    
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/users/${user.id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        throw new Error('Failed to update user');
      }

      const updatedUser = await response.json();
      setUser(updatedUser);
      toast.success('Perfil actualizado');
    } catch (error) {
      console.error('Update user error:', error);
      toast.error('Error al actualizar el perfil');
      throw error;
    }
  };

  console.log('[AuthContext] AuthProvider rendering. isLoading state:', isLoading, 'isAuthenticated:', isAuthenticated, 'User:', user);
  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  console.log('[useAuth] hook called from a component. Returning context:', context); // ADDED THIS LOG
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}