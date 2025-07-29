import React, { useState } from 'react';
import { Input } from './input';
import { Label } from './label';
import { Button } from './button';
import { Eye, EyeOff } from 'lucide-react';
import { validatePassword, getPasswordStrengthColor, getPasswordStrengthText, PasswordValidationResult } from '@/utils/passwordValidation';

interface PasswordInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  showValidation?: boolean;
  placeholder?: string;
  className?: string;
}

export const PasswordInput: React.FC<PasswordInputProps> = ({
  id,
  label,
  value,
  onChange,
  required = false,
  disabled = false,
  showValidation = true,
  placeholder,
  className = ''
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [validation, setValidation] = useState<PasswordValidationResult | null>(null);

  const handlePasswordChange = (newValue: string) => {
    onChange(newValue);
    if (showValidation && newValue.length > 0) {
      setValidation(validatePassword(newValue));
    } else {
      setValidation(null);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={showPassword ? 'text' : 'password'}
          value={value}
          onChange={(e) => handlePasswordChange(e.target.value)}
          required={required}
          disabled={disabled}
          placeholder={placeholder}
          className="pr-10"
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
          onClick={togglePasswordVisibility}
          disabled={disabled}
        >
          {showPassword ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </Button>
      </div>
      
      {showValidation && validation && value.length > 0 && (
        <div className="space-y-2">
          {/* Password Strength Indicator */}
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-600">Fortaleza:</span>
            <span className={`text-sm font-medium ${getPasswordStrengthColor(validation.strength)}`}>
              {getPasswordStrengthText(validation.strength)}
            </span>
          </div>
          
          {/* Password Requirements */}
          <div className="text-xs space-y-1">
            <div className={`${value.length >= 8 ? 'text-green-600' : 'text-gray-400'}`}>
              ✓ Al menos 8 caracteres
            </div>
            <div className={`${/[A-Z]/.test(value) ? 'text-green-600' : 'text-gray-400'}`}>
              ✓ Al menos una letra mayúscula
            </div>
            <div className={`${/[a-z]/.test(value) ? 'text-green-600' : 'text-gray-400'}`}>
              ✓ Al menos una letra minúscula
            </div>
            <div className={`${/\d/.test(value) ? 'text-green-600' : 'text-gray-400'}`}>
              ✓ Al menos un número
            </div>
            <div className={`${/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value) ? 'text-green-600' : 'text-gray-400'}`}>
              ✓ Al menos un carácter especial
            </div>
          </div>
          
          {/* Validation Errors */}
          {validation.errors.length > 0 && (
            <div className="text-xs text-red-600 space-y-1">
              {validation.errors.map((error, index) => (
                <div key={index}>• {error}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}; 