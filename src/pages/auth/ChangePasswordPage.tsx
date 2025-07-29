import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiPost } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { PasswordInput } from '@/components/ui/password-input';
import { validatePassword } from '@/utils/passwordValidation';

const ChangePasswordPage: React.FC = () => {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate new password
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      setError('La nueva contraseña no cumple con los requisitos de seguridad');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      // For patients who must change password, don't send old_password
      const payload = user?.role === 'paciente' && localStorage.getItem('mustChangePassword') === 'true' 
        ? { new_password: newPassword }
        : { old_password: oldPassword, new_password: newPassword };
      
      await apiPost('/auth/change-password', payload);
      
      // Clear the must change password flag
      localStorage.removeItem('mustChangePassword');
      
      // Redirect to appropriate dashboard
      const dashboardPath = user?.role === 'terapeuta' ? '/dashboard/terapeuta' : '/dashboard/paciente';
      navigate(dashboardPath);
    } catch (err: any) {
      console.error('ChangePassword error:', err);
      setError(err.message || 'Error al cambiar la contraseña.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center">Cambiar contraseña</CardTitle>
          <CardDescription className="text-center">
            Por favor, cambia tu contraseña para continuar
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Only show old password field if not a patient who must change password */}
            {!(user?.role === 'paciente' && localStorage.getItem('mustChangePassword') === 'true') && (
              <div className="space-y-2">
                <Label htmlFor="oldPassword">Contraseña actual</Label>
                <Input
                  id="oldPassword"
                  type="password"
                  value={oldPassword}
                  onChange={e => setOldPassword(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>
            )}
            <PasswordInput
              id="newPassword"
              label="Nueva contraseña"
              value={newPassword}
              onChange={setNewPassword}
              required
              disabled={loading}
              showValidation={true}
            />
            {error && (
              <div className="text-red-600 text-sm text-center">{error}</div>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Cambiando...' : 'Cambiar contraseña'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default ChangePasswordPage; 