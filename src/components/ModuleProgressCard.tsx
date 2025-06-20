import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, ChevronDown, ChevronUp, File } from 'lucide-react';
import { ExerciseCompletion } from './ExerciseCompletion';
import { ModuleProgress, ModuleExercise } from '@/types/progress';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

interface ModuleProgressCardProps {
  moduleProgress: ModuleProgress;
  patientId: string;
  onExerciseCompletionChange: (exerciseId: number, completed: boolean, notes?: string) => void;
  expanded?: boolean;
  onExpandToggle?: () => void;
}

export const ModuleProgressCard: React.FC<ModuleProgressCardProps> = ({
  moduleProgress,
  patientId,
  onExerciseCompletionChange,
  expanded = false,
  onExpandToggle
}) => {
  const getFileType = (url: string): string => {
    const extension = url.split('.').pop()?.toLowerCase() || '';
    if (['pdf'].includes(extension)) return 'PDF';
    if (['mp3', 'wav', 'm4a'].includes(extension)) return 'Audio';
    if (['mp4', 'avi', 'mov'].includes(extension)) return 'Video';
    if (['doc', 'docx'].includes(extension)) return 'Word';
    if (['jpg', 'jpeg', 'png', 'gif'].includes(extension)) return 'Imagen';
    return 'Archivo';
  };

  const getCategoryColor = (categoria?: string): string => {
    if (!categoria) return 'bg-gray-100 text-gray-800';
    switch (categoria.toLowerCase()) {
      case 'meditación':
      case 'meditacion':
        return 'bg-purple-100 text-purple-800';
      case 'respiración':
      case 'respiracion':
        return 'bg-blue-100 text-blue-800';
      case 'mindfulness':
        return 'bg-green-100 text-green-800';
      case 'relajación':
      case 'relajacion':
        return 'bg-indigo-100 text-indigo-800';
      case 'ejercicio':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const assignedExercises = moduleProgress.ejercicios?.filter(ex => ex.asignado) || [];
  const progressColor = moduleProgress.porcentaje_progreso === 100 ? 'bg-green-500' : 'bg-blue-500';

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-primary" />
            <span>{moduleProgress.modulo_titulo}</span>
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono">
              {moduleProgress.ejercicios_completados}/{assignedExercises.length}
            </Badge>
            {onExpandToggle && (
              <Button variant="ghost" size="sm" onClick={onExpandToggle}>
                {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            )}
          </div>
        </div>
        
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              Progreso del módulo
            </span>
            <span className="font-medium">
              {moduleProgress.porcentaje_progreso.toFixed(0)}%
            </span>
          </div>
          <Progress 
            value={moduleProgress.porcentaje_progreso} 
            className="h-2"
          />
          <p className="text-xs text-muted-foreground">
            {moduleProgress.ejercicios_completados} de {assignedExercises.length} ejercicios completados
          </p>
        </div>
      </CardHeader>

      {onExpandToggle ? (
        <Collapsible open={expanded}>
          <CollapsibleContent>
            <CardContent className="pt-0">
              <ExerciseList 
                exercises={assignedExercises}
                patientId={patientId}
                onCompletionChange={onExerciseCompletionChange}
                getCategoryColor={getCategoryColor}
                getFileType={getFileType}
              />
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      ) : (
        <CardContent className="pt-0">
          <ExerciseList 
            exercises={assignedExercises}
            patientId={patientId}
            onCompletionChange={onExerciseCompletionChange}
            getCategoryColor={getCategoryColor}
            getFileType={getFileType}
          />
        </CardContent>
      )}
    </Card>
  );
};

interface ExerciseListProps {
  exercises: ModuleExercise[];
  patientId: string;
  onCompletionChange: (exerciseId: number, completed: boolean, notes?: string) => void;
  getCategoryColor: (categoria?: string) => string;
  getFileType: (url: string) => string;
}

const ExerciseList: React.FC<ExerciseListProps> = ({
  exercises,
  patientId,
  onCompletionChange,
  getCategoryColor,
  getFileType
}) => {
  if (exercises.length === 0) {
    return (
      <div className="text-center py-4 text-muted-foreground">
        <p>No tienes ejercicios asignados en este módulo</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {exercises.map((exercise, index) => (
        <div
          key={exercise.id}
          className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
            exercise.completado ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
          }`}
        >
          <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-medium">
            {exercise.orden || index + 1}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <h4 className={`font-medium ${exercise.completado ? 'line-through text-muted-foreground' : ''}`}>
                  {exercise.titulo}
                </h4>
                {exercise.descripcion && (
                  <p className="text-sm text-muted-foreground mt-1">
                    {exercise.descripcion}
                  </p>
                )}
                
                <div className="flex items-center gap-2 mt-2">
                  {exercise.categoria && (
                    <Badge 
                      variant="secondary" 
                      className={`${getCategoryColor(exercise.categoria)} text-xs`}
                    >
                      {exercise.categoria}
                    </Badge>
                  )}
                  {exercise.archivo_url && (
                    <Badge variant="outline" className="flex items-center gap-1 text-xs">
                      <File className="h-3 w-3" />
                      {getFileType(exercise.archivo_url)}
                    </Badge>
                  )}
                </div>
              </div>
              
                             <ExerciseCompletion
                 exerciseId={exercise.id}
                 exerciseTitle={exercise.titulo}
                 patientId={patientId}
                 completed={exercise.completado}
                 completionDate={exercise.fecha_completado}
                 completionNotes={exercise.notas_paciente}
                 onCompletionChange={(completed, notes) => onCompletionChange(exercise.id, completed, notes)}
                 showDetails={true}
               />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}; 