
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { User, Pencil, Save } from "lucide-react"
import { useAuth } from "@/hooks/useAuth";
import { apiGet, apiPut } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";

interface PatientProfile {
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  direccion: string;
  fecha_nacimiento: string;
  genero: string;
  foto_perfil: string;
  avatar_url?: string;
  // Additional paciente table fields
  fecha_ingreso: string;
  estado: string;
  notas: string;
  // Therapy information
  terapeuta_asignado: string;
  proxima_sesion: string;
  sesiones_completadas: number;
  ultima_sesion: string;
}

export default function PerfilPaciente() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState<PatientProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const data = await apiGet('/pacientes/perfil') as any;
      const patientProfile = {
        nombre: data.nombre || '',
        apellido: data.apellido || '',
        email: data.email || '',
        telefono: data.telefono || '',
        direccion: data.direccion || '',
        fecha_nacimiento: data.fecha_nacimiento || '',
        genero: data.genero || '',
        foto_perfil: data.foto_perfil || '',
        avatar_url: data.avatar_url || '',
        // Additional paciente table fields
        fecha_ingreso: data.fecha_ingreso || '',
        estado: data.estado || '',
        notas: data.notas || '',
        // Therapy information
        terapeuta_asignado: data.terapeuta_asignado || '',
        proxima_sesion: data.proxima_sesion || '',
        sesiones_completadas: data.sesiones_completadas || 0,
        ultima_sesion: data.ultima_sesion || ''
      };
      setProfile(patientProfile);
      setEditedProfile(patientProfile);
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: "Error",
        description: "No se pudo cargar el perfil",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditProfile = () => {
    setIsEditing(true);
    setEditedProfile(profile);
  };

  const handleSaveProfile = async () => {
    try {
      await apiPut('/pacientes/perfil', {
        telefono: editedProfile?.telefono,
        direccion: editedProfile?.direccion,
        fecha_nacimiento: editedProfile?.fecha_nacimiento,
        foto_perfil: editedProfile?.foto_perfil
      });
      
      setProfile(editedProfile);
      setIsEditing(false);
      
      toast({
        title: "Perfil actualizado",
        description: "Tus cambios han sido guardados correctamente.",
      });
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: "Error",
        description: "No se pudo actualizar el perfil",
        variant: "destructive",
      });
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditedProfile(profile);
  };

  const handleInputChange = (field: string, value: string) => {
    setEditedProfile(prev => prev ? {
      ...prev,
      [field]: value
    } : null);
  };

  if (isLoading) {
    return <div className="container mx-auto px-4 py-8">Cargando perfil...</div>;
  }

  if (!profile) {
    return <div className="container mx-auto px-4 py-8">No se pudo cargar el perfil</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Mi Perfil</h1>
        {!isEditing ? (
          <Button onClick={handleEditProfile}>
            <Pencil className="mr-2 h-4 w-4" />
            Editar Perfil
          </Button>
        ) : (
          <div className="space-x-2">
            <Button variant="outline" onClick={handleCancelEdit}>
              Cancelar
            </Button>
            <Button onClick={handleSaveProfile}>
              <Save className="mr-2 h-4 w-4" />
              Guardar cambios
            </Button>
          </div>
        )}
      </div>
      
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Información Personal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-center mb-6">
              <Avatar className="h-24 w-24">
                <AvatarImage src={profile.foto_perfil || user?.avatar_url || "/placeholder.svg"} />
                <AvatarFallback>
                  <User className="h-12 w-12" />
                </AvatarFallback>
              </Avatar>
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Nombre completo</Label>
              <div className="p-2 border rounded bg-gray-50">{`${profile.nombre} ${profile.apellido}`.trim()}</div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Correo electrónico</Label>
              <div className="p-2 border rounded bg-gray-50">{profile.email}</div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="birthdate">Fecha de nacimiento</Label>
              {isEditing ? (
                <Input
                  id="birthdate"
                  type="date"
                  value={editedProfile?.fecha_nacimiento || ''}
                  onChange={(e) => handleInputChange("fecha_nacimiento", e.target.value)}
                />
              ) : (
                <div className="p-2 border rounded bg-gray-50">
                  {profile.fecha_nacimiento ? new Date(profile.fecha_nacimiento).toLocaleDateString('es-ES') : 'No especificada'}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="gender">Género</Label>
              <div className="p-2 border rounded bg-gray-50">{profile.genero || 'No especificado'}</div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Teléfono</Label>
              {isEditing ? (
                <Input
                  id="phone"
                  value={editedProfile?.telefono}
                  onChange={(e) => handleInputChange("telefono", e.target.value)}
                />
              ) : (
                <div className="p-2 border rounded bg-gray-50">{profile.telefono || 'No especificado'}</div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Dirección</Label>
              {isEditing ? (
                <Input
                  id="address"
                  value={editedProfile?.direccion}
                  onChange={(e) => handleInputChange("direccion", e.target.value)}
                />
              ) : (
                <div className="p-2 border rounded bg-gray-50">{profile.direccion || 'No especificada'}</div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="ingreso">Fecha de ingreso</Label>
              <div className="p-2 border rounded bg-gray-50">
                {profile.fecha_ingreso ? new Date(profile.fecha_ingreso).toLocaleDateString('es-ES') : 'No especificada'}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="estado">Estado</Label>
              <div className="p-2 border rounded bg-gray-50">{profile.estado || 'No especificado'}</div>
            </div>
            {profile.notas && (
              <div className="space-y-2">
                <Label htmlFor="notas">Notas</Label>
                <div className="p-2 border rounded bg-gray-50 whitespace-pre-wrap">{profile.notas}</div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Información de Terapia</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Terapeuta Asignado</Label>
              <p className="text-gray-600">{profile.terapeuta_asignado}</p>
            </div>
            <div className="space-y-2">
              <Label>Fecha de Inicio</Label>
              <p className="text-gray-600">
                {profile.fecha_ingreso ? new Date(profile.fecha_ingreso).toLocaleDateString('es-ES') : 'Por definir'}
              </p>
            </div>
            <div className="space-y-2">
              <Label>Próxima Sesión</Label>
              <p className="text-gray-600">{profile.proxima_sesion}</p>
            </div>
            <div className="space-y-2">
              <Label>Sesiones Completadas</Label>
              <p className="text-gray-600">{profile.sesiones_completadas} sesiones</p>
            </div>
            {profile.ultima_sesion && (
              <div className="space-y-2">
                <Label>Última Sesión</Label>
                <p className="text-gray-600">{new Date(profile.ultima_sesion).toLocaleDateString('es-ES')}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
