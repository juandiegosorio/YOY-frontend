import React, { useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, Video, X, CheckCircle, AlertCircle, Users, FileText } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import { apiUploadFile, EnhancedTranscriptionResponse, ScriptSegment } from '@/lib/api';
import { GoogleDriveUploader, UploadProgress, UploadResult, getGoogleAccessToken } from '@/utils/googleDriveUpload';

interface VideoUploadProps {
  onUploadComplete: (videoUrl: string, fileId: string, transcript?: string, scriptSegments?: ScriptSegment[], scriptText?: string) => void;
  onUploadStart?: () => void;
  onUploadError?: (error: string) => void;
  patientName?: string;
  sessionDate?: string;
  sessionNumber?: number;
  sessionType?: string;
  numSpeakers?: number;
  disabled?: boolean;
}

export interface VideoUploadRef {
  resetUpload: () => void;
}

interface UploadState {
  isUploading: boolean;
  isDriveUploading: boolean;
  isTranscribing: boolean;
  progress: number;
  driveProgress: number;
  transcriptionProgress: number;
  error: string | null;
  videoUrl: string | null;
  fileName: string | null;
  transcript: string | null;
  scriptSegments: ScriptSegment[] | null;
  scriptText: string | null;
  uploadedBytes: number;
  totalBytes: number;
  showScriptFormat: boolean;
}

