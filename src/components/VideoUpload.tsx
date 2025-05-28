import React, { useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, Video, X, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import { GoogleDriveUploader, UploadProgress, UploadResult, getGoogleAccessToken } from '@/utils/googleDriveUpload';

interface VideoUploadProps {
  onUploadComplete: (videoUrl: string, fileId: string) => void;
  onUploadStart?: () => void;
  onUploadError?: (error: string) => void;
  patientName?: string;
  sessionDate?: string;
  disabled?: boolean;
}

export interface VideoUploadRef {
  resetUpload: () => void;
}

interface UploadState {
  isUploading: boolean;
  progress: number;
  uploadedBytes: number;
  totalBytes: number;
  error: string | null;
  videoUrl: string | null;
  fileName: string | null;
}

const VideoUpload = forwardRef<VideoUploadRef, VideoUploadProps>(({
  onUploadComplete,
  onUploadStart,
  onUploadError,
  patientName = '',
  sessionDate = '',
  disabled = false
}, ref) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>({
    isUploading: false,
    progress: 0,
    uploadedBytes: 0,
    totalBytes: 0,
    error: null,
    videoUrl: null,
    fileName: null
  });
  const [dragActive, setDragActive] = useState(false);
  const resetUploadState = useCallback(() => {
    setUploadState({
      isUploading: false,
      progress: 0,
      uploadedBytes: 0,
      totalBytes: 0,
      error: null,
      videoUrl: null,
      fileName: null
    });
  }, []);

  // Expose reset function through ref
  useImperativeHandle(ref, () => ({
    resetUpload: () => {
      setSelectedFile(null);
      resetUploadState();
      // Reset file input
      const fileInput = document.getElementById('video-file-input') as HTMLInputElement;
      if (fileInput) {
        fileInput.value = '';
      }
    }
  }), [resetUploadState]);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const validateFile = (file: File): string | null => {
    // Check file type
    const allowedTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/quicktime'];
    if (!allowedTypes.includes(file.type)) {
      return 'Por favor selecciona un archivo de video válido (MP4, AVI, MOV, WMV)';
    }

    // Check file size (limit to 2GB)
    const maxSize = 2 * 1024 * 1024 * 1024; // 2GB
    if (file.size > maxSize) {
      return 'El archivo es demasiado grande. El tamaño máximo es 2GB';
    }

    return null;
  };

  const handleFileSelect = (file: File) => {
    const validationError = validateFile(file);
    if (validationError) {
      toast({
        title: "Error de archivo",
        description: validationError,
        variant: "destructive"
      });
      return;
    }

    setSelectedFile(file);
    resetUploadState();
  };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDragIn = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  }, []);

  const handleDragOut = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  }, []);
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  const generateFileName = (originalName: string): string => {
    const extension = originalName.split('.').pop();
    const baseName = originalName.replace(/\.[^/.]+$/, "");
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    
    let fileName = `${timestamp}_${baseName}`;
    if (patientName) {
      fileName = `${patientName}_${fileName}`;
    }
    if (sessionDate) {
      fileName = `${sessionDate}_${fileName}`;
    }
    
    return `${fileName}.${extension}`;
  };

  const uploadToGoogleDrive = async () => {
    if (!selectedFile) {
      toast({
        title: "Error",
        description: "Por favor selecciona un archivo primero",
        variant: "destructive"
      });
      return;
    }

    const accessToken = getGoogleAccessToken();
    if (!accessToken) {
      toast({
        title: "Error de autenticación",
        description: "No se encontró el token de Google Drive. Por favor, inicia sesión nuevamente.",
        variant: "destructive"
      });
      if (onUploadError) {
        onUploadError('No Google access token found');
      }
      return;
    }

    setUploadState(prev => ({ ...prev, isUploading: true, error: null }));
    if (onUploadStart) {
      onUploadStart();
    }

    try {
      const uploader = new GoogleDriveUploader(accessToken);
      
      // Create session folder structure if needed
      let sessionFolderId: string | undefined;
      if (patientName) {
        // Create patient folder
        const patientFolderResult = await uploader.createFolder(`Paciente_${patientName}`);
        if (patientFolderResult.success && patientFolderResult.folderId) {
          // Create sessions folder inside patient folder
          const sessionsFolderResult = await uploader.createFolder('Sesiones', patientFolderResult.folderId);
          if (sessionsFolderResult.success) {
            sessionFolderId = sessionsFolderResult.folderId;
          }
        }
      }

      const fileName = generateFileName(selectedFile.name);
      
      const result: UploadResult = await uploader.uploadVideo({
        file: selectedFile,
        fileName,
        folderId: sessionFolderId,
        onProgress: (progress: UploadProgress) => {
          setUploadState(prev => ({
            ...prev,
            progress: progress.percentage,
            uploadedBytes: progress.uploadedBytes,
            totalBytes: progress.totalBytes
          }));
        }
      });

      if (result.success && result.fileUrl && result.fileId) {
        setUploadState(prev => ({
          ...prev,
          isUploading: false,
          videoUrl: result.fileUrl!,
          fileName
        }));

        toast({
          title: "¡Éxito!",
          description: "Video subido correctamente a Google Drive"
        });

        onUploadComplete(result.fileUrl, result.fileId);
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      setUploadState(prev => ({
        ...prev,
        isUploading: false,
        error: errorMessage
      }));

      toast({
        title: "Error de subida",
        description: errorMessage,
        variant: "destructive"
      });

      if (onUploadError) {
        onUploadError(errorMessage);
      }
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    resetUploadState();
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Video className="h-5 w-5" />
          Subir Video de Sesión
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!selectedFile ? (
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              dragActive 
                ? 'border-blue-400 bg-blue-50' 
                : 'border-gray-300 hover:border-gray-400'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            onDragEnter={handleDragIn}
            onDragLeave={handleDragOut}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => !disabled && document.getElementById('video-file-input')?.click()}
          >
            <Upload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="text-lg font-medium mb-2">
              Arrastra un video aquí o haz clic para seleccionar
            </p>
            <p className="text-sm text-gray-500">
              Formatos soportados: MP4, AVI, MOV, WMV (máx. 2GB)
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Video className="h-8 w-8 text-blue-500" />
                <div>
                  <p className="font-medium">{selectedFile.name}</p>
                  <p className="text-sm text-gray-500">
                    {formatFileSize(selectedFile.size)}
                  </p>
                </div>
              </div>
              {!uploadState.isUploading && !uploadState.videoUrl && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFile}
                  disabled={disabled}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>

            {uploadState.isUploading && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Subiendo...</span>
                  <span>{uploadState.progress}%</span>
                </div>
                <Progress value={uploadState.progress} className="w-full" />
                <div className="flex justify-between text-xs text-gray-500">
                  <span>{formatFileSize(uploadState.uploadedBytes)} subidos</span>
                  <span>{formatFileSize(uploadState.totalBytes)} total</span>
                </div>
              </div>
            )}

            {uploadState.error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle className="h-5 w-5 text-red-500" />
                <p className="text-sm text-red-700">{uploadState.error}</p>
              </div>
            )}

            {uploadState.videoUrl && (
              <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <div className="flex-1">
                  <p className="text-sm text-green-700 font-medium">
                    Video subido exitosamente
                  </p>
                  <p className="text-xs text-green-600">
                    Guardado como: {uploadState.fileName}
                  </p>
                </div>
              </div>
            )}

            {!uploadState.isUploading && !uploadState.videoUrl && !uploadState.error && (
              <Button 
                onClick={uploadToGoogleDrive} 
                className="w-full"
                disabled={disabled}
              >
                <Upload className="h-4 w-4 mr-2" />
                Subir a Google Drive
              </Button>
            )}
          </div>
        )}

        <input
          id="video-file-input"
          type="file"
          accept="video/*"
          onChange={handleFileInputChange}
          className="hidden"          disabled={disabled}
        />
      </CardContent>
    </Card>
  );
});

VideoUpload.displayName = 'VideoUpload';

export default VideoUpload;
