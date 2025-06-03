import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, File, X, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { GoogleDriveUploader, UploadProgress, UploadResult, getGoogleAccessToken } from '@/utils/googleDriveUpload';

interface ExerciseFileUploadProps {
  onUploadComplete: (fileUrl: string, fileId: string, fileName: string) => void;
  onUploadStart?: () => void;
  onUploadError?: (error: string) => void;
  disabled?: boolean;
  acceptedFileTypes?: string[];
  maxFileSize?: number; // in bytes
}

interface UploadState {
  isUploading: boolean;
  progress: number;
  error: string | null;
  fileUrl: string | null;
  fileName: string | null;
  uploadedBytes: number;
  totalBytes: number;
}

const ExerciseFileUpload: React.FC<ExerciseFileUploadProps> = ({
  onUploadComplete,
  onUploadStart,
  onUploadError,
  disabled = false,
  acceptedFileTypes = [
    'video/mp4', 
    'video/avi', 
    'video/mov', 
    'video/wmv', 
    'video/quicktime',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/gif',
    'audio/mpeg',
    'audio/wav',
    'audio/mp3'
  ],
  maxFileSize = 500 * 1024 * 1024 // 500MB default
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>({
    isUploading: false,
    progress: 0,
    error: null,
    fileUrl: null,
    fileName: null,
    uploadedBytes: 0,
    totalBytes: 0
  });
  const [dragActive, setDragActive] = useState(false);

  const resetUploadState = useCallback(() => {
    setUploadState({
      isUploading: false,
      progress: 0,
      error: null,
      fileUrl: null,
      fileName: null,
      uploadedBytes: 0,
      totalBytes: 0
    });
  }, []);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileTypeDisplayName = (file: File): string => {
    if (file.type.startsWith('video/')) return 'Video';
    if (file.type.startsWith('audio/')) return 'Audio';
    if (file.type.startsWith('image/')) return 'Imagen';
    if (file.type.includes('pdf')) return 'PDF';
    if (file.type.includes('word') || file.type.includes('document')) return 'Documento';
    return 'Archivo';
  };

  const validateFile = (file: File): string | null => {
    // Check file type
    if (!acceptedFileTypes.includes(file.type)) {
      return `Tipo de archivo no válido. Tipos permitidos: ${acceptedFileTypes.map(type => type.split('/')[1]).join(', ')}`;
    }

    // Check file size
    if (file.size > maxFileSize) {
      return `El archivo es demasiado grande. El tamaño máximo es ${formatFileSize(maxFileSize)}`;
    }

    return null;
  };

  const handleFileSelect = (file: File) => {
    const validationError = validateFile(file);
    if (validationError) {
      toast.error("Error de archivo", {
        description: validationError,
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
  }, []);

  const generateFileName = (originalName: string): string => {
    const extension = originalName.split('.').pop();
    const nameWithoutExtension = originalName.replace(/\.[^/.]+$/, "");
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    return `ejercicio_${nameWithoutExtension}_${timestamp}.${extension}`;
  };

  const uploadToGoogleDrive = async () => {
    if (!selectedFile) return;

    // Check for Google access token
    const accessToken = getGoogleAccessToken();
    if (!accessToken) {
      setUploadState(prev => ({
        ...prev,
        error: 'No se encontró token de Google Drive. Por favor, inicia sesión en Google Drive.'
      }));
      onUploadError?.('No se encontró token de Google Drive');
      return;
    }

    setUploadState(prev => ({
      ...prev,
      isUploading: true,
      error: null,
      progress: 0
    }));

    onUploadStart?.();

    try {
      const uploader = new GoogleDriveUploader(accessToken);
      const fileName = generateFileName(selectedFile.name);

      // Create or find the exercises folder
      const folderResult = await uploader.createFolder('Ejercicios Terapeuticos');
      if (!folderResult.success) {
        throw new Error(folderResult.error || 'Failed to create exercises folder');
      }

      const onProgress = (progress: UploadProgress) => {
        setUploadState(prev => ({
          ...prev,
          progress: progress.percentage,
          uploadedBytes: progress.uploadedBytes,
          totalBytes: progress.totalBytes
        }));
      };

      const result: UploadResult = await uploader.uploadVideo({
        file: selectedFile,
        fileName,
        folderId: folderResult.folderId,
        onProgress
      });

      if (result.success && result.fileUrl && result.fileId) {
        setUploadState(prev => ({
          ...prev,
          isUploading: false,
          progress: 100,
          fileUrl: result.fileUrl ?? null,
          fileName: fileName
        }));

        toast.success("Archivo subido exitosamente", {
          description: `${fileName} se ha subido a Google Drive correctamente.`,
        });

        onUploadComplete(result.fileUrl, result.fileId, fileName);
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido durante la subida';
      setUploadState(prev => ({
        ...prev,
        isUploading: false,
        error: errorMessage
      }));
      
      toast.error("Error al subir archivo", {
        description: errorMessage,
      });

      onUploadError?.(errorMessage);
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    resetUploadState();
    // Reset file input
    const fileInput = document.getElementById('exercise-file-input') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const getAcceptString = () => {
    return acceptedFileTypes.join(',');
  };

  return (
    <div className="w-full">
      {!selectedFile && !uploadState.fileUrl && (
        <div
          className={`
            border-2 border-dashed rounded-lg p-8 text-center transition-colors
            ${dragActive ? 'border-blue-400 bg-blue-50' : 'border-gray-300'}
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-gray-400'}
          `}
          onDragEnter={handleDragIn}
          onDragLeave={handleDragOut}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => {
            if (!disabled) {
              document.getElementById('exercise-file-input')?.click();
            }
          }}
        >
          <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <p className="text-lg font-medium text-gray-900 mb-2">
            Arrastra tu archivo aquí o haz clic para seleccionar
          </p>
          <p className="text-sm text-gray-500">
            Formatos soportados: Videos, PDFs, Documentos, Imágenes, Audio
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Tamaño máximo: {formatFileSize(maxFileSize)}
          </p>
          <input
            id="exercise-file-input"
            type="file"
            className="hidden"
            accept={getAcceptString()}
            onChange={handleFileInputChange}
            disabled={disabled}
          />
        </div>
      )}

      {selectedFile && !uploadState.fileUrl && (
        <div className="border rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <File className="h-8 w-8 text-blue-600" />
              <div>
                <p className="font-medium text-gray-900">{selectedFile.name}</p>
                <p className="text-sm text-gray-500">
                  {getFileTypeDisplayName(selectedFile)} • {formatFileSize(selectedFile.size)}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFile}
              disabled={uploadState.isUploading}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {uploadState.isUploading && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Subiendo a Google Drive...</span>
                <span>{uploadState.progress}%</span>
              </div>
              <Progress value={uploadState.progress} className="w-full" />
              <p className="text-xs text-gray-500">
                {formatFileSize(uploadState.uploadedBytes)} de {formatFileSize(uploadState.totalBytes)}
              </p>
            </div>
          )}

          {uploadState.error && (
            <div className="flex items-center space-x-2 text-red-600 text-sm mt-2">
              <AlertCircle className="h-4 w-4" />
              <span>{uploadState.error}</span>
            </div>
          )}

          {!uploadState.isUploading && !uploadState.error && (
            <Button onClick={uploadToGoogleDrive} className="w-full" disabled={disabled}>
              <Upload className="mr-2 h-4 w-4" />
              Subir a Google Drive
            </Button>
          )}
        </div>
      )}

      {uploadState.fileUrl && (
        <div className="border rounded-lg p-4 bg-green-50">
          <div className="flex items-center space-x-3">
            <CheckCircle className="h-8 w-8 text-green-600" />
            <div className="flex-1">
              <p className="font-medium text-gray-900">Archivo subido exitosamente</p>
              <p className="text-sm text-gray-600">{uploadState.fileName}</p>
              <a 
                href={uploadState.fileUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                Ver archivo en Google Drive
              </a>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFile}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExerciseFileUpload; 