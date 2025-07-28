import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pencil, Save } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiGet, apiPut } from "@/lib/api";

interface Profile {
  nombre: string;
  email: string;
  especialidad: string;
  licencia: string;
  telefono: string;
  direccion: string;
  biografia: string;
  estudios: Array<{
    id: number;
    titulo: string;
    institucion: string;
    año: string;
  }>;
  certificaciones: Array<{
    id: number;
    titulo: string;
    institucion: string;
    año: string;
  }>;
  foto_perfil: string;
  avatar_url?: string;
}

const PerfilTerapeuta = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);
  const fetchProfile = async () => {
    try {
      const data = await apiGet('/terapeuta/perfil') as any;

      setProfile({
        nombre: data.name || '',
        email: data.email || '',
        especialidad: data.especialidad || '',
        licencia: data.licencia || '',
        telefono: data.telefono || '',
        direccion: data.direccion || '',
        biografia: data.biografia || '',
        estudios: data.estudios || [],
        certificaciones: data.certificaciones || [],
        foto_perfil: data.avatar_url || '',
        avatar_url: data.avatar_url || ''
      });
      setEditedProfile({
        nombre: data.name || '',
        email: data.email || '',
        especialidad: data.especialidad || '',
        licencia: data.licencia || '',
        telefono: data.telefono || '',
        direccion: data.direccion || '',
        biografia: data.biografia || '',
        estudios: data.estudios || [],
        certificaciones: data.certificaciones || [],
        foto_perfil: data.avatar_url || '',
        avatar_url: data.avatar_url || ''
      });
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
      const data = await apiPut('/terapeuta/perfil', {
        especialidad: editedProfile?.especialidad,
        licencia: editedProfile?.licencia,
        telefono: editedProfile?.telefono,
        direccion: editedProfile?.direccion,
        biografia: editedProfile?.biografia,
        estudios: editedProfile?.estudios,
        certificaciones: editedProfile?.certificaciones,
        foto_perfil: editedProfile?.foto_perfil
      }) as any;
      
      setProfile({
        ...profile!,
        especialidad: data.especialidad,
        licencia: data.licencia,
        telefono: data.telefono,
        direccion: data.direccion,
        biografia: data.biografia,
        estudios: data.estudios,
        certificaciones: data.certificaciones,
        foto_perfil: data.avatar_url,
        avatar_url: data.avatar_url
      });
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
    return <div>Cargando perfil...</div>;
  }

  if (!profile) {
    return <div>No se pudo cargar el perfil</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-therapy-navy">Mi Perfil</h1>
        {!isEditing ? (
          <Button onClick={handleEditProfile}>
            <Pencil className="mr-2 h-4 w-4" />
            Editar perfil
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

      <Tabs defaultValue="informacion">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="informacion">Información personal</TabsTrigger>
          <TabsTrigger value="formacion">Formación</TabsTrigger>
        </TabsList>
        
        <TabsContent value="informacion">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-1">
              <CardHeader className="flex flex-col items-center">
                <div className="relative">
                  <Avatar className="h-24 w-24">
                    <AvatarImage src={profile.avatar_url || profile.foto_perfil || user?.avatar_url || "/placeholder.svg"} alt="Foto de perfil" />
                    <AvatarFallback className="text-2xl">
                      {profile.nombre.split(' ').map(n => n[0]).join('').toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <CardTitle className="mt-4 text-center">{profile.nombre}</CardTitle>
                <CardDescription className="text-center">{profile.especialidad}</CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Datos personales</CardTitle>
                <CardDescription>Información básica de contacto y profesional</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nombre">Nombre completo</Label>
                    <div className="p-2 border rounded bg-gray-50">{profile.nombre}</div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="email">Correo electrónico</Label>
                    <div className="p-2 border rounded bg-gray-50">{profile.email}</div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="especialidad">Especialidad</Label>
                    {isEditing ? (
                      <Input
                        id="especialidad"
                        value={editedProfile?.especialidad}
                        onChange={(e) => handleInputChange("especialidad", e.target.value)}
                      />
                    ) : (
                      <div className="p-2 border rounded bg-gray-50">{profile.especialidad}</div>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="licencia">Número de licencia</Label>
                    {isEditing ? (
                      <Input
                        id="licencia"
                        value={editedProfile?.licencia}
                        onChange={(e) => handleInputChange("licencia", e.target.value)}
                      />
                    ) : (
                      <div className="p-2 border rounded bg-gray-50">{profile.licencia}</div>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="telefono">Teléfono</Label>
                    {isEditing ? (
                      <Input
                        id="telefono"
                        value={editedProfile?.telefono}
                        onChange={(e) => handleInputChange("telefono", e.target.value)}
                      />
                    ) : (
                      <div className="p-2 border rounded bg-gray-50">{profile.telefono}</div>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="direccion">Dirección profesional</Label>
                    {isEditing ? (
                      <Input
                        id="direccion"
                        value={editedProfile?.direccion}
                        onChange={(e) => handleInputChange("direccion", e.target.value)}
                      />
                    ) : (
                      <div className="p-2 border rounded bg-gray-50">{profile.direccion}</div>
                    )}
                  </div>
                </div>
                
                <div className="mt-4 space-y-2">
                  <Label htmlFor="biografia">Biografía profesional</Label>
                  {isEditing ? (
                    <Textarea
                      id="biografia"
                      value={editedProfile?.biografia}
                      onChange={(e) => handleInputChange("biografia", e.target.value)}
                      className="min-h-[120px]"
                    />
                  ) : (
                    <div className="p-2 border rounded bg-gray-50 whitespace-pre-wrap">
                      {profile.biografia}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="formacion">
          <div className="grid grid-cols-1 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Estudios</CardTitle>
                <CardDescription>Formación académica</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {profile.estudios.map((estudio) => (
                    <div key={estudio.id} className="border rounded p-4">
                      <div className="font-semibold">{estudio.titulo}</div>
                      <div className="text-sm text-gray-500">{estudio.institucion}, {estudio.año}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Certificaciones</CardTitle>
                <CardDescription>Certificaciones y cursos especializados</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {profile.certificaciones.map((certificacion) => (
                    <div key={certificacion.id} className="border rounded p-4">
                      <div className="font-semibold">{certificacion.titulo}</div>
                      <div className="text-sm text-gray-500">{certificacion.institucion}, {certificacion.año}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PerfilTerapeuta;
