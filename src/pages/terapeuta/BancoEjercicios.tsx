import { useState, useEffect } from "react";
import { 
  Search, 
  Plus, 
  FileText, 
  Download, 
  Trash2, 
  Upload,
  Users,
  Edit,
  X,
  Check,
  MoreVertical,
  BookOpen,
  Dumbbell
} from "lucide-react";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Exercise {
  id: number;
  titulo: string;
  descripcion: string | null;
  categoria: string | null;
  archivo_url: string | null;
  fecha_creacion: string;
}

interface Module {
  id: number;
  titulo: string;
  descripcion: string | null;
  fecha_creacion: string;
}

interface ModuleExercise {
  modulo_id: number;
  ejercicio_id: number;
  orden: number | null;
}

const categorias = [
  "Ansiedad",
  "Depresión",
  "Mindfulness",
  "Autoestima",
  "Habilidades sociales",
  "Regulación emocional",
  "Trauma",
  "Otra",
];

const BancoEjercicios = () => {
  // State for exercises
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddExerciseOpen, setIsAddExerciseOpen] = useState(false);
  const [isEditExerciseOpen, setIsEditExerciseOpen] = useState(false);
  const [isDeleteExerciseDialogOpen, setIsDeleteExerciseDialogOpen] = useState(false);
  const [exerciseToDelete, setExerciseToDelete] = useState<number | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [isExerciseDetailOpen, setIsExerciseDetailOpen] = useState(false);
  const [newExercise, setNewExercise] = useState({
    titulo: "",
    descripcion: "",
    categoria: "",
    archivo_url: "",
  });

  // State for modules
  const [modules, setModules] = useState<Module[]>([]);
  const [isAddModuleOpen, setIsAddModuleOpen] = useState(false);
  const [isEditModuleOpen, setIsEditModuleOpen] = useState(false);
  const [isDeleteModuleDialogOpen, setIsDeleteModuleDialogOpen] = useState(false);
  const [moduleToDelete, setModuleToDelete] = useState<number | null>(null);
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [isModuleDetailOpen, setIsModuleDetailOpen] = useState(false);
  const [newModule, setNewModule] = useState({
    titulo: "",
    descripcion: "",
  });
  const [selectedExercises, setSelectedExercises] = useState<number[]>([]);
  const [moduleExercises, setModuleExercises] = useState<ModuleExercise[]>([]);

  // Loading states
  const [loadingExercises, setLoadingExercises] = useState(true);
  const [loadingModules, setLoadingModules] = useState(true);

  // Fetch exercises
  useEffect(() => {
    const fetchExercises = async () => {
      try {
        const data = (await apiGet("ejercicios/")) as unknown as Exercise[];
        setExercises(data);
      } catch (error) {
        console.error("Error fetching exercises:", error);
        toast({
          title: "Error",
          description: "No se pudieron cargar los ejercicios. Por favor, intenta de nuevo.",
          variant: "destructive",
        });
      } finally {
        setLoadingExercises(false);
      }
    };

    fetchExercises();
  }, []);

  // Fetch modules
  useEffect(() => {
    const fetchModules = async () => {
      try {
        const data = (await apiGet("modulos/")) as unknown as Module[];
        setModules(data);
      } catch (error) {
        console.error("Error fetching modules:", error);
        toast({
          title: "Error",
          description: "No se pudieron cargar los módulos. Por favor, intenta de nuevo.",
          variant: "destructive",
        });
      } finally {
        setLoadingModules(false);
      }
    };

    fetchModules();
  }, []);

  // Handle exercise operations
  const handleAddExercise = async () => {
    if (!newExercise.titulo) {
      toast({
        title: "Error",
        description: "Por favor, ingresa un título para el ejercicio.",
        variant: "destructive",
      });
      return;
    }

    try {
      const createdExercise = (await apiPost("ejercicios/", newExercise)) as unknown as Exercise;
      setExercises([...exercises, createdExercise]);
      setIsAddExerciseOpen(false);
      setNewExercise({ titulo: "", descripcion: "", categoria: "", archivo_url: "" });

      toast({
        title: "Éxito",
        description: "Ejercicio creado correctamente.",
      });
    } catch (error) {
      console.error("Error creating exercise:", error);
      toast({
        title: "Error",
        description: "No se pudo crear el ejercicio. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  const handleEditExercise = async () => {
    if (!selectedExercise || !selectedExercise.id) return;

    try {
      const updatedExercise = (await apiPut(`ejercicios/${selectedExercise.id}`, newExercise)) as unknown as Exercise;
      setExercises(exercises.map(ex => ex.id === selectedExercise.id ? updatedExercise : ex));
      setIsEditExerciseOpen(false);
      setSelectedExercise(null);

      toast({
        title: "Éxito",
        description: "Ejercicio actualizado correctamente.",
      });
      } catch (error) {
      console.error("Error updating exercise:", error);
      toast({
        title: "Error",
        description: "No se pudo actualizar el ejercicio. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteExercise = async () => {
    if (!exerciseToDelete) return;

    try {
      await apiDelete(`ejercicios/${exerciseToDelete}`);
      setExercises(exercises.filter(ex => ex.id !== exerciseToDelete));
      setIsDeleteExerciseDialogOpen(false);
      setExerciseToDelete(null);

      toast({
        title: "Éxito",
        description: "Ejercicio eliminado correctamente.",
      });
    } catch (error) {
      console.error("Error deleting exercise:", error);
      toast({
        title: "Error",
        description: "No se pudo eliminar el ejercicio. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  // Handle module operations
  const handleAddModule = async () => {
    if (!newModule.titulo) {
      toast({
        title: "Error",
        description: "Por favor, ingresa un título para el módulo.",
        variant: "destructive",
      });
      return;
    }

    try {
      // First create the module
      const createdModule = (await apiPost("modulos/", newModule)) as unknown as Module;
      setModules([...modules, createdModule]);

      // Then create module-exercise relationships
      const moduleExercisePromises = selectedExercises.map(exerciseId =>
        apiPost("modulo-ejercicio/", {
          modulo_id: createdModule.id,
          ejercicio_id: exerciseId,
        })
      );

      await Promise.all(moduleExercisePromises);

      // Update the moduleExercises state
      const newModuleExercises = selectedExercises.map(exerciseId => ({
        modulo_id: createdModule.id,
        ejercicio_id: exerciseId,
        orden: null,
      }));
      setModuleExercises([...moduleExercises, ...newModuleExercises]);

      setIsAddModuleOpen(false);
      setNewModule({ titulo: "", descripcion: "" });
      setSelectedExercises([]);
          
          toast({
        title: "Éxito",
        description: "Módulo creado correctamente con sus ejercicios asignados.",
          });
    } catch (error) {
      console.error("Error creating module:", error);
          toast({
        title: "Error",
        description: "No se pudo crear el módulo. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  const handleEditModule = async () => {
    if (!selectedModule || !selectedModule.id) return;

    try {
      const updatedModule = (await apiPut(`modulos/${selectedModule.id}`, newModule)) as unknown as Module;
      setModules(modules.map(mod => mod.id === selectedModule.id ? updatedModule : mod));
      setIsEditModuleOpen(false);
      setSelectedModule(null);

        toast({
        title: "Éxito",
        description: "Módulo actualizado correctamente.",
        });
    } catch (error) {
      console.error("Error updating module:", error);
      toast({
        title: "Error",
        description: "No se pudo actualizar el módulo. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteModule = async () => {
    if (!moduleToDelete) return;

    try {
      await apiDelete(`modulos/${moduleToDelete}`);
      setModules(modules.filter(mod => mod.id !== moduleToDelete));
      setIsDeleteModuleDialogOpen(false);
      setModuleToDelete(null);
            
            toast({
        title: "Éxito",
        description: "Módulo eliminado correctamente.",
      });
      } catch (error) {
      console.error("Error deleting module:", error);
        toast({
          title: "Error",
        description: "No se pudo eliminar el módulo. Por favor, intenta de nuevo.",
          variant: "destructive",
        });
    }
  };

  // Handle module-exercise relationships
  const handleAddExerciseToModule = async (moduleId: number, exerciseId: number) => {
    try {
      const newModuleExercise = (await apiPost("modulo-ejercicio/", {
        modulo_id: moduleId,
        ejercicio_id: exerciseId,
      })) as unknown as ModuleExercise;
      
      setModuleExercises([...moduleExercises, newModuleExercise]);

      toast({
        title: "Éxito",
        description: "Ejercicio añadido al módulo correctamente.",
      });
    } catch (error) {
      console.error("Error adding exercise to module:", error);
      toast({
        title: "Error",
        description: "No se pudo añadir el ejercicio al módulo. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  const handleRemoveExerciseFromModule = async (moduleId: number, exerciseId: number) => {
    try {
      const response = await fetch(`http://localhost:8000/modulo-ejercicio/${moduleId}/${exerciseId}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to remove exercise from module");

      setModuleExercises(moduleExercises.filter(
        me => !(me.modulo_id === moduleId && me.ejercicio_id === exerciseId)
      ));
      
      toast({
        title: "Éxito",
        description: "Ejercicio removido del módulo correctamente.",
      });
    } catch (error) {
      console.error("Error removing exercise from module:", error);
      toast({
        title: "Error",
        description: "No se pudo remover el ejercicio del módulo. Por favor, intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  // Filter functions
  const filteredExercises = exercises.filter(exercise =>
    exercise.titulo.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (exercise.descripcion && exercise.descripcion.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredModules = modules.filter(module =>
    module.titulo.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (module.descripcion && module.descripcion.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Render functions
  const renderExerciseCard = (exercise: Exercise) => (
    <Card key={exercise.id} className="overflow-hidden">
      <CardHeader className="p-4 bg-therapy-light-cream/30">
        <div className="flex justify-between items-start">
          <div className="flex items-center space-x-4">
            <Dumbbell className="h-6 w-6 text-therapy-green" />
            <div>
              <CardTitle className="text-md">{exercise.titulo}</CardTitle>
              {exercise.categoria && (
                <p className="text-sm text-gray-500">{exercise.categoria}</p>
              )}
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setSelectedExercise(exercise);
                  setNewExercise({
                    titulo: exercise.titulo,
                    descripcion: exercise.descripcion || "",
                    categoria: exercise.categoria || "",
                    archivo_url: exercise.archivo_url || "",
                  });
                  setIsExerciseDetailOpen(true);
                }}
              >
                <FileText className="mr-2 h-4 w-4" />
                <span>Ver detalles</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setSelectedExercise(exercise);
                  setNewExercise({
                    titulo: exercise.titulo,
                    descripcion: exercise.descripcion || "",
                    categoria: exercise.categoria || "",
                    archivo_url: exercise.archivo_url || "",
                  });
                  setIsEditExerciseOpen(true);
                }}
              >
                <Edit className="mr-2 h-4 w-4" />
                <span>Editar</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setExerciseToDelete(exercise.id);
                  setIsDeleteExerciseDialogOpen(true);
                }}
                className="text-red-600"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                <span>Eliminar</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        {exercise.descripcion && (
          <p className="text-sm text-gray-600 mb-2">{exercise.descripcion}</p>
        )}
        {exercise.archivo_url && (
          <a
            href={exercise.archivo_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-therapy-green hover:underline"
          >
            Ver archivo adjunto
          </a>
        )}
      </CardContent>
    </Card>
  );

  const renderModuleCard = (module: Module) => (
    <Card key={module.id} className="overflow-hidden">
      <CardHeader className="p-4 bg-therapy-light-cream/30">
        <div className="flex justify-between items-start">
          <div className="flex items-center space-x-4">
            <BookOpen className="h-6 w-6 text-therapy-green" />
            <div>
              <CardTitle className="text-md">{module.titulo}</CardTitle>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setSelectedModule(module);
                  setIsModuleDetailOpen(true);
                }}
              >
                <FileText className="mr-2 h-4 w-4" />
                <span>Ver detalles</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setSelectedModule(module);
                  setNewModule({
                    titulo: module.titulo,
                    descripcion: module.descripcion || "",
                  });
                  setIsEditModuleOpen(true);
                }}
              >
                <Edit className="mr-2 h-4 w-4" />
                <span>Editar</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setModuleToDelete(module.id);
                  setIsDeleteModuleDialogOpen(true);
                }}
                className="text-red-600"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                <span>Eliminar</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        {module.descripcion && (
          <p className="text-sm text-gray-600">{module.descripcion}</p>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
            <div className="flex justify-between items-center">
              <h1 className="text-2xl font-bold text-therapy-navy">Banco de Ejercicios</h1>
            </div>

            <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <Input
          placeholder="Buscar ejercicios o módulos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 pr-4 py-2"
              />
            </div>

      <Tabs defaultValue="ejercicios" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="ejercicios" className="flex items-center gap-2">
            <Dumbbell className="h-4 w-4" />
            Ejercicios
          </TabsTrigger>
          <TabsTrigger value="modulos" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Módulos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ejercicios" className="mt-4">
          <div className="flex justify-end mb-4">
            <Button onClick={() => setIsAddExerciseOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Nuevo Ejercicio
                            </Button>
                          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredExercises.map(renderExerciseCard)}
            </div>
          {!loadingExercises && filteredExercises.length === 0 && (
            <div className="text-center py-10">
              <p className="text-gray-500">
                {searchQuery
                  ? "No se encontraron ejercicios que coincidan con la búsqueda."
                  : "No hay ejercicios registrados."}
              </p>
          </div>
          )}
        </TabsContent>

        <TabsContent value="modulos" className="mt-4">
          <div className="flex justify-end mb-4">
            <Button onClick={() => setIsAddModuleOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Nuevo Módulo
              </Button>
            </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredModules.map(renderModuleCard)}
            </div>
          {!loadingModules && filteredModules.length === 0 && (
            <div className="text-center py-10">
              <p className="text-gray-500">
                {searchQuery
                  ? "No se encontraron módulos que coincidan con la búsqueda."
                  : "No hay módulos registrados."}
              </p>
                    </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Exercise Detail Dialog */}
      <Dialog open={isExerciseDetailOpen} onOpenChange={setIsExerciseDetailOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{selectedExercise?.titulo}</DialogTitle>
            <DialogDescription>
              {selectedExercise?.categoria && (
                <Badge variant="outline" className="mt-2">
                  {selectedExercise.categoria}
                </Badge>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedExercise?.descripcion && (
            <div>
                <h3 className="text-sm font-semibold mb-2">Descripción</h3>
                <p className="text-sm text-gray-600">{selectedExercise.descripcion}</p>
              </div>
            )}
            {selectedExercise?.archivo_url && (
                    <div>
                <h3 className="text-sm font-semibold mb-2">Archivo adjunto</h3>
                <a
                  href={selectedExercise.archivo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-therapy-green hover:underline"
                >
                  Ver archivo
                </a>
                    </div>
            )}
            <div>
              <h3 className="text-sm font-semibold mb-2">Módulos asignados</h3>
              <div className="space-y-2">
                {moduleExercises
                  .filter(me => me.ejercicio_id === selectedExercise?.id)
                  .map(me => {
                    const module = modules.find(m => m.id === me.modulo_id);
                    return module ? (
                      <div key={me.modulo_id} className="flex items-center justify-between p-2 border rounded">
                        <span className="text-sm">{module.titulo}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveExerciseFromModule(me.modulo_id, me.ejercicio_id)}
                        >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                    ) : null;
                  })}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Module Detail Dialog */}
      <Dialog open={isModuleDetailOpen} onOpenChange={setIsModuleDetailOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{selectedModule?.titulo}</DialogTitle>
            <DialogDescription>
              {selectedModule?.descripcion}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-sm font-semibold">Ejercicios asignados</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    // TODO: Implement add exercise to module
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Añadir ejercicio
                </Button>
              </div>
              <div className="space-y-2">
                {moduleExercises
                  .filter(me => me.modulo_id === selectedModule?.id)
                  .map(me => {
                    const exercise = exercises.find(e => e.id === me.ejercicio_id);
                    return exercise ? (
                      <div key={me.ejercicio_id} className="flex items-center justify-between p-2 border rounded">
                    <div>
                          <p className="text-sm font-medium">{exercise.titulo}</p>
                          {exercise.categoria && (
                            <p className="text-xs text-gray-500">{exercise.categoria}</p>
                          )}
                    </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveExerciseFromModule(me.modulo_id, me.ejercicio_id)}
                        >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                    ) : null;
                  })}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Exercise Dialog */}
      <Dialog open={isAddExerciseOpen} onOpenChange={setIsAddExerciseOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Nuevo Ejercicio</DialogTitle>
            <DialogDescription>
              Completa la información para crear un nuevo ejercicio.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleAddExercise(); }}>
            <div className="space-y-4 py-4">
                <div className="space-y-2">
                <Label htmlFor="titulo">Título *</Label>
                  <Input
                  id="titulo"
                  value={newExercise.titulo}
                  onChange={(e) => setNewExercise({ ...newExercise, titulo: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                <Label htmlFor="descripcion">Descripción</Label>
                  <Textarea
                    id="descripcion"
                  value={newExercise.descripcion}
                  onChange={(e) => setNewExercise({ ...newExercise, descripcion: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                <Label htmlFor="categoria">Categoría</Label>
                <Input
                  id="categoria"
                  value={newExercise.categoria}
                  onChange={(e) => setNewExercise({ ...newExercise, categoria: e.target.value })}
                />
                </div>
                <div className="space-y-2">
                <Label htmlFor="archivo_url">URL del Archivo</Label>
                <Input
                  id="archivo_url"
                  value={newExercise.archivo_url}
                  onChange={(e) => setNewExercise({ ...newExercise, archivo_url: e.target.value })}
                />
                          </div>
                      </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddExerciseOpen(false)}>
                  Cancelar
                </Button>
              <Button type="submit">Guardar</Button>
              </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Exercise Dialog */}
      <Dialog open={isEditExerciseOpen} onOpenChange={setIsEditExerciseOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Editar Ejercicio</DialogTitle>
            <DialogDescription>
              Modifica la información del ejercicio.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleEditExercise(); }}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-titulo">Título *</Label>
                <Input
                  id="edit-titulo"
                  value={newExercise.titulo}
                  onChange={(e) => setNewExercise({ ...newExercise, titulo: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-descripcion">Descripción</Label>
                <Textarea
                  id="edit-descripcion"
                  value={newExercise.descripcion}
                  onChange={(e) => setNewExercise({ ...newExercise, descripcion: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-categoria">Categoría</Label>
                <Input
                  id="edit-categoria"
                  value={newExercise.categoria}
                  onChange={(e) => setNewExercise({ ...newExercise, categoria: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-archivo_url">URL del Archivo</Label>
                <Input
                  id="edit-archivo_url"
                  value={newExercise.archivo_url}
                  onChange={(e) => setNewExercise({ ...newExercise, archivo_url: e.target.value })}
                />
              </div>
          </div>
          <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditExerciseOpen(false)}>
              Cancelar
            </Button>
              <Button type="submit">Guardar cambios</Button>
          </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Exercise Dialog */}
      <Dialog open={isDeleteExerciseDialogOpen} onOpenChange={setIsDeleteExerciseDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Confirmar eliminación</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar este ejercicio? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteExerciseDialogOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeleteExercise}>
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Module Dialog */}
      <Dialog open={isAddModuleOpen} onOpenChange={setIsAddModuleOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Nuevo Módulo</DialogTitle>
            <DialogDescription>
              Completa la información para crear un nuevo módulo.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleAddModule(); }}>
            <div className="space-y-4 py-4">
                  <div className="space-y-2">
                <Label htmlFor="modulo-titulo">Título *</Label>
                    <Input
                  id="modulo-titulo"
                  value={newModule.titulo}
                  onChange={(e) => setNewModule({ ...newModule, titulo: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                <Label htmlFor="modulo-descripcion">Descripción</Label>
                    <Textarea
                  id="modulo-descripcion"
                  value={newModule.descripcion}
                  onChange={(e) => setNewModule({ ...newModule, descripcion: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                <Label>Ejercicios</Label>
                <div className="border rounded-md p-4 max-h-[200px] overflow-y-auto">
                  {exercises.length === 0 ? (
                    <p className="text-sm text-gray-500">No hay ejercicios disponibles.</p>
                      ) : (
                        <div className="space-y-2">
                      {exercises.map((exercise) => (
                        <div key={exercise.id} className="flex items-center space-x-2">
                              <Checkbox 
                            id={`exercise-${exercise.id}`}
                            checked={selectedExercises.includes(exercise.id)}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                setSelectedExercises([...selectedExercises, exercise.id]);
                                  } else {
                                setSelectedExercises(selectedExercises.filter(id => id !== exercise.id));
                                  }
                                }}
                              />
                          <label
                            htmlFor={`exercise-${exercise.id}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            {exercise.titulo}
                            {exercise.categoria && (
                              <span className="ml-2 text-xs text-gray-500">
                                ({exercise.categoria})
                              </span>
                            )}
                          </label>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => {
                setIsAddModuleOpen(false);
                setSelectedExercises([]);
              }}>
                    Cancelar
                  </Button>
              <Button type="submit">Guardar</Button>
                </DialogFooter>
              </form>
        </DialogContent>
      </Dialog>

      {/* Edit Module Dialog */}
      <Dialog open={isEditModuleOpen} onOpenChange={setIsEditModuleOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Editar Módulo</DialogTitle>
            <DialogDescription>
              Modifica la información del módulo.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleEditModule(); }}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-modulo-titulo">Título *</Label>
                <Input
                  id="edit-modulo-titulo"
                  value={newModule.titulo}
                  onChange={(e) => setNewModule({ ...newModule, titulo: e.target.value })}
                  required
                />
          </div>
              <div className="space-y-2">
                <Label htmlFor="edit-modulo-descripcion">Descripción</Label>
                <Textarea
                  id="edit-modulo-descripcion"
                  value={newModule.descripcion}
                  onChange={(e) => setNewModule({ ...newModule, descripcion: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditModuleOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Guardar cambios</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Module Dialog */}
      <Dialog open={isDeleteModuleDialogOpen} onOpenChange={setIsDeleteModuleDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Confirmar eliminación</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar este módulo? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteModuleDialogOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeleteModule}>
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BancoEjercicios;
