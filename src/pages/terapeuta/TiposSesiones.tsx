import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Plus, 
  Edit, 
  Trash2, 
  FileText, 
  Eye,
  Save,
  X
} from 'lucide-react';
import { apiGet, apiPost, apiPut, apiDelete } from '@/lib/api';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

// Types for session type management
interface CampoSesion {
  nombre: string;
  tipo: 'text' | 'textarea' | 'number' | 'select' | 'checkbox';
  requerido: boolean;
  opciones?: string[];
  placeholder?: string;
}

interface TipoSesion {
  id: string;
  nombre: string;
  descripcion?: string;
  terapeuta_id: string;
  campos: CampoSesion[];
  activo: boolean;
  fecha_creacion: string;
  fecha_actualizacion: string;
  valor: number;
}

interface TipoSesionForm {
  nombre: string;
  descripcion: string;
  campos: CampoSesion[];
  activo: boolean;
  valor: number;
}

const TiposSesiones: React.FC = () => {
  const { user } = useAuth();
  const [tiposSesiones, setTiposSesiones] = useState<TipoSesion[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedTipoSesion, setSelectedTipoSesion] = useState<TipoSesion | null>(null);
  
  const [formData, setFormData] = useState<TipoSesionForm>({
    nombre: '',
    descripcion: '',
    campos: [],
    activo: true,
    valor: 0
  });
  
  const [newCampo, setNewCampo] = useState<CampoSesion>({
    nombre: '',
    tipo: 'text',
    requerido: true,
    placeholder: ''
  });

  const [isAddingCampo, setIsAddingCampo] = useState(false);

  useEffect(() => {
    if (user?.id) {
      fetchTiposSesiones();
    }
  }, [user?.id]);

  const fetchTiposSesiones = async () => {
    try {
      setLoading(true);
      const response = await apiGet(`/tipos-sesion/?terapeuta_id=${user?.id}`) as TipoSesion[];
      setTiposSesiones(response);
    } catch (error) {
      console.error('Error fetching session types:', error);
      toast.error('Error al cargar los tipos de sesiones');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTipoSesion = async () => {
    try {
      if (!formData.nombre.trim()) {
        toast.error('El nombre es requerido');
        return;
      }
      if (!Number.isFinite(formData.valor) || formData.valor <= 0) {
        toast.error('El valor debe ser un monto mayor que 0');
        return;
      }

      const response = await apiPost(`/tipos-sesion/?terapeuta_id=${user?.id}`, formData) as TipoSesion;
      setTiposSesiones(prev => [response, ...prev]);
      resetForm();
      setIsCreateModalOpen(false);
      toast.success('Tipo de sesión creado exitosamente');
    } catch (error: any) {
      console.error('Error creating session type:', error);
      toast.error(error?.response?.data?.detail || 'Error al crear el tipo de sesión');
    }
  };

  const handleEditTipoSesion = async () => {
    try {
      if (!selectedTipoSesion || !formData.nombre.trim()) {
        toast.error('El nombre es requerido');
        return;
      }
      if (!Number.isFinite(formData.valor) || formData.valor <= 0) {
        toast.error('El valor debe ser un monto mayor que 0');
        return;
      }

      const response = await apiPut(
        `/tipos-sesion/${selectedTipoSesion.id}?terapeuta_id=${user?.id}`, 
        formData
      ) as TipoSesion;
      
      setTiposSesiones(prev => prev.map(tipo => 
        tipo.id === selectedTipoSesion.id ? response : tipo
      ));
      resetForm();
      setIsEditModalOpen(false);
      setSelectedTipoSesion(null);
      toast.success('Tipo de sesión actualizado exitosamente');
    } catch (error: any) {
      console.error('Error updating session type:', error);
      toast.error(error?.response?.data?.detail || 'Error al actualizar el tipo de sesión');
    }
  };

  const handleDeleteTipoSesion = async (tipoSesion: TipoSesion) => {
    if (!confirm(`¿Estás seguro de que quieres eliminar el tipo de sesión "${tipoSesion.nombre}"?`)) {
      return;
    }

    try {
      await apiDelete(`/tipos-sesion/${tipoSesion.id}?terapeuta_id=${user?.id}`);
      setTiposSesiones(prev => prev.filter(tipo => tipo.id !== tipoSesion.id));
      toast.success('Tipo de sesión eliminado exitosamente');
    } catch (error: any) {
      console.error('Error deleting session type:', error);
      toast.error(error?.response?.data?.detail || 'Error al eliminar el tipo de sesión');
    }
  };

  const resetForm = () => {
    setFormData({
      nombre: '',
      descripcion: '',
      campos: [],
      activo: true,
      valor: 0
    });
    setNewCampo({
      nombre: '',
      tipo: 'text',
      requerido: true,
      placeholder: ''
    });
    setIsAddingCampo(false);
  };

  const openCreateModal = () => {
    resetForm();
    setIsCreateModalOpen(true);
  };

  const openEditModal = (tipoSesion: TipoSesion) => {
    setSelectedTipoSesion(tipoSesion);
    setFormData({
      nombre: tipoSesion.nombre,
      descripcion: tipoSesion.descripcion || '',
      campos: [...tipoSesion.campos],
      activo: tipoSesion.activo,
      valor: tipoSesion.valor
    });
    setIsEditModalOpen(true);
  };

  const openViewModal = (tipoSesion: TipoSesion) => {
    setSelectedTipoSesion(tipoSesion);
    setIsViewModalOpen(true);
  };

  const addCampo = () => {
    if (!newCampo.nombre.trim()) {
      toast.error('El nombre del campo es requerido');
      return;
    }

    setFormData(prev => ({
      ...prev,
      campos: [...prev.campos, { ...newCampo }]
    }));
    
    setNewCampo({
      nombre: '',
      tipo: 'text',
      requerido: true,
      placeholder: ''
    });
    setIsAddingCampo(false);
  };

  const removeCampo = (index: number) => {
    setFormData(prev => ({
      ...prev,
      campos: prev.campos.filter((_, i) => i !== index)
    }));
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Cargando tipos de sesiones...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Tipos de Sesiones</h1>
          <p className="text-gray-600 mt-2">
            Crea y gestiona tipos de sesiones personalizados para tus pacientes
          </p>
        </div>
        <Button onClick={openCreateModal} className="flex items-center">
          <Plus className="w-4 h-4 mr-2" />
          Crear Tipo de Sesión
        </Button>
      </div>

      {/* Session Types Grid */}
      {tiposSesiones.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <FileText className="w-16 h-16 mx-auto text-gray-400 mb-4" />
              <h3 className="text-xl font-semibold mb-2">No hay tipos de sesiones</h3>
              <p className="text-gray-600 mb-4">
                Crea tu primer tipo de sesión personalizado para comenzar
              </p>
              <Button onClick={openCreateModal}>
                <Plus className="w-4 h-4 mr-2" />
                Crear Tipo de Sesión
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tiposSesiones.map((tipoSesion) => (
            <Card key={tipoSesion.id} className="relative group">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{tipoSesion.nombre}</CardTitle>
                    <CardDescription className="text-sm mt-1">
                      {tipoSesion.descripcion || 'Sin descripción'}
                    </CardDescription>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Badge variant={tipoSesion.activo ? 'default' : 'secondary'}>
                      {tipoSesion.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="text-sm text-gray-600">
                    <strong>Campos:</strong> {tipoSesion.campos.length}
                  </div>
                  <div className="text-sm text-gray-600">
                    <strong>Creado:</strong> {new Date(tipoSesion.fecha_creacion).toLocaleDateString()}
                  </div>
                  <div className="text-sm text-gray-600">
                    <strong>Valor:</strong> {`$${Number(tipoSesion.valor || 0).toFixed(2)}`}
                  </div>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-2 mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openViewModal(tipoSesion)}
                    className="flex-1 flex-shrink-0"
                  >
                    <Eye className="w-4 h-4 mr-1" />
                    Ver
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditModal(tipoSesion)}
                    className="flex-1 flex-shrink-0"
                  >
                    <Edit className="w-4 h-4 mr-1" />
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteTipoSesion(tipoSesion)}
                    className="flex-1 flex-shrink-0"
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Eliminar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[800px] max-h-[90vh] overflow-y-auto mx-auto">
          <DialogHeader>
            <DialogTitle className="break-words">Crear Nuevo Tipo de Sesión</DialogTitle>
            <DialogDescription className="break-words">
              Define los campos y configuración para este tipo de sesión
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 overflow-hidden">
            {/* Basic Info */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="nombre" className="break-words">Nombre del Tipo de Sesión</Label>
                <Input
                  id="nombre"
                  value={formData.nombre}
                  onChange={(e) => setFormData(prev => ({ ...prev, nombre: e.target.value }))}
                  placeholder="Ej: Terapia de Pareja, Sesión Grupal..."
                />
              </div>
              
              <div>
                <Label htmlFor="descripcion" className="break-words">Descripción</Label>
                <Textarea
                  id="descripcion"
                  value={formData.descripcion}
                  onChange={(e) => setFormData(prev => ({ ...prev, descripcion: e.target.value }))}
                  placeholder="Describe el propósito y uso de este tipo de sesión..."
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="valor" className="break-words">Valor (monetario)</Label>
                <Input
                  id="valor"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={formData.valor === 0 ? '' : formData.valor}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '') {
                      setFormData(prev => ({ ...prev, valor: 0 }));
                      return;
                    }
                    const num = Number(value);
                    if (!Number.isNaN(num)) {
                      setFormData(prev => ({ ...prev, valor: num }));
                    }
                  }}
                  onKeyDown={(e) => {
                    if (["e", "E", "+", "-"].includes(e.key)) e.preventDefault();
                  }}
                  placeholder="Ej: 500.00"
                />
                <p className="text-xs text-gray-500 mt-1">Debe ser mayor que 0</p>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="activo"
                  checked={formData.activo}
                  onCheckedChange={(checked) => 
                    setFormData(prev => ({ ...prev, activo: checked as boolean }))
                  }
                />
                <Label htmlFor="activo">Activo</Label>
              </div>
            </div>

            {/* Custom Fields */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Campos Personalizados</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAddingCampo(true)}
                  disabled={isAddingCampo}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Agregar Campo
                </Button>
              </div>

              {/* Add New Campo Form */}
              {isAddingCampo && (
                <Card className="p-4 border-dashed">
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Nombre del Campo</Label>
                        <Input
                          value={newCampo.nombre}
                          onChange={(e) => setNewCampo(prev => ({ ...prev, nombre: e.target.value }))}
                          placeholder="Ej: Objetivo de la sesión"
                        />
                      </div>
                      <div>
                        <Label>Tipo de Campo</Label>
                        <Select
                          value={newCampo.tipo}
                          onValueChange={(value: any) => setNewCampo(prev => ({ ...prev, tipo: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="text">Texto</SelectItem>
                            <SelectItem value="textarea">Área de Texto</SelectItem>
                            <SelectItem value="number">Número</SelectItem>
                            <SelectItem value="select">Selección</SelectItem>
                            <SelectItem value="checkbox">Casilla de Verificación</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label>Placeholder</Label>
                      <Input
                        value={newCampo.placeholder || ''}
                        onChange={(e) => setNewCampo(prev => ({ ...prev, placeholder: e.target.value }))}
                        placeholder="Texto de ejemplo para el campo"
                      />
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        checked={newCampo.requerido}
                        onCheckedChange={(checked) => 
                          setNewCampo(prev => ({ ...prev, requerido: checked as boolean }))
                        }
                      />
                      <Label>Campo requerido</Label>
                    </div>

                    <div className="flex space-x-2">
                      <Button size="sm" onClick={addCampo}>
                        <Save className="w-4 h-4 mr-1" />
                        Agregar
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setIsAddingCampo(false)}
                      >
                        <X className="w-4 h-4 mr-1" />
                        Cancelar
                      </Button>
                    </div>
                  </div>
                </Card>
              )}

              {/* Existing Campos */}
              {formData.campos.map((campo, index) => (
                <Card key={index} className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="font-medium">{campo.nombre}</div>
                      <div className="text-sm text-gray-600">
                        Tipo: {campo.tipo} | {campo.requerido ? 'Requerido' : 'Opcional'}
                      </div>
                      {campo.placeholder && (
                        <div className="text-sm text-gray-500">Placeholder: {campo.placeholder}</div>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => removeCampo(index)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)} className="flex-shrink-0">
              Cancelar
            </Button>
            <Button onClick={handleCreateTipoSesion} className="flex-shrink-0">
              Crear Tipo de Sesión
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[800px] max-h-[90vh] overflow-y-auto mx-auto">
          <DialogHeader>
            <DialogTitle className="break-words">Editar Tipo de Sesión</DialogTitle>
            <DialogDescription className="break-words">
              Modifica los campos y configuración de este tipo de sesión
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 overflow-hidden">
            {/* Basic Info */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-nombre" className="break-words">Nombre del Tipo de Sesión</Label>
                <Input
                  id="edit-nombre"
                  value={formData.nombre}
                  onChange={(e) => setFormData(prev => ({ ...prev, nombre: e.target.value }))}
                  placeholder="Ej: Terapia de Pareja, Sesión Grupal..."
                />
              </div>
              
              <div>
                <Label htmlFor="edit-descripcion" className="break-words">Descripción</Label>
                <Textarea
                  id="edit-descripcion"
                  value={formData.descripcion}
                  onChange={(e) => setFormData(prev => ({ ...prev, descripcion: e.target.value }))}
                  placeholder="Describe el propósito y uso de este tipo de sesión..."
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="edit-valor" className="break-words">Valor (monetario)</Label>
                <Input
                  id="edit-valor"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={formData.valor === 0 ? '' : formData.valor}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '') {
                      setFormData(prev => ({ ...prev, valor: 0 }));
                      return;
                    }
                    const num = Number(value);
                    if (!Number.isNaN(num)) {
                      setFormData(prev => ({ ...prev, valor: num }));
                    }
                  }}
                  onKeyDown={(e) => {
                    if (["e", "E", "+", "-"].includes(e.key)) e.preventDefault();
                  }}
                  placeholder="Ej: 500.00"
                />
                <p className="text-xs text-gray-500 mt-1">Debe ser mayor que 0</p>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="edit-activo"
                  checked={formData.activo}
                  onCheckedChange={(checked) => 
                    setFormData(prev => ({ ...prev, activo: checked as boolean }))
                  }
                />
                <Label htmlFor="edit-activo">Activo</Label>
              </div>
            </div>

            {/* Custom Fields */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Campos Personalizados</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAddingCampo(true)}
                  disabled={isAddingCampo}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Agregar Campo
                </Button>
              </div>

              {/* Add New Campo Form */}
              {isAddingCampo && (
                <Card className="p-4 border-dashed">
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Nombre del Campo</Label>
                        <Input
                          value={newCampo.nombre}
                          onChange={(e) => setNewCampo(prev => ({ ...prev, nombre: e.target.value }))}
                          placeholder="Ej: Objetivo de la sesión"
                        />
                      </div>
                      <div>
                        <Label>Tipo de Campo</Label>
                        <Select
                          value={newCampo.tipo}
                          onValueChange={(value: any) => setNewCampo(prev => ({ ...prev, tipo: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="text">Texto</SelectItem>
                            <SelectItem value="textarea">Área de Texto</SelectItem>
                            <SelectItem value="number">Número</SelectItem>
                            <SelectItem value="select">Selección</SelectItem>
                            <SelectItem value="checkbox">Casilla de Verificación</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label>Placeholder</Label>
                      <Input
                        value={newCampo.placeholder || ''}
                        onChange={(e) => setNewCampo(prev => ({ ...prev, placeholder: e.target.value }))}
                        placeholder="Texto de ejemplo para el campo"
                      />
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        checked={newCampo.requerido}
                        onCheckedChange={(checked) => 
                          setNewCampo(prev => ({ ...prev, requerido: checked as boolean }))
                        }
                      />
                      <Label>Campo requerido</Label>
                    </div>

                    <div className="flex space-x-2">
                      <Button size="sm" onClick={addCampo}>
                        <Save className="w-4 h-4 mr-1" />
                        Agregar
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setIsAddingCampo(false)}
                      >
                        <X className="w-4 h-4 mr-1" />
                        Cancelar
                      </Button>
                    </div>
                  </div>
                </Card>
              )}

              {/* Existing Campos */}
              {formData.campos.map((campo, index) => (
                <Card key={index} className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="font-medium">{campo.nombre}</div>
                      <div className="text-sm text-gray-600">
                        Tipo: {campo.tipo} | {campo.requerido ? 'Requerido' : 'Opcional'}
                      </div>
                      {campo.placeholder && (
                        <div className="text-sm text-gray-500">Placeholder: {campo.placeholder}</div>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => removeCampo(index)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)} className="flex-shrink-0">
              Cancelar
            </Button>
            <Button onClick={handleEditTipoSesion} className="flex-shrink-0">
              Guardar Cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Modal */}
      <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-[600px] max-h-[80vh] overflow-y-auto mx-auto">
          <DialogHeader>
            <DialogTitle className="break-words">{selectedTipoSesion?.nombre}</DialogTitle>
            <DialogDescription className="break-words">
              Detalles del tipo de sesión
            </DialogDescription>
          </DialogHeader>
          
          {selectedTipoSesion && (
            <div className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Descripción</h4>
                <p className="text-gray-600">
                  {selectedTipoSesion.descripcion || 'Sin descripción'}
                </p>
              </div>

              <div>
                <h4 className="font-medium mb-2">Estado</h4>
                <Badge variant={selectedTipoSesion.activo ? 'default' : 'secondary'}>
                  {selectedTipoSesion.activo ? 'Activo' : 'Inactivo'}
                </Badge>
              </div>

              <div>
                <h4 className="font-medium mb-2">Campos del Formulario</h4>
                {selectedTipoSesion.campos.length === 0 ? (
                  <p className="text-gray-500">No hay campos definidos</p>
                ) : (
                  <div className="space-y-2">
                    {selectedTipoSesion.campos.map((campo, index) => (
                      <Card key={index} className="p-3">
                        <div className="font-medium">{campo.nombre}</div>
                        <div className="text-sm text-gray-600">
                          Tipo: {campo.tipo} | {campo.requerido ? 'Requerido' : 'Opcional'}
                        </div>
                        {campo.placeholder && (
                          <div className="text-sm text-gray-500">
                            Placeholder: {campo.placeholder}
                          </div>
                        )}
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Creado:</span>
                  <div>{new Date(selectedTipoSesion.fecha_creacion).toLocaleString()}</div>
                </div>
                <div>
                  <span className="font-medium">Actualizado:</span>
                  <div>{new Date(selectedTipoSesion.fecha_actualizacion).toLocaleString()}</div>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-2">Valor</h4>
                <div className="text-gray-700">{`$${Number(selectedTipoSesion.valor || 0).toFixed(2)}`}</div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewModalOpen(false)} className="flex-shrink-0">
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TiposSesiones; 