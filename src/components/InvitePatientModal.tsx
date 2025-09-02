import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { apiPost } from "@/lib/api";
import { COUNTRY_CODES } from "@/constants/countryCodes";

interface InvitePatientModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInvitationSent: () => void;
}

interface InvitationData {
  email?: string;
  phone_number?: string;
}

const InvitePatientModal = ({ open, onOpenChange, onInvitationSent }: InvitePatientModalProps) => {
  const [invitationType, setInvitationType] = useState<"email" | "whatsapp">("email");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState('+57'); // Default to Colombia
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (invitationType === "email") {
      if (!email.trim()) {
        toast.error("Por favor ingresa un email válido");
        return;
      }

      // Email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        toast.error("Por favor ingresa un email válido");
        return;
      }
    } else if (invitationType === "whatsapp") {
      if (!phoneNumber.trim()) {
        toast.error("Por favor ingresa un número de teléfono válido");
        return;
      }

      // Phone format validation
      const cleanPhone = phoneNumber.replace(/[\s\-\(\)]/g, '');
      if (cleanPhone.length < 7 || cleanPhone.length > 12) {
        toast.error("El número de teléfono debe tener entre 7 y 12 dígitos");
        return;
      }

      const phoneRegex = /^[1-9][\d]{6,11}$/;
      if (!phoneRegex.test(cleanPhone)) {
        toast.error("Por favor ingresa un número de teléfono válido");
        return;
      }
    }

    setIsLoading(true);
    try {
      const requestData: InvitationData = {};
      
      if (invitationType === "email") {
        requestData.email = email;
      } else {
        requestData.phone_number = countryCode + phoneNumber;
      }

      const response = await apiPost<InvitationData>('/invitations/send', requestData);
      
      const contactInfo = invitationType === "email" ? email : `${countryCode}${phoneNumber}`;
      const method = invitationType === "email" ? "email" : "WhatsApp";
      
      toast.success("Invitación enviada exitosamente", {
        description: `Se ha enviado una invitación por ${method} a ${contactInfo}`
      });
      
      // Reset form
      setEmail("");
      setPhoneNumber("");
      setCountryCode('+57');
      setInvitationType("email");
      
      onOpenChange(false);
      onInvitationSent();
    } catch (error) {
      console.error('Error sending invitation:', error);
      toast.error("Error al enviar invitación", {
        description: error instanceof Error ? error.message : "No se pudo enviar la invitación"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-[500px] mx-auto">
        <DialogHeader>
          <DialogTitle className="break-words">Invitar Paciente</DialogTitle>
          <DialogDescription className="break-words">
            Envía una invitación por email o WhatsApp para que el paciente pueda registrarse en la plataforma.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4 overflow-hidden">
            {/* Invitation Type Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-4">
              <Label className="text-right sm:text-right text-left break-words">
                Método
              </Label>
              <div className="col-span-1 sm:col-span-3">
                <Select value={invitationType} onValueChange={(value: "email" | "whatsapp") => setInvitationType(value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona el método de invitación" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Email Input */}
            {invitationType === "email" && (
              <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-4">
                <Label htmlFor="email" className="text-right sm:text-right text-left break-words">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="col-span-1 sm:col-span-3"
                  placeholder="paciente@ejemplo.com"
                  required
                />
              </div>
            )}

            {/* WhatsApp Phone Input */}
            {invitationType === "whatsapp" && (
              <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-4">
                <Label htmlFor="phone" className="text-right sm:text-right text-left break-words">
                  Teléfono
                </Label>
                <div className="col-span-1 sm:col-span-3 flex gap-2">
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
                    id="phone"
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
                {phoneNumber && (
                  <div className="col-span-1 sm:col-span-3 sm:col-start-2">
                    <p className="text-xs text-gray-500">
                      Número completo: {countryCode}{phoneNumber}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
              className="flex-shrink-0"
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading} className="flex-shrink-0">
              {isLoading ? "Enviando..." : "Enviar Invitación"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default InvitePatientModal;
