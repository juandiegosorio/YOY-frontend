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
import { toast } from "sonner";
import { apiPost } from "@/lib/api";

interface InvitePatientModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInvitationSent: () => void;
}

interface InvitationData {
  email: string;
}

const InvitePatientModal = ({ open, onOpenChange, onInvitationSent }: InvitePatientModalProps) => {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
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

    setIsLoading(true);
    try {
      const response = await apiPost<InvitationData>('/invitations/send', { 
        email: email  // Only send email, backend gets therapist_id from token
      });
      toast.success("Invitación enviada exitosamente", {
        description: `Se ha enviado una invitación a ${email}`
      });
      setEmail("");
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
            Envía una invitación por email para que el paciente pueda registrarse en la plataforma.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4 overflow-hidden">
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