const VideoUpload = forwardRef<VideoUploadRef, VideoUploadProps>(({
  onUploadComplete,
  onUploadStart,
  onUploadError,
  patientName = '',
  sessionDate = '',
  sessionNumber,
  sessionType,
  numSpeakers,
  disabled = false
}, ref) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>({
    isUploading: false,
    isDriveUploading: false,
    isTranscribing: false,
    progress: 0,
    driveProgress: 0,
    transcriptionProgress: 0,
    error: null,
    videoUrl: null,
    fileName: null,
    transcript: null,
    scriptSegments: null,
    scriptText: null,
    uploadedBytes: 0,
    totalBytes: 0,
    showScriptFormat: false
  });
  const [dragActive, setDragActive] = useState(false);

  const resetUploadState = useCallback(() => {
    setUploadState({
      isUploading: false,
      isDriveUploading: false,
      isTranscribing: false,
      progress: 0,
      driveProgress: 0,
      transcriptionProgress: 0,
      error: null,
      videoUrl: null,
      fileName: null,
      transcript: null,
      scriptSegments: null,
      scriptText: null,
      uploadedBytes: 0,
      totalBytes: 0,
      showScriptFormat: false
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
  }, []);

  const generateFileName = (originalName: string): string => {
    const extension = originalName.split('.').pop();
    
    // New naming format: {patientName}_{sessiondate}_sesion_{numberofsession}_{typeofsession}
    let fileName = '';
    
    if (patientName) {
      fileName += patientName.replace(/\s+/g, '_');
    }
    
    if (sessionDate) {
      if (fileName) fileName += '_';
      fileName += sessionDate;
    }
    
    if (sessionNumber) {
      if (fileName) fileName += '_';
      fileName += `sesion_${sessionNumber}`;
    }
    
    if (sessionType) {
      if (fileName) fileName += '_';
      fileName += sessionType;
    }
    
    // If no parameters provided, fall back to timestamp
    if (!fileName) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      fileName = `video_${timestamp}`;
    }
    
    return `${fileName}.${extension}`;
  };

  const uploadToGoogleDriveAndTranscribe = async () => {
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
      // Step 1: Upload to Google Drive
      setUploadState(prev => ({ ...prev, isDriveUploading: true }));
      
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
      
      const driveResult: UploadResult = await uploader.uploadVideo({
        file: selectedFile,
        fileName,
        folderId: sessionFolderId,
        onProgress: (progress: UploadProgress) => {
          setUploadState(prev => ({
            ...prev,
            driveProgress: progress.percentage,
            uploadedBytes: progress.uploadedBytes,
            totalBytes: progress.totalBytes
          }));
        }
      });

      if (!driveResult.success || !driveResult.fileUrl || !driveResult.fileId) {
        throw new Error(driveResult.error || 'Google Drive upload failed');
      }

      setUploadState(prev => ({ 
        ...prev, 
        isDriveUploading: false, 
        driveProgress: 100,
        videoUrl: driveResult.fileUrl!,
        fileName
      }));

      toast({
        title: "Video subido a Google Drive",
        description: "Ahora generando transcripción...",
      });

      // Step 2: Send file + Google Drive URL to backend for transcription
      setUploadState(prev => ({ ...prev, isTranscribing: true }));
      
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('drive_url', driveResult.fileUrl!);
      formData.append('drive_file_id', driveResult.fileId);
      
      if (patientName) {
        formData.append('patient_name', patientName);
      }
      
      if (sessionDate) {
        formData.append('session_date', sessionDate);
      }

      if (numSpeakers !== undefined) {
        formData.append('num_voces', numSpeakers.toString());
      }

      // Simulate transcription progress
      const transcriptionInterval = setInterval(() => {
        setUploadState(prev => ({
          ...prev,
          transcriptionProgress: Math.min(prev.transcriptionProgress + 15, 90)
        }));
      }, 1000);

      // Upload to backend for transcription
      const transcriptionResult = await apiUploadFile<EnhancedTranscriptionResponse>('/sesiones/transcribe-with-drive-url-enhanced', formData);

      clearInterval(transcriptionInterval);

      if (transcriptionResult.status === 'completed') {
        setUploadState(prev => ({
          ...prev,
          isTranscribing: false,
          isUploading: false,
          transcriptionProgress: 100,
          progress: 100,
          transcript: transcriptionResult.transcript,
          scriptSegments: transcriptionResult.script_segments,
          scriptText: transcriptionResult.script_text
        }));

        toast({
          title: "¡Proceso completado!",
          description: "Video subido a Google Drive y transcripción con diarización generada correctamente"
        });

        // Use the Google Drive URL from our upload, not from backend
        onUploadComplete(driveResult.fileUrl!, driveResult.fileId, transcriptionResult.transcript, transcriptionResult.script_segments, transcriptionResult.script_text);
      } else {
        throw new Error('Enhanced transcription failed with status: ' + transcriptionResult.status);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      setUploadState(prev => ({
        ...prev,
        isUploading: false,
        isDriveUploading: false,
        isTranscribing: false,
        error: errorMessage,
        progress: 0
      }));

      toast({
        title: "Error en el proceso",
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

  // Calculate overall progress
  const overallProgress = uploadState.isUploading 
    ? Math.round((uploadState.driveProgress * 0.7) + (uploadState.transcriptionProgress * 0.3))
    : 0;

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
            <p className="text-xs text-blue-600 mt-2">
              Se subirá a Google Drive y se generará la transcripción automáticamente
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
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span>
                    {uploadState.isDriveUploading ? 'Subiendo a Google Drive...' : 
                     uploadState.isTranscribing ? 'Generando transcripción...' : 'Procesando...'}
                  </span>
                  <span>{overallProgress}%</span>
                </div>
                <Progress value={overallProgress} className="w-full" />
                
                {uploadState.isDriveUploading && (
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>{formatFileSize(uploadState.uploadedBytes)} subidos</span>
                    <span>{formatFileSize(uploadState.totalBytes)} total</span>
                  </div>
                )}
                
                <div className="text-xs text-gray-500 space-y-1">
                  <div className="flex justify-between">
                    <span>Google Drive:</span>
                    <span>{uploadState.driveProgress}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Transcripción:</span>
                    <span>{uploadState.transcriptionProgress}%</span>
                  </div>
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
              <div className="space-y-3">
                <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <div className="flex-1">
                    <p className="text-sm text-green-700 font-medium">
                      Proceso completado exitosamente
                    </p>
                    <p className="text-xs text-green-600">
                      Video en Google Drive y transcripción generada
                    </p>
                  </div>
                </div>
                
                {uploadState.transcript && (
                  <div className="space-y-3">
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-sm text-blue-700 font-medium">
                          Transcripción con Diarización:
                        </p>
                        <div className="flex gap-2">
                          <Button
                            variant={uploadState.showScriptFormat ? "default" : "outline"}
                            size="sm"
                            onClick={() => setUploadState(prev => ({ ...prev, showScriptFormat: true }))}
                          >
                            <Users className="h-3 w-3 mr-1" />
                            Script
                          </Button>
                          <Button
                            variant={!uploadState.showScriptFormat ? "default" : "outline"}
                            size="sm"
                            onClick={() => setUploadState(prev => ({ ...prev, showScriptFormat: false }))}
                          >
                            <FileText className="h-3 w-3 mr-1" />
                            Texto
                          </Button>
                        </div>
                      </div>
                      
                      <div className="max-h-40 overflow-y-auto">
                        {uploadState.showScriptFormat && uploadState.scriptSegments ? (
                          <div className="space-y-2">
                            {uploadState.scriptSegments.slice(0, 3).map((segment, index) => (
                              <div key={index} className="text-xs">
                                <span className="font-semibold text-blue-800">
                                  {segment.speaker_label} [{segment.start_time} - {segment.end_time}]:
                                </span>
                                <span className="text-blue-600 ml-2">
                                  {segment.text}
                                </span>
                              </div>
                            ))}
                            {uploadState.scriptSegments.length > 3 && (
                              <p className="text-xs text-blue-500 italic">
                                ...y {uploadState.scriptSegments.length - 3} segmentos más
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-blue-600 line-clamp-3">
                            {uploadState.transcript.substring(0, 200)}
                            {uploadState.transcript.length > 200 ? '...' : ''}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {!uploadState.isUploading && !uploadState.videoUrl && !uploadState.error && (
              <Button 
                onClick={uploadToGoogleDriveAndTranscribe} 
                className="w-full"
                disabled={disabled}
              >
                <Upload className="h-4 w-4 mr-2" />
                Subir a Google Drive y Transcribir
              </Button>
            )}
          </div>
        )}

        <input
          id="video-file-input"
          type="file"
          accept="video/*"
          onChange={handleFileInputChange}
          className="hidden"
          disabled={disabled}
        />
      </CardContent>
    </Card>
  );
});

VideoUpload.displayName = 'VideoUpload';

export default VideoUpload;
