import { useState, useEffect, createContext, useContext, ReactNode, useCallback } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { API_BASE_URL } from '@/lib/api';

// Define user types
export interface User {
  id: string;
  email: string;
  name?: string;
  role?: 'paciente' | 'terapeuta';
  metadata?: Record<string, string | number | boolean | null | undefined>;
  foto_perfil?: string;
}

// Context interface
interface AuthContextType {
  user: User | null;
  token: string | null;
  googleAccessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, googleToken?: string) => Promise<void>;
  logout: () => Promise<void>;
  signup: (email: string, password: string, userData: Partial<User>) => Promise<void>;
  updateUser: (data: Partial<User>) => Promise<void>;
  refreshToken: () => Promise<string | null>;
  setGoogleAccessToken: (token: string | null) => void;
  validateToken: () => Promise<boolean>;
  forceLogout: () => void;
}

// Create a context with a default value
const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  googleAccessToken: null,
  isAuthenticated: false,
  isLoading: true,
  login: async () => {},
  logout: async () => {},
  signup: async () => {},
  updateUser: async () => {},
  refreshToken: async () => null,
  setGoogleAccessToken: () => {},
  validateToken: async () => false,
  forceLogout: () => {}
});

// Provider component
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);  const [token, setToken] = useState<string | null>(null);
  const [googleAccessToken, setGoogleAccessTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // Force logout without showing success message (used for token expiration)
  const forceLogout = useCallback(() => {
    // Clear local storage
    localStorage.removeItem('access_token');
    localStorage.removeItem('auth_user');
    localStorage.removeItem('google_access_token');
    localStorage.removeItem('user_picture');
    localStorage.removeItem('user_name');
    
    // Clear state
    setToken(null);
    setUser(null);
    setGoogleAccessTokenState(null);

    // Don't show success toast for forced logout (token expiration)
  }, []);

  // Token validation function
  const validateToken = useCallback(async (): Promise<boolean> => {
    const currentToken = localStorage.getItem('access_token');
    if (!currentToken) return false;

    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${currentToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const userData = await response.json();
        // Update user data if token is valid
        setUser({
          id: userData.id,
          email: userData.email,
          name: userData.name,
          role: userData.role
        });
        return true;
      } else {
        // Token is invalid, clear auth data
        forceLogout();
        return false;
      }
    } catch (error) {
      console.error('Token validation error:', error);
      forceLogout();
      return false;
    }
  }, [forceLogout]);  // Include forceLogout dependency

  // Check for existing session on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Always load token from localStorage on mount
        const storedToken = localStorage.getItem('access_token');
        const storedUser = localStorage.getItem('auth_user');
        const storedGoogleToken = localStorage.getItem('google_access_token');

        if (storedToken) {
          setToken(storedToken);
        }
        if (storedUser) {
          const parsedUser = JSON.parse(storedUser);
          setUser(parsedUser);
        }
        if (storedGoogleToken) {
          setGoogleAccessTokenState(storedGoogleToken);
        }
        // Validate token if present
        if (storedToken) {
          const isValid = await validateToken();
          if (!isValid) {
            console.log('Token validation failed on app load');
          }
        }
      } catch (error) {
        console.error('[useAuth] Authentication error:', error);
        // Clear potentially corrupted data
        localStorage.removeItem('access_token');
        localStorage.removeItem('auth_user');
        localStorage.removeItem('google_access_token');
      } finally {
        setIsLoading(false);
      }
    };
    checkAuth();
    // Set up periodic token validation (every 5 minutes)
    const interval = setInterval(async () => {
      const currentToken = localStorage.getItem('access_token');
      if (currentToken) {
        const isValid = await validateToken();
        if (!isValid) {
          console.log('Periodic token validation failed, user logged out');
        }
      }
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [validateToken]); // Include validateToken since it's stable with useCallback

  // Login function - updated to accept token directly
  const login = async (authToken: string, googleToken?: string) => {
    setIsLoading(true);
        try {
      // Decode the JWT to get user data
      const payload = JSON.parse(atob(authToken.split('.')[1]));
      const userData = {
        id: payload.user_id,
        email: payload.sub,
        role: payload.role
      };

      // Store auth data
      localStorage.setItem('access_token', authToken);
      localStorage.setItem('auth_user', JSON.stringify(userData));
      
      if (googleToken) {
        localStorage.setItem('google_access_token', googleToken);
        setGoogleAccessTokenState(googleToken);
      }

      setToken(authToken);
      setUser(userData);

      toast({
        title: 'Acceso exitoso',
        description: 'Has iniciado sesión correctamente.'
      });
    } catch (error) {
      console.error('Login error:', error);
      toast({
        title: 'Error de acceso',
        description: error instanceof Error ? error.message : 'No se pudo iniciar sesión',
        variant: 'destructive'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    try {
      // Clear local storage
      localStorage.removeItem('access_token');
      localStorage.removeItem('auth_user');
      localStorage.removeItem('google_access_token');
      
      // Clear state
      setToken(null);
      setUser(null);
      setGoogleAccessTokenState(null);

      toast({
        title: 'Sesión cerrada',
        description: 'Has cerrado sesión correctamente.'
      });
    } catch (error) {
      console.error('Logout error:', error);
      toast({
        title: 'Error',
        description: 'Error al cerrar sesión',
        variant: 'destructive'
      });
    }
  };

  // Set Google access token function
  const setGoogleAccessToken = (token: string | null) => {
    if (token) {
      localStorage.setItem('google_access_token', token);
    } else {
      localStorage.removeItem('google_access_token');
    }
    setGoogleAccessTokenState(token);
  };

  // Signup function
  const signup = async (email: string, _password: string, userData: Partial<User>) => {
    setIsLoading(true);
    try {
      // This would typically call your signup API
      console.log('Signup not implemented yet', { email, userData });
      
      toast({
        title: 'Registro no implementado',
        description: 'La función de registro aún no está implementada.',
        variant: 'destructive'
      });
    } catch (error) {
      console.error('Signup error:', error);
      toast({
        title: 'Error de registro',
        description: error instanceof Error ? error.message : 'No se pudo crear la cuenta',
        variant: 'destructive'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Update user data
  const updateUser = async (userData: Partial<User>) => {
    if (!user) throw new Error('No hay usuario autenticado');
    
    try {
      // Replace with your actual API call
      // const response = await fetch(`your-auth-endpoint/users/${user.id}`, {
      //   method: 'PATCH',
      //   headers: { 
      //     'Content-Type': 'application/json',
      //     'Authorization': `Bearer ${token}`
      //   },
      //   body: JSON.stringify(userData)
      // });
      
      // const data = await response.json();
      
      // if (!response.ok) throw new Error(data.message || 'Update failed');

      // Update local user data
      const updatedUser = { ...user, ...userData };
      localStorage.setItem('auth_user', JSON.stringify(updatedUser));
      setUser(updatedUser);

      toast({
        title: 'Perfil actualizado',
        description: 'Tus datos han sido actualizados correctamente.'
      });
    } catch (error) {
      console.error('Update user error:', error);
      toast({
        title: 'Error de actualización',
        description: error instanceof Error ? error.message : 'No se pudo actualizar el perfil',
        variant: 'destructive'
      });
      throw error;
    }
  };

  // Refresh token function - for Google Drive API needs
  const refreshToken = async (): Promise<string | null> => {
    try {
      // For a real implementation, you would call your API to refresh the token
      // For now, we'll just return the existing token
      return token;
    } catch (error) {
      console.error('Token refresh error:', error);
      return null;
    }
  };

  const value = {
    user,
    token,
    googleAccessToken,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
    signup,
    updateUser,
    refreshToken,
    setGoogleAccessToken,
    validateToken,
    forceLogout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook to use the auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default useAuth;