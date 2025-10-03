import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { createAuthFetchHeaders } from "@/lib/api";
import { PasswordInput } from "@/components/ui/password-input";
import { validatePassword } from "@/utils/passwordValidation";
import { COUNTRY_CODES } from "@/constants/countryCodes";

interface ValidationResponse {
  valid: boolean;
  email: string;
  phone_number?: string;
  therapist_name: string;
  message: string;
}

interface RegistrationData {
  invitation_token: string;
  nombre: string;
  apellido: string;
  telefono: string;
  email?: string;
  edad: number | null;
  fecha_nacimiento: string | null;
  estado_civil: string | null;
  profesion_ocupacion: string | null;
  nivel_escolaridad: string | null;
  ha_hecho_terapia: boolean | null;
  ha_hecho_psicodelicos: boolean | null;
  ha_hecho_constelaciones: boolean | null;
  propuesta_terapia: string | null;
  whatsapp_mensajeria_consentimiento: boolean;
  password: string;
}

export default function InvitedRegisterPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [isValidToken, setIsValidToken] = useState(false);
  const [isLoadingValidation, setIsLoadingValidation] = useState(true);
  const [invitationDetails, setInvitationDetails] = useState<ValidationResponse | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [formData, setFormData] = useState<RegistrationData>({
    invitation_token: token || '',
    nombre: '',
    apellido: '',
    telefono: '',
    edad: null,
    fecha_nacimiento: null,
    estado_civil: null,
    profesion_ocupacion: null,
    nivel_escolaridad: null,
    ha_hecho_terapia: null,
    ha_hecho_psicodelicos: null,
    ha_hecho_constelaciones: null,
    propuesta_terapia: null,
    whatsapp_mensajeria_consentimiento: false,
    password: ''
  });

  const [countryCode, setCountryCode] = useState('+57'); // Default to Colombia
  const [phoneNumber, setPhoneNumber] = useState('');
  const [emailInput, setEmailInput] = useState(''); // For WhatsApp invitations

  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    const validateToken = async () => {
      if (!token) {
        setIsLoadingValidation(false);
        return;
      }

      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/invitations/validate/${token}`, {
          method: 'GET',
          headers: createAuthFetchHeaders(),
        });

        const data: ValidationResponse = await response.json();
        setInvitationDetails(data);
        setIsValidToken(data.valid);

        if (!data.valid) {
          toast.error("Invitación inválida", {
            description: data.message
          });
        }
      } catch (error) {
        console.error('Error validating token:', error);
        toast.error("Error al validar la invitación");
        setIsValidToken(false);
      } finally {
        setIsLoadingValidation(false);
      }
    };

    validateToken();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const isWhatsAppInvitation = !!invitationDetails?.phone_number;
    
    // Validation for required fields
    if (isWhatsAppInvitation) {
      if (!formData.nombre?.trim() || !formData.apellido?.trim() || !emailInput?.trim() || !formData.password) {
        toast.error("Por favor completa todos los campos requeridos (nombre, apellido, email y contraseña)");
        return;
      }
    } else {
      if (!formData.nombre?.trim() || !formData.apellido?.trim() || !phoneNumber?.trim() || !formData.password) {
        toast.error("Por favor completa todos los campos requeridos (nombre, apellido, teléfono y contraseña)");
        return;
      }
    }

    // Email validation
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const emailToValidate = isWhatsAppInvitation ? emailInput : invitationDetails?.email || '';
    const cleanEmail = emailToValidate.trim().toLowerCase();
    
    if (!emailRegex.test(cleanEmail)) {
      toast.error("Error de validación", {
        description: "Por favor ingresa un email válido.",
      });
      return;
    }

    // Phone validation only for email invitations
    if (!isWhatsAppInvitation) {
      const fullPhoneNumber = countryCode + phoneNumber;
      const cleanPhone = phoneNumber.replace(/[\s\-\(\)]/g, '');
      
      // Check minimum length first (at least 7 digits for a valid phone number)
      if (cleanPhone.length < 7) {
        toast.error("Error de validación", {
          description: "El número de teléfono debe tener al menos 7 dígitos.",
        });
        return;
      }
      
      // Check maximum length (no more than 12 digits for the number part)
      if (cleanPhone.length > 12) {
        toast.error("Error de validación", {
          description: "El número de teléfono es demasiado largo.",
        });
        return;
      }
      
      // Validate phone format (only digits after country code)
      const phoneRegex = /^[1-9][\d]{6,11}$/;
      if (!phoneRegex.test(cleanPhone)) {
        toast.error("Error de validación", {
          description: "Por favor, ingresa un número de teléfono válido. Solo números, sin el código de país.",
        });
        return;
      }

      // Update formData with the complete phone number
      formData.telefono = fullPhoneNumber;
    } else {
      // For WhatsApp invitations, use the phone from invitation
      formData.telefono = invitationDetails?.phone_number || '';
    }

    // Age validation
    if (formData.edad !== null && formData.edad < 0) {
      toast.error("Error de validación", {
        description: "La edad no puede ser negativa.",
      });
      return;
    }
    
    if (formData.edad !== null && formData.edad > 150) {
      toast.error("Error de validación", {
        description: "La edad no puede ser mayor a 150 años.",
      });
      return;
    }

    // Validate password
    const passwordValidation = validatePassword(formData.password);
    if (!passwordValidation.isValid) {
      toast.error("La contraseña no cumple con los requisitos de seguridad");
      return;
    }

    if (formData.password !== confirmPassword) {
      toast.error("Las contraseñas no coinciden");
      return;
    }

    // Add email to form data for WhatsApp invitations
    if (isWhatsAppInvitation) {
      formData.email = emailInput.toLowerCase();
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/invitations/register`, {
        method: 'POST',
        headers: createAuthFetchHeaders(),
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Registration failed' }));
        throw new Error(errorData.detail || 'Registration failed');
      }

      toast.success("¡Registro exitoso!", {
        description: "Tu cuenta ha sido creada. Ahora puedes iniciar sesión."
      });
      
      navigate('/login');
    } catch (error) {
      console.error('Registration error:', error);
      toast.error("Error al registrarse", {
        description: error instanceof Error ? error.message : "No se pudo completar el registro"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingValidation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <div className="text-center">Validando invitación...</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isValidToken || !invitationDetails) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-center text-red-600">Invitación Inválida</CardTitle>
            <CardDescription className="text-center">
              {invitationDetails?.message || "La invitación no es válida o ha expirado."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={() => navigate('/')} 
              className="w-full"
            >
              Ir al Inicio
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-center">
              Registro de Paciente
            </CardTitle>
            <CardDescription className="text-center">
              Has sido invitado(a) por <strong>{invitationDetails.therapist_name}</strong> a unirte a YOY.
              <br />
              {invitationDetails.phone_number ? (
                <>Teléfono: <strong>{invitationDetails.phone_number}</strong></>
              ) : (
                <>Email: <strong>{invitationDetails.email}</strong></>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Personal Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nombre">Nombre *</Label>
                  <Input
                    id="nombre"
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apellido">Apellido *</Label>
                  <Input
                    id="apellido"
                    value={formData.apellido}
                    onChange={(e) => setFormData({ ...formData, apellido: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* Show phone field for email invitations, email field for WhatsApp invitations */}
              {invitationDetails.phone_number ? (
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="tu@email.com"
                    required
                  />
                  <p className="text-xs text-gray-500">
                    Tu teléfono ya está registrado: {invitationDetails.phone_number}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="telefono">Teléfono *</Label>
                  <div className="flex gap-2">
                    <Select value={countryCode} onValueChange={setCountryCode}>
                      <SelectTrigger className="w-32">
                        <SelectValue placeholder="País" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[200px] overflow-y-auto">
                        {COUNTRY_CODES.map((country) => (
                          <SelectItem key={country.code} value={country.code}>
                            <span className="flex items-center gap-2">
                              <span>{country.flag}</span>
                              <span>{country.code}</span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      id="telefono"
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => {
                        // Only allow digits
                        const value = e.target.value.replace(/\D/g, '');
                        setPhoneNumber(value);
                      }}
                      placeholder="1234567890"
                      className="flex-1"
                      required
                    />
                  </div>
                  <p className="text-xs text-gray-500">
                    Número completo: {countryCode}{phoneNumber}
                  </p>
                  <p className="text-xs text-gray-500">
                    Tu email ya está registrado: {invitationDetails.email}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edad">Edad</Label>
                  <Input
                    id="edad"
                    type="number"
                    value={formData.edad || ''}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === '') {
                        setFormData({ ...formData, edad: null });
                      } else {
                        const numValue = parseInt(value, 10);
                        if (!isNaN(numValue) && numValue >= 0) {
                          setFormData({ ...formData, edad: numValue });
                        }
                      }
                    }}
                    onKeyDown={(e) => {
                      // Prevent minus sign, e, and other non-numeric characters
                      if (['-', 'e', 'E', '+'].includes(e.key)) {
                        e.preventDefault();
                      }
                    }}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fecha_nacimiento">Fecha de Nacimiento</Label>
                  <Input
                    id="fecha_nacimiento"
                    type="date"
                    value={formData.fecha_nacimiento || ''}
                    onChange={(e) => setFormData({ ...formData, fecha_nacimiento: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="estado_civil">Estado Civil</Label>
                <Select onValueChange={(value) => setFormData({ ...formData, estado_civil: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona tu estado civil" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="soltero">Soltero/a</SelectItem>
                    <SelectItem value="casado">Casado/a</SelectItem>
                    <SelectItem value="divorciado">Divorciado/a</SelectItem>
                    <SelectItem value="viudo">Viudo/a</SelectItem>
                    <SelectItem value="union_libre">Unión libre</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="profesion">Profesión/Ocupación</Label>
                <Input
                  id="profesion"
                  value={formData.profesion_ocupacion || ''}
                  onChange={(e) => setFormData({ ...formData, profesion_ocupacion: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="escolaridad">Nivel de Escolaridad</Label>
                <Select onValueChange={(value) => setFormData({ ...formData, nivel_escolaridad: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona tu nivel de escolaridad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="primaria">Primaria</SelectItem>
                    <SelectItem value="secundaria">Bachillerato</SelectItem>
                    <SelectItem value="pregrado">Pregrado</SelectItem>
                    <SelectItem value="licenciatura">Licenciatura</SelectItem>
                    <SelectItem value="maestria">Maestría</SelectItem>
                    <SelectItem value="doctorado">Doctorado</SelectItem>
                    <SelectItem value="no_aplica">No aplica</SelectItem>

                  </SelectContent>
                </Select>
              </div>

              {/* Therapy History */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Historial Terapéutico</h3>
                
                <div className="space-y-1">
                  <Label htmlFor="ha_hecho_terapia">He hecho terapia anteriormente</Label>
                  <Select
                    value={formData.ha_hecho_terapia === null ? undefined : (formData.ha_hecho_terapia ? 'si' : 'no')}
                    onValueChange={(v) => setFormData({ ...formData, ha_hecho_terapia: v === 'si' ? true : v === 'no' ? false : null })}
                  >
                    <SelectTrigger id="ha_hecho_terapia">
                      <SelectValue placeholder="Selecciona una opción" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="si">Sí</SelectItem>
                      <SelectItem value="no">No</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="ha_hecho_psicodelicos">He tenido experiencias con psicodélicos</Label>
                  <Select
                    value={formData.ha_hecho_psicodelicos === null ? undefined : (formData.ha_hecho_psicodelicos ? 'si' : 'no')}
                    onValueChange={(v) => setFormData({ ...formData, ha_hecho_psicodelicos: v === 'si' ? true : v === 'no' ? false : null })}
                  >
                    <SelectTrigger id="ha_hecho_psicodelicos">
                      <SelectValue placeholder="Selecciona una opción" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="si">Sí</SelectItem>
                      <SelectItem value="no">No</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="ha_hecho_constelaciones">He participado en constelaciones familiares</Label>
                  <Select
                    value={formData.ha_hecho_constelaciones === null ? undefined : (formData.ha_hecho_constelaciones ? 'si' : 'no')}
                    onValueChange={(v) => setFormData({ ...formData, ha_hecho_constelaciones: v === 'si' ? true : v === 'no' ? false : null })}
                  >
                    <SelectTrigger id="ha_hecho_constelaciones">
                      <SelectValue placeholder="Selecciona una opción" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="si">Sí</SelectItem>
                      <SelectItem value="no">No</SelectItem>
                    </SelectContent>
                  </Select>
                </div>


              </div>

              <div className="space-y-2">
                <Label htmlFor="propuesta_terapia">¿Qué esperas de la terapia?</Label>
                <Textarea
                  id="propuesta_terapia"
                  value={formData.propuesta_terapia || ''}
                  onChange={(e) => setFormData({ ...formData, propuesta_terapia: e.target.value })}
                  placeholder="Describe brevemente qué esperas lograr con la terapia..."
                />
              </div>


              {/* Password Section */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Contraseña</h3>
                
                <PasswordInput
                  id="password"
                  label="Contraseña *"
                  value={formData.password}
                  onChange={(value) => setFormData({ ...formData, password: value })}
                  required
                  showValidation={true}
                />

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirmar Contraseña *</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                  />
                </div>
              </div>

              {/* WhatsApp Consent - Clearly visible at the end */}
              <div className="border-t pt-6 mt-6">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <div className="flex items-start space-x-3">
                    <Checkbox
                      id="whatsapp_consent"
                      checked={Boolean(formData.whatsapp_mensajeria_consentimiento)}
                      onCheckedChange={(checked) => setFormData({ ...formData, whatsapp_mensajeria_consentimiento: Boolean(checked) })}
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <Label htmlFor="whatsapp_consent" className="text-sm font-medium text-blue-900">
                        Consentimiento de WhatsApp
                      </Label>
                      <p className="text-sm text-blue-700 mt-1">
                        Consiento recibir mensajes de WhatsApp al número indicado para temas relacionados con cobranza y comunicaciones del tratamiento.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full" 
                disabled={isSubmitting}
              >
                {isSubmitting ? "Registrando..." : "Completar Registro"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
