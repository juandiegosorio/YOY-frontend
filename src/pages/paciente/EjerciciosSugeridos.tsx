import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dumbbell, File, Calendar, Download, ExternalLink, BookOpen, FolderOpen } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import { apiGet } from "@/lib/api"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface PatientExercise {
  id: number;
  titulo: string;
  descripcion?: string;
  categoria?: string;
  archivo_url?: string;
  fecha_creacion: string;
  asignado_en: string;
}

interface PatientModule {
  id: number;
  titulo: string;
  descripcion?: string;
  fecha_creacion: string;
  asignado_en: string;
  ejercicios_count: number;
}

export default function EjerciciosSugeridos() {
  const [exercises, setExercises] = useState<PatientExercise[]>([]);
  const [modules, setModules] = useState<PatientModule[]>([]);
  const [loadingExercises, setLoadingExercises] = useState(true);
  const [loadingModules, setLoadingModules] = useState(true);
  const [exerciseError, setExerciseError] = useState<string | null>(null);
  const [moduleError, setModuleError] = useState<string | null>(null);

  useEffect(() => {
    const fetchExercises = async () => {
      try {
        setLoadingExercises(true);
        const exercisesData = await apiGet<PatientExercise[]>('/ejercicios/paciente/mis-ejercicios');
        setExercises(exercisesData);
        setExerciseError(null);
      } catch (err) {
        console.error('Error fetching exercises:', err);
        setExerciseError('Error al cargar los ejercicios');
      } finally {
        setLoadingExercises(false);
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

    fetchExercises();
    fetchModules();
  }, []);

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getFileExtension = (url: string): string => {
    return url.split('.').pop()?.toLowerCase() || '';
  };

  const getFileType = (url: string): string => {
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

  const renderExercises = () => {
    if (loadingExercises) {
      return renderExercisesSkeleton();
    }

    if (exerciseError) {
      return (
        <Alert variant="destructive">
          <AlertDescription>{exerciseError}</AlertDescription>
        </Alert>
      );
    }

    if (exercises.length === 0) {
      return (
        <Card>
          <CardContent className="py-8 text-center">
            <Dumbbell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">
              No tienes ejercicios asignados aún
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Tu terapeuta te asignará ejercicios personalizados en próximas sesiones
            </p>
          </CardContent>
        </Card>
      );
    }

  return (
      <ScrollArea className="h-[calc(100vh-280px)]">
        <div className="grid gap-4">
          {exercises.map((exercise) => (
            <Dialog key={exercise.id}>
              <DialogTrigger asChild>
                <Card className="cursor-pointer hover:bg-gray-50 transition-colors">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Dumbbell className="h-5 w-5 text-primary" />
                        <span className="text-lg">{exercise.titulo}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {exercise.categoria && (
                          <Badge 
                            variant="secondary" 
                            className={getCategoryColor(exercise.categoria)}
                          >
                            {exercise.categoria}
                          </Badge>
                        )}
                        {exercise.archivo_url && (
                          <Badge variant="outline" className="flex items-center gap-1">
                            <File className="h-3 w-3" />
                            {getFileType(exercise.archivo_url)}
                          </Badge>
                        )}
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {exercise.descripcion && (
                        <p className="text-gray-600 line-clamp-2">
                          {exercise.descripcion}
                        </p>
                      )}
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            <span>Asignado: {formatDate(exercise.asignado_en)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    <Dumbbell className="h-6 w-6 text-primary" />
                    <span>{exercise.titulo}</span>
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-6">
                  {/* Exercise Info */}
                <div className="space-y-4">
                    {exercise.categoria && (
                      <div>
                        <h4 className="font-medium text-sm text-muted-foreground mb-2">
                          Categoría:
                        </h4>
                        <Badge 
                          variant="secondary" 
                          className={getCategoryColor(exercise.categoria)}
                        >
                          {exercise.categoria}
                        </Badge>
                      </div>
                    )}

                    {exercise.descripcion && (
                      <div>
                        <h4 className="font-medium text-sm text-muted-foreground mb-2">
                          Descripción:
                        </h4>
                        <p className="text-gray-700 leading-relaxed">
                          {exercise.descripcion}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <h4 className="font-medium text-muted-foreground mb-1">
                          Fecha de Asignación:
                        </h4>
                        <p>{formatDate(exercise.asignado_en)}</p>
                      </div>
                      <div>
                        <h4 className="font-medium text-muted-foreground mb-1">
                          Fecha de Creación:
                        </h4>
                        <p>{formatDate(exercise.fecha_creacion)}</p>
                      </div>
                    </div>
                  </div>

                  {/* File Section */}
                  {exercise.archivo_url && (
                    <div className="border rounded-lg p-4 bg-gray-50">
                      <h4 className="font-medium mb-3 flex items-center gap-2">
                    <File className="h-4 w-4" />
                        Material del Ejercicio
                      </h4>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Badge variant="outline">
                            {getFileType(exercise.archivo_url)}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {exercise.archivo_url.split('/').pop()?.split('?')[0] || 'archivo'}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.open(exercise.archivo_url, '_blank')}
                          >
                            <ExternalLink className="h-4 w-4 mr-1" />
                            Ver
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => {
                              const link = document.createElement('a');
                              link.href = exercise.archivo_url!;
                              link.download = exercise.titulo;
                              link.click();
                            }}
                          >
                            <Download className="h-4 w-4 mr-1" />
                            Descargar
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}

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
                  {!exercise.archivo_url && (
                    <div className="text-center py-4 text-muted-foreground">
                      <File className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">
                        No hay archivos adjuntos para este ejercicio
                      </p>
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          ))}
        </div>
      </ScrollArea>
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
      <ScrollArea className="h-[calc(100vh-280px)]">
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
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    <BookOpen className="h-6 w-6 text-primary" />
                    <span>{module.titulo}</span>
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-6">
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

                  {/* Module Content */}
                  <div className="border rounded-lg p-4 bg-green-50">
                    <h4 className="font-medium mb-3 flex items-center gap-2">
                      <FolderOpen className="h-4 w-4" />
                      Contenido del Módulo
                    </h4>
                    <div className="space-y-2">
                      <p className="text-sm text-green-800">
                        Este módulo contiene {module.ejercicios_count} ejercicio{module.ejercicios_count !== 1 ? 's' : ''} organizados temáticamente.
                      </p>
                      <p className="text-sm text-green-700">
                        Los ejercicios individuales de este módulo aparecen también en la pestaña "Ejercicios" para fácil acceso.
                      </p>
                    </div>
                  </div>

                  {/* Instructions */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-medium text-blue-900 mb-2">
                      📚 Cómo usar este módulo
                    </h4>
                    <ul className="text-sm text-blue-800 space-y-1">
                      <li>• Los módulos organizan ejercicios por temas o objetivos</li>
                      <li>• Puedes acceder a cada ejercicio individual desde la pestaña "Ejercicios"</li>
                      <li>• Sigue la secuencia recomendada por tu terapeuta</li>
                      <li>• Completa todos los ejercicios del módulo para máximo beneficio</li>
                    </ul>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          ))}
        </div>
      </ScrollArea>
    );
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Ejercicios y Módulos</h1>
        <p className="text-muted-foreground mt-2">
          Accede a todos los ejercicios y módulos que tu terapeuta te ha asignado
        </p>
      </div>

      <Tabs defaultValue="exercises" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="exercises" className="flex items-center gap-2">
            <Dumbbell className="h-4 w-4" />
            Ejercicios ({exercises.length})
          </TabsTrigger>
          <TabsTrigger value="modules" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Módulos ({modules.length})
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="exercises" className="mt-6">
          {renderExercises()}
        </TabsContent>
        
        <TabsContent value="modules" className="mt-6">
          {renderModules()}
        </TabsContent>
      </Tabs>
    </div>
  )
}
