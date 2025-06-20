import React, { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MessageSquare, Calendar } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { toggleExerciseCompletion } from '@/lib/progress-api';

interface ExerciseCompletionProps {
  exerciseId: number;
  exerciseTitle: string;
  patientId: string;
  completed: boolean;
  completionDate?: string;
  completionNotes?: string;
  onCompletionChange: (completed: boolean, notes?: string) => void;
  disabled?: boolean;
  showDetails?: boolean;
}

export const ExerciseCompletion: React.FC<ExerciseCompletionProps> = ({
  exerciseId,
  exerciseTitle,
  patientId,
  completed,
  completionDate,
  completionNotes,
  onCompletionChange,
  disabled = false,
  showDetails = true
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [notes, setNotes] = useState(completionNotes || '');
  const [dialogOpen, setDialogOpen] = useState(false);
  const { toast } = useToast();

  const handleCompletionToggle = async (newCompleted: boolean, notesText?: string) => {
    setIsLoading(true);
    try {
      await toggleExerciseCompletion(patientId, exerciseId, newCompleted, notesText);
      onCompletionChange(newCompleted, notesText);
      
      toast({
        title: newCompleted ? "Ejercicio completado" : "Ejercicio desmarcado",
        description: newCompleted 
          ? "Has marcado este ejercicio como completado" 
          : "Has desmarcado este ejercicio",
        variant: "default",
      });
    } catch (error) {
      console.error('Error updating exercise completion:', error);
      toast({
        title: "Error",
        description: "No se pudo actualizar el estado del ejercicio",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickToggle = (checked: boolean | 'indeterminate') => {
    // Handle indeterminate state (do nothing)
    if (checked === 'indeterminate') return;
    
    // Toggle based on the checked state from the checkbox
    if (checked) {
      // Mark as completed without notes
      handleCompletionToggle(true);
    } else {
      // Unmark completion
      handleCompletionToggle(false);
    }
  };

  const handleCompletionWithNotes = () => {
    handleCompletionToggle(true, notes);
    setDialogOpen(false);
  };

  const formatCompletionDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="flex items-center gap-3">
      {/* Quick completion checkbox */}
      <div className="flex items-center">
        <Checkbox
          id={`exercise-${exerciseId}`}
          checked={completed}
          onCheckedChange={handleQuickToggle}
          disabled={disabled || isLoading}
          className="data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600"
        />
      </div>

      {/* Completion details */}
      {showDetails && (
        <div className="flex items-center gap-2">
          {completed && (
            <>
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                ✓ Completado
              </Badge>
              
              {completionDate && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  {formatCompletionDate(completionDate)}
                </div>
              )}
              
              {completionNotes && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MessageSquare className="h-3 w-3" />
                  Notas
                </div>
              )}
            </>
          )}
          
          {/* Add notes dialog */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                disabled={disabled || isLoading}
              >
                {completed ? "Ver notas" : "Completar con notas"}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {completed ? "Detalles de completación" : "Marcar como completado"}
                </DialogTitle>
                <DialogDescription>
                  {completed 
                    ? `Detalles para: ${exerciseTitle}`
                    : `Agregar notas opcionales para: ${exerciseTitle}`
                  }
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                {completed && completionDate && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Fecha de completación:</label>
                    <p className="text-sm text-muted-foreground">
                      {formatCompletionDate(completionDate)}
                    </p>
                  </div>
                )}
                
                <div className="space-y-2">
                  <label htmlFor="notes" className="text-sm font-medium">
                    Notas {completed ? "(solo lectura)" : "(opcionales)"}:
                  </label>
                  <Textarea
                    id="notes"
                    placeholder={completed 
                      ? "Sin notas adicionales" 
                      : "Escribe cualquier comentario sobre este ejercicio..."
                    }
                    value={completed ? (completionNotes || "Sin notas") : notes}
                    onChange={(e) => !completed && setNotes(e.target.value)}
                    disabled={completed}
                    rows={3}
                  />
                </div>
                
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>
                    {completed ? "Cerrar" : "Cancelar"}
                  </Button>
                  {!completed && (
                    <Button onClick={handleCompletionWithNotes} disabled={isLoading}>
                      Marcar como completado
                    </Button>
                  )}
                  {completed && (
                    <Button 
                      variant="destructive" 
                      onClick={() => {
                        handleCompletionToggle(false);
                        setDialogOpen(false);
                      }}
                      disabled={isLoading}
                    >
                      Desmarcar
                    </Button>
                  )}
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </div>
  );
}; 