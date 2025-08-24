import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dumbbell, File, Calendar, Download, ExternalLink, BookOpen, FolderOpen, TrendingUp, Filter, User, Users } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ExerciseCompletion } from "@/components/ExerciseCompletion"
import { ModuleProgressCard } from "@/components/ModuleProgressCard"
import { Progress } from "@/components/ui/progress"
import { PatientExerciseWithCompletion, ModuleProgress, PatientProgress, UnifiedExercise } from "@/types/progress"
import { getPatientExerciseProgress, getAllModuleProgress, getUnifiedPatientExercises } from "@/lib/progress-api"
import FilePreview from "@/components/FilePreview"
import { apiGet } from "@/lib/api"

interface PatientModule {
  id: number;
  titulo: string;
  descripcion?: string;
  fecha_creacion: string;
  asignado_en: string;
  ejercicios_count: number;
}

type ExerciseFilter = 'all' | 'individual' | 'modules';

export default function EjerciciosSugeridos() {
  const { user } = useAuth();
  const [exercises, setExercises] = useState<PatientExerciseWithCompletion[]>([]);
  const [unifiedExercises, setUnifiedExercises] = useState<UnifiedExercise[]>([]);
  const [exerciseFilter, setExerciseFilter] = useState<ExerciseFilter>('all');
  const [activeTab, setActiveTab] = useState('exercises');
  const [modules, setModules] = useState<PatientModule[]>([]);
  const [patientProgress, setPatientProgress] = useState<PatientProgress | null>(null);
  const [moduleExercises, setModuleExercises] = useState<{[moduleId: number]: PatientExerciseWithCompletion[]}>({});
  const [loadingExercises, setLoadingExercises] = useState(true);
  const [loadingUnifiedExercises, setLoadingUnifiedExercises] = useState(true);
  const [loadingModules, setLoadingModules] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(true);
  const [loadingModuleExercises, setLoadingModuleExercises] = useState<{[moduleId: number]: boolean}>({});
  const [exerciseError, setExerciseError] = useState<string | null>(null);
  const [moduleError, setModuleError] = useState<string | null>(null);
  const [expandedModules, setExpandedModules] = useState<Set<number>>(new Set());
  const [selectedExercise, setSelectedExercise] = useState<PatientExerciseWithCompletion | null>(null);

  const fetchExercises = async () => {
    try {
      setLoadingExercises(true);
      if (!user?.id) return;
      
      const exercisesData = await getPatientExerciseProgress(user.id);
      setExercises(exercisesData);
      setExerciseError(null);
    } catch (err) {
      console.error('Error fetching exercises:', err);
      setExerciseError('Error al cargar los ejercicios');
    } finally {
      setLoadingExercises(false);
    }
  };

  const fetchUnifiedExercises = async () => {
    try {
      setLoadingUnifiedExercises(true);
      if (!user?.id) {
        return;
      }
      
      const unifiedData = await getUnifiedPatientExercises(user.id);
      
      setUnifiedExercises(unifiedData);
      setExerciseError(null);
    } catch (err) {
      console.error('Error in fetchUnifiedExercises:', err);
      setExerciseError('Error al cargar los ejercicios');
    } finally {
      setLoadingUnifiedExercises(false);
    }
  };

  const fetchPatientProgress = async () => {
    try {
      setLoadingProgress(true);
      if (!user?.id) return;
      
      const progressData = await getAllModuleProgress(user.id);
      setPatientProgress(progressData);
    } catch (err) {
      console.error('Error fetching patient progress:', err);
    } finally {
      setLoadingProgress(false);
    }
  };

  const fetchModules = async () => {
    try {
      setLoadingModules(true);
      const modulesData = await apiGet<PatientModule[]>('/modulos/paciente/mis-modulos');
      setModules(modulesData);
      setModuleError(null);
    } catch (err) {
      console.error('Error fetching modules:', err);
      setModuleError('Error al cargar los módulos');
    } finally {
      setLoadingModules(false);
    }
  };

  const fetchModuleExercises = async (moduleId: number) => {
    if (moduleExercises[moduleId] || loadingModuleExercises[moduleId]) {
      return; // Already loaded or loading
    }

    try {
      setLoadingModuleExercises(prev => ({ ...prev, [moduleId]: true }));
      if (!user?.id) return;
      
      // Get exercises for this specific module
      const exercisesData = await apiGet<PatientExerciseWithCompletion[]>(`/paciente-ejercicios/modulos/${moduleId}/ejercicios`);
      setModuleExercises(prev => ({ ...prev, [moduleId]: exercisesData }));
    } catch (err) {
      console.error(`Error fetching exercises for module ${moduleId}:`, err);
    } finally {
      setLoadingModuleExercises(prev => ({ ...prev, [moduleId]: false }));
    }
  };

  useEffect(() => {
    fetchExercises();
    fetchUnifiedExercises();
    fetchModules();
    fetchPatientProgress();
  }, [user?.id]);

  const handleExerciseCompletionChange = (exerciseId: number, completed: boolean, notes?: string) => {
    const updateUnifiedExercise = (exercise: UnifiedExercise) => 
      exercise.id === exerciseId 
        ? { 
            ...exercise, 
            completado: completed,
            fecha_completado: completed ? new Date().toISOString() : undefined,
            notas_paciente: completed ? notes : undefined
          }
        : exercise;

    // Update unified exercises list (this is what the UI displays)
    setUnifiedExercises(prev => prev.map(updateUnifiedExercise));
    
    // Also update other states for consistency
    setExercises(prev => prev.map(exercise => 
      exercise.id === exerciseId 
        ? { ...exercise, completado: completed, fecha_completado: completed ? new Date().toISOString() : undefined, notas_paciente: completed ? notes : undefined }
        : exercise
    ));
    
    // Update module exercises if loaded
    setModuleExercises(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(moduleId => {
        updated[Number(moduleId)] = updated[Number(moduleId)].map(exercise =>
          exercise.id === exerciseId 
            ? { ...exercise, completado: completed, fecha_completado: completed ? new Date().toISOString() : undefined, notas_paciente: completed ? notes : undefined }
            : exercise
        );
      });
      return updated;
    });
    
    // UPDATE SELECTED EXERCISE - ADD THIS:
    if (selectedExercise && selectedExercise.id === exerciseId) {
      setSelectedExercise({
        ...selectedExercise,
        completado: completed,
        fecha_completado: completed ? new Date().toISOString() : undefined,
        notas_paciente: completed ? notes : undefined
      });
    }
    
    // Refresh the module progress
    if (user?.id) {
      fetchPatientProgress();
    }
  };

  const toggleModuleExpanded = (moduleId: number) => {
    setExpandedModules(prev => {
      const newSet = new Set(prev);
      if (newSet.has(moduleId)) {
        newSet.delete(moduleId);
      } else {
        newSet.add(moduleId);
      }
      return newSet;
    });
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getFileExtension = (url?: string): string => {
    if (!url || typeof url !== 'string') return '';
    return url.split('.').pop()?.toLowerCase() || '';
  };

  const getFileType = (url?: string): string => {
    if (!url || typeof url !== 'string') return 'Archivo';
    const extension = getFileExtension(url);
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

  const renderExercisesSkeleton = () => (
    <div className="grid gap-4">
      {[...Array(3)].map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-20" />
            </div>
          </CardHeader>
          <CardContent>
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-3/4 mb-2" />
            <Skeleton className="h-4 w-1/2" />
          </CardContent>
        </Card>
      ))}
    </div>
  );

  const filterUnifiedExercises = (exercises: UnifiedExercise[]) => {
    switch (exerciseFilter) {
      case 'individual':
        return exercises.filter(ex => ex.source === 'individual');
      case 'modules':
        return exercises.filter(ex => ex.source === 'module');
      default:
        return exercises;
    }
  };

  const renderExercises = () => {
    if (loadingUnifiedExercises) {
      return renderExercisesSkeleton();
    }

    if (exerciseError) {
      return (
        <Alert variant="destructive">
          <AlertDescription>{exerciseError}</AlertDescription>
        </Alert>
      );
    }

    const filteredExercises = filterUnifiedExercises(unifiedExercises);

    return (
      <div className="space-y-4">
        {/* Filter Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs sm:text-sm font-medium text-muted-foreground">Filtrar:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={exerciseFilter === 'all' ? 'default' : 'outline'}
              onClick={() => setExerciseFilter('all')}
              className="text-xs flex-shrink-0"
            >
              <span className="hidden sm:inline">Todos ({unifiedExercises.length})</span>
              <span className="sm:hidden">Todos</span>
            </Button>
            <Button
              size="sm"
              variant={exerciseFilter === 'individual' ? 'default' : 'outline'}
              onClick={() => setExerciseFilter('individual')}
              className="text-xs flex items-center gap-1 flex-shrink-0"
            >
              <User className="h-3 w-3" />
              <span className="hidden sm:inline">Individual ({unifiedExercises.filter(ex => ex.source === 'individual').length})</span>
              <span className="sm:hidden">Indiv.</span>
            </Button>
            <Button
              size="sm"
              variant={exerciseFilter === 'modules' ? 'default' : 'outline'}
              onClick={() => setExerciseFilter('modules')}
              className="text-xs flex items-center gap-1 flex-shrink-0"
            >
              <Users className="h-3 w-3" />
              <span className="hidden sm:inline">Módulos ({unifiedExercises.filter(ex => ex.source === 'module').length})</span>
              <span className="sm:hidden">Mód.</span>
            </Button>
          </div>
        </div>

        {filteredExercises.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center">
              <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {exerciseFilter === 'all' ? 'No tienes ejercicios asignados' : 
                 exerciseFilter === 'individual' ? 'No tienes ejercicios individuales' :
                 'No tienes ejercicios de módulos'}
              </h3>
              <p className="text-muted-foreground mb-4">
                {exerciseFilter === 'all' ? 'Tu terapeuta aún no te ha asignado ejercicios' :
                 exerciseFilter === 'individual' ? 'No hay ejercicios asignados individualmente' :
                 'No hay ejercicios de módulos asignados'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
              {filteredExercises.map((exercise) => (
                <Card key={exercise.id} className="hover:bg-gray-50/50 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3 flex-1">
                        {user?.id && (
                          <ExerciseCompletion
                            exerciseId={exercise.id}
                            exerciseTitle={exercise.titulo}
                            patientId={user.id}
                            completed={exercise.completado}
                            completionDate={exercise.fecha_completado}
                            completionNotes={exercise.notas_paciente}
                            onCompletionChange={(completed, notes) => handleExerciseCompletionChange(exercise.id, completed, notes)}
                            showDetails={false}
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <button
                            onClick={() => setSelectedExercise(exercise as PatientExerciseWithCompletion)}
                            className="text-left w-full hover:text-primary transition-colors"
                          >
                            <h3 className={`font-semibold ${exercise.completado ? 'line-through text-muted-foreground' : ''}`}>
                              {exercise.titulo}
                            </h3>
                            {exercise.descripcion && (
                              <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                                {exercise.descripcion}
                              </p>
                            )}
                          </button>
                          
                          <div className="flex items-center gap-2 mt-2">
                            {/* Source Badge */}
                            <Badge variant="outline" className={exercise.source === 'individual' ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-green-200 bg-green-50 text-green-700'}>
                              {exercise.source === 'individual' ? (
                                <>
                                  <User className="h-3 w-3 mr-1" />
                                  Individual
                                </>
                              ) : (
                                <>
                                  <Users className="h-3 w-3 mr-1" />
                                  {exercise.moduleName}
                                </>
                              )}
                            </Badge>

                            {exercise.categoria && (
                              <Badge 
                                variant="secondary" 
                                className={`${getCategoryColor(exercise.categoria)} text-xs`}
                              >
                                {exercise.categoria}
                              </Badge>
                            )}
                            
                            {exercise.archivo_url && (
                              <Badge variant="outline" className="text-xs">
                                <File className="h-3 w-3 mr-1" />
                                {getFileType(exercise.archivo_url)}
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-center justify-between text-xs text-muted-foreground mt-2">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              <span>Asignado: {formatDate(exercise.asignado_en)}</span>
                            </div>
                            {exercise.source === 'module' && exercise.moduleId && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-auto p-1 text-xs text-primary hover:text-primary-foreground"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  // Switch to modules tab and expand the module
                                  setExpandedModules(prev => new Set([...prev, exercise.moduleId!]));
                                  setActiveTab('modules');
                                }}
                              >
                                <ExternalLink className="h-3 w-3 mr-1" />
                                Ver módulo
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
        )}
      </div>
    );
  };

  const renderModules = () => {
    if (loadingModules) {
      return renderExercisesSkeleton();
    }

    if (moduleError) {
      return (
        <Alert variant="destructive">
          <AlertDescription>{moduleError}</AlertDescription>
        </Alert>
      );
    }

    if (modules.length === 0) {
      return (
        <Card>
          <CardContent className="py-8 text-center">
            <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">
              No tienes módulos asignados aún
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Tu terapeuta te asignará módulos de ejercicios organizados por temas
            </p>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="grid gap-4">
          {modules.map((module) => (
            <Dialog key={module.id}>
              <DialogTrigger asChild>
                <Card className="cursor-pointer hover:bg-gray-50 transition-colors">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <BookOpen className="h-5 w-5 text-primary" />
                        <span className="text-lg">{module.titulo}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="flex items-center gap-1">
                          <FolderOpen className="h-3 w-3" />
                          {module.ejercicios_count} ejercicios
                        </Badge>
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {module.descripcion && (
                        <p className="text-gray-600 line-clamp-2">
                          {module.descripcion}
                        </p>
                      )}
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            <span>Asignado: {formatDate(module.asignado_en)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </DialogTrigger>
              <DialogContent className="w-[95vw] sm:w-[90vw] md:w-[85vw] lg:w-[80vw] xl:max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    <BookOpen className="h-6 w-6 text-primary" />
                    <span>{module.titulo}</span>
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-6 overflow-y-auto max-h-[75vh] pr-2">
                  {/* Module Info */}
                  <div className="space-y-4">
                    {module.descripcion && (
                      <div>
                        <h4 className="font-medium text-sm text-muted-foreground mb-2">
                          Descripción del Módulo:
                        </h4>
                        <p className="text-gray-700 leading-relaxed">
                          {module.descripcion}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <h4 className="font-medium text-muted-foreground mb-1">
                          Fecha de Asignación:
                        </h4>
                        <p>{formatDate(module.asignado_en)}</p>
                      </div>
                      <div>
                        <h4 className="font-medium text-muted-foreground mb-1">
                          Ejercicios Incluidos:
                        </h4>
                        <p>{module.ejercicios_count} ejercicios</p>
                      </div>
                    </div>
                  </div>

                  {/* Module Exercises */}
                  <div className="border rounded-lg p-4 bg-gray-50">
                    <h4 className="font-medium mb-4 flex items-center gap-2">
                      <Dumbbell className="h-4 w-4" />
                      Ejercicios del Módulo
                    </h4>
                    
                    {loadingModuleExercises[module.id] ? (
                      <div className="space-y-3">
                        {[...Array(3)].map((_, i) => (
                          <div key={i} className="flex items-center space-x-3 p-3 bg-white rounded border">
                            <Skeleton className="h-4 w-4 rounded" />
                            <Skeleton className="h-5 w-48" />
                            <Skeleton className="h-4 w-20 ml-auto" />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {(moduleExercises[module.id] || []).map((exercise) => (
                          <div key={exercise.id} className="flex items-center justify-between p-3 bg-white rounded border hover:bg-gray-50">
                            <div className="flex items-center space-x-3 flex-1">
                              {user?.id && (
                                                                 <ExerciseCompletion
                                   exerciseId={exercise.id}
                                   exerciseTitle={exercise.titulo}
                                   patientId={user.id}
                                   completed={exercise.completado}
                                   completionDate={exercise.fecha_completado}
                                   completionNotes={exercise.notas_paciente}
                                   onCompletionChange={(completed, notes) => handleExerciseCompletionChange(exercise.id, completed, notes)}
                                   showDetails={false}
                                 />
                              )}
                              <div className="flex-1 min-w-0">
                                <button
                                  onClick={() => setSelectedExercise(exercise)}
                                  className="text-left w-full hover:text-primary transition-colors"
                                >
                                  <h5 className={`font-medium ${exercise.completado ? 'line-through text-muted-foreground' : ''}`}>
                                    {exercise.titulo}
                                  </h5>
                                  {exercise.descripcion && (
                                    <p className="text-sm text-muted-foreground line-clamp-1 mt-1">
                                      {exercise.descripcion}
                                    </p>
                                  )}
                                </button>
                              </div>
                              <div className="flex items-center gap-2">
                                {exercise.categoria && (
                                  <Badge 
                                    variant="secondary" 
                                    className={`${getCategoryColor(exercise.categoria)} text-xs`}
                                  >
                                    {exercise.categoria}
                                  </Badge>
                                )}
                                {exercise.archivo_url && (
                                  <Badge variant="outline" className="text-xs">
                                    <File className="h-3 w-3 mr-1" />
                                    {getFileType(exercise.archivo_url)}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                        
                        {moduleExercises[module.id] && moduleExercises[module.id].length === 0 && (
                          <div className="text-center py-6 text-muted-foreground">
                            <Dumbbell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No hay ejercicios en este módulo</p>
                          </div>
                        )}

                        {!moduleExercises[module.id] && (
                          <div className="text-center py-4">
                            <Button 
                              variant="outline" 
                              onClick={() => fetchModuleExercises(module.id)}
                            >
                              Cargar ejercicios
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Instructions */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-medium text-blue-900 mb-2">
                      📚 Cómo usar este módulo
                    </h4>
                    <ul className="text-sm text-blue-800 space-y-1">
                      <li>• Marca los ejercicios como completados usando las casillas de verificación</li>
                      <li>• Haz clic en el nombre de cualquier ejercicio para ver sus detalles</li>
                      <li>• Sigue la secuencia recomendada por tu terapeuta</li>
                      <li>• Puedes agregar notas personales al completar cada ejercicio</li>
                    </ul>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          ))}
        </div>
    );
  };

  const renderModuleProgress = () => {
    if (loadingProgress) {
      return renderExercisesSkeleton();
    }

    if (!patientProgress || patientProgress.modulos_progreso.length === 0) {
      return (
        <Card>
          <CardContent className="py-8 text-center">
            <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">
              No tienes módulos con progreso disponible
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Tu terapeuta te asignará módulos de ejercicios organizados por temas
            </p>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="space-y-6">
        {patientProgress.modulos_progreso.map((moduleProgress) => (
          <ModuleProgressCard
            key={moduleProgress.modulo_id}
            moduleProgress={moduleProgress}
            patientId={user?.id || ''}
            onExerciseCompletionChange={handleExerciseCompletionChange}
            expanded={expandedModules.has(moduleProgress.modulo_id)}
            onExpandToggle={() => toggleModuleExpanded(moduleProgress.modulo_id)}
          />
        ))}
      </div>
    );
  };

  const renderProgressOverview = () => {
    if (loadingUnifiedExercises) {
      return renderExercisesSkeleton();
    }

    if (unifiedExercises.length === 0) {
      return (
        <Card>
          <CardContent className="py-8 text-center">
            <TrendingUp className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">
              No tienes ejercicios asignados aún
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Tu terapeuta te asignará ejercicios para empezar a hacer seguimiento de tu progreso
            </p>
          </CardContent>
        </Card>
      );
    }

    // Calculate real metrics from unified exercises
    const completedExercises = unifiedExercises.filter(ex => ex.completado);
    const totalExercises = unifiedExercises.length;
    const completionPercentage = totalExercises > 0 ? (completedExercises.length / totalExercises) * 100 : 0;

    // Get recent completions from unified exercises
    const recentCompletions = completedExercises
      .filter(ex => ex.fecha_completado)
      .sort((a, b) => new Date(b.fecha_completado!).getTime() - new Date(a.fecha_completado!).getTime())
      .slice(0, 5);

    // Calculate progress by source (individual vs modules)
    const individualExercises = unifiedExercises.filter(ex => ex.source === 'individual');
    const moduleExercises = unifiedExercises.filter(ex => ex.source === 'module');
    const completedIndividual = individualExercises.filter(ex => ex.completado).length;
    const completedModule = moduleExercises.filter(ex => ex.completado).length;

    // Calculate progress by module
    const moduleProgressMap = new Map<number, {
      moduleId: number;
      moduleName: string;
      total: number;
      completed: number;
      exercises: UnifiedExercise[];
    }>();

    moduleExercises.forEach(exercise => {
      if (exercise.moduleId && exercise.moduleName) {
        if (!moduleProgressMap.has(exercise.moduleId)) {
          moduleProgressMap.set(exercise.moduleId, {
            moduleId: exercise.moduleId,
            moduleName: exercise.moduleName,
            total: 0,
            completed: 0,
            exercises: []
          });
        }
        const moduleData = moduleProgressMap.get(exercise.moduleId)!;
        moduleData.total++;
        moduleData.exercises.push(exercise);
        if (exercise.completado) {
          moduleData.completed++;
        }
      }
    });

    const moduleProgressList = Array.from(moduleProgressMap.values());

    return (
      <div className="space-y-6">
          {/* Overall Progress Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <TrendingUp className="h-5 w-5 text-primary" />
                Resumen General de Progreso
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">{completedExercises.length}</div>
                  <div className="text-sm text-muted-foreground">Ejercicios Completados</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{totalExercises}</div>
                  <div className="text-sm text-muted-foreground">Ejercicios Asignados</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{completionPercentage.toFixed(0)}%</div>
                  <div className="text-sm text-muted-foreground">Progreso Total</div>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Progreso general</span>
                  <span className="font-medium">{completionPercentage.toFixed(1)}%</span>
                </div>
                <Progress value={completionPercentage} className="h-3" />
              </div>
            </CardContent>
          </Card>

          {/* Progress by Source */}
          <Card>
            <CardHeader>
              <CardTitle>Progreso por Fuente</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <div>
                      <h4 className="font-medium">Ejercicios Individuales</h4>
                      <p className="text-sm text-muted-foreground">
                        {completedIndividual}/{individualExercises.length} completados
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-blue-600">
                      {individualExercises.length > 0 ? ((completedIndividual / individualExercises.length) * 100).toFixed(0) : 0}%
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <div>
                      <h4 className="font-medium">Ejercicios de Módulos</h4>
                      <p className="text-sm text-muted-foreground">
                        {completedModule}/{moduleExercises.length} completados
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-green-600">
                      {moduleExercises.length > 0 ? ((completedModule / moduleExercises.length) * 100).toFixed(0) : 0}%
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Module Progress Summary */}
          {moduleProgressList.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Progreso por Módulo</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {moduleProgressList.map((moduleProgress) => {
                    const percentage = moduleProgress.total > 0 ? (moduleProgress.completed / moduleProgress.total) * 100 : 0;
                    return (
                      <div key={moduleProgress.moduleId} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <h4 className="font-medium">{moduleProgress.moduleName}</h4>
                          <div className="flex items-center gap-4 mt-1">
                            <span className="text-sm text-muted-foreground">
                              {moduleProgress.completed}/{moduleProgress.total} ejercicios
                            </span>
                            <Progress value={percentage} className="flex-1 max-w-[200px]" />
                            <span className="text-sm font-medium">{percentage.toFixed(0)}%</span>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setExpandedModules(prev => new Set([...prev, moduleProgress.moduleId]));
                            setActiveTab('modules');
                          }}
                          className="ml-2"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Category Progress */}
          {unifiedExercises.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Progreso por Categoría</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {(() => {
                    const categoryMap = new Map<string, { total: number; completed: number }>();
                    unifiedExercises.forEach(exercise => {
                      const category = exercise.categoria || 'Sin categoría';
                      if (!categoryMap.has(category)) {
                        categoryMap.set(category, { total: 0, completed: 0 });
                      }
                      const categoryData = categoryMap.get(category)!;
                      categoryData.total++;
                      if (exercise.completado) {
                        categoryData.completed++;
                      }
                    });
                    
                    return Array.from(categoryMap.entries()).map(([category, data]) => {
                      const percentage = data.total > 0 ? (data.completed / data.total) * 100 : 0;
                      return (
                        <div key={category} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3">
                            <Badge variant="secondary" className={getCategoryColor(category)}>
                              {category}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {data.completed}/{data.total} ejercicios
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Progress value={percentage} className="w-24" />
                            <span className="text-sm font-medium min-w-[3rem] text-right">{percentage.toFixed(0)}%</span>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Completions */}
          {recentCompletions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Ejercicios Completados Recientemente</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentCompletions.map((exercise) => (
                    <div key={exercise.id} className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <div className="flex-1">
                          <h4 className="font-medium">{exercise.titulo}</h4>
                          <div className="flex items-center gap-2 mt-1">
                            {/* Source Badge */}
                            <Badge variant="outline" className={exercise.source === 'individual' ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-green-200 bg-green-50 text-green-700'}>
                              {exercise.source === 'individual' ? (
                                <>
                                  <User className="h-3 w-3 mr-1" />
                                  Individual
                                </>
                              ) : (
                                <>
                                  <Users className="h-3 w-3 mr-1" />
                                  {exercise.moduleName}
                                </>
                              )}
                            </Badge>
                            {exercise.categoria && (
                              <Badge variant="secondary" className={`${getCategoryColor(exercise.categoria)} text-xs`}>
                                {exercise.categoria}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {exercise.fecha_completado && formatDate(exercise.fecha_completado)}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
    );
  };

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold">Ejercicios y Módulos</h1>
        <p className="text-muted-foreground mt-2 text-sm sm:text-base">
          Accede a todos los ejercicios y módulos que tu terapeuta te ha asignado
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="exercises" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
            <Dumbbell className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Ejercicios</span>
            <span className="sm:hidden">Ejerc.</span>
            <span className="hidden sm:inline">({unifiedExercises.length})</span>
          </TabsTrigger>
          <TabsTrigger value="modules" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
            <BookOpen className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Módulos</span>
            <span className="sm:hidden">Mód.</span>
            <span className="hidden sm:inline">({modules.length})</span>
          </TabsTrigger>
          <TabsTrigger value="progress" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
            <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Mi Progreso</span>
            <span className="sm:hidden">Prog.</span>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="exercises" className="mt-6">
          {renderExercises()}
        </TabsContent>
        
        <TabsContent value="modules" className="mt-6">
          {renderModules()}
        </TabsContent>
        
        <TabsContent value="progress" className="mt-6">
          {renderProgressOverview()}
        </TabsContent>
      </Tabs>

      {/* Exercise Detail Dialog */}
      <Dialog open={!!selectedExercise} onOpenChange={(open) => !open && setSelectedExercise(null)}>
        {selectedExercise && (
          <DialogContent className="w-[95vw] sm:w-[90vw] md:w-[85vw] lg:w-[80vw] xl:max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3">
                <Dumbbell className="h-6 w-6 text-primary" />
                <span>{selectedExercise.titulo}</span>
                {selectedExercise.completado && (
                  <Badge variant="default" className="bg-green-600">
                    Completado
                  </Badge>
                )}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-6">
              {/* Exercise Info */}
              <div className="space-y-4">
                {selectedExercise.categoria && (
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-2">
                      Categoría:
                    </h4>
                    <Badge 
                      variant="secondary" 
                      className={getCategoryColor(selectedExercise.categoria)}
                    >
                      {selectedExercise.categoria}
                    </Badge>
                  </div>
                )}

                {selectedExercise.descripcion && (
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-2">
                      Descripción:
                    </h4>
                    <p className="text-gray-700 leading-relaxed">
                      {selectedExercise.descripcion}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <h4 className="font-medium text-muted-foreground mb-1">
                      Fecha de Asignación:
                    </h4>
                    <p>{formatDate(selectedExercise.asignado_en)}</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-muted-foreground mb-1">
                      Fecha de Creación:
                    </h4>
                    <p>{formatDate(selectedExercise.fecha_creacion)}</p>
                  </div>
                </div>
              </div>

              {/* File Section */}
              {selectedExercise.archivo_url && selectedExercise.archivo_url.length > 0 && selectedExercise.archivo_url !== '' && (
                <div className="border rounded-lg p-4 bg-gray-50">
                  <h4 className="font-medium mb-3 flex items-center gap-2">
                    <File className="h-4 w-4" />
                    Material del Ejercicio
                  </h4>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline">
                        {getFileType(selectedExercise.archivo_url)}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {selectedExercise.archivo_url && typeof selectedExercise.archivo_url === 'string' ? selectedExercise.archivo_url.split('/').pop()?.split('?')[0] || 'archivo' : 'archivo'}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={async () => {
                          try {
                            // Handle both string and array cases for archivo_url
                            const fileUrl = Array.isArray(selectedExercise.archivo_url) 
                              ? selectedExercise.archivo_url[0] 
                              : selectedExercise.archivo_url;
                            
                            if (!fileUrl) return;
                            
                            const fileKey = fileUrl.replace('/aws-s3/files/', '');
                            const response = await apiGet(`/aws-s3/files/${fileKey}`) as {
                              download_url: string;
                              file_key: string;
                              expires_in: number;
                            };
                            window.open(response.download_url, '_blank');
                          } catch (error) {
                            console.error('Error getting file URL:', error);
                          }
                        }}
                      >
                        <ExternalLink className="h-4 w-4 mr-1" />
                        Ver Archivo
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Completion Status */}
              <div className="bg-gray-50 border rounded-lg p-4">
                <h4 className="font-medium mb-3">
                  Estado de Completado
                </h4>
                {user?.id && (
                  <ExerciseCompletion
                    key={`${selectedExercise.id}-${selectedExercise.completado}-${selectedExercise.fecha_completado}`}
                    exerciseId={selectedExercise.id}
                    exerciseTitle={selectedExercise.titulo}
                    patientId={user.id}
                    completed={selectedExercise.completado}
                    completionDate={selectedExercise.fecha_completado}
                    completionNotes={selectedExercise.notas_paciente}
                    onCompletionChange={(completed, notes) => handleExerciseCompletionChange(selectedExercise.id, completed, notes)}
                  />
                )}
              </div>

              {/* Instructions */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">
                  💡 Instrucciones Generales
                </h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Realiza este ejercicio en un lugar tranquilo y cómodo</li>
                  <li>• Sigue las instrucciones paso a paso</li>
                  <li>• Si tienes dudas, consulta con tu terapeuta</li>
                  <li>• Practica regularmente para obtener mejores resultados</li>
                </ul>
              </div>

              {/* Empty State for No File */}
              {(!selectedExercise.archivo_url || selectedExercise.archivo_url.length === 0 || selectedExercise.archivo_url === '') && (
                <div className="text-center py-4 text-muted-foreground">
                  <File className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">
                    No hay archivos adjuntos para este ejercicio
                  </p>
                </div>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  )
}
