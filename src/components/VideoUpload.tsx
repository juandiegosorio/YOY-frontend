import React, { useState, useCallback, useImperativeHandle, forwardRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, Video, X, CheckCircle, AlertCircle, Users, FileText, Play } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import { apiUploadFile, EnhancedTranscriptionResponse, ScriptSegment } from '@/lib/api';
import { S3VideoUploader, UploadProgress, UploadResult, createS3VideoUploader } from '@/utils/s3VideoUpload';

/**
 * VideoUpload Component - Separated Upload and Transcription
 * 
 * Usage Example:
 * ```tsx
 * const [draftVideoInfo, setDraftVideoInfo] = useState(null);
 * 
 * <VideoUpload
 *   onVideoUploaded={(videoUrl, fileId) => {
 *     // Save video URL to draft
 *     setDraftVideoInfo({ video_url: videoUrl, file_id: fileId });
 *   }}
 *   onUploadComplete={(videoUrl, fileId, transcript, scriptSegments, scriptText) => {
 *     // Handle completed transcription
 *     console.log('Transcription completed:', transcript);
 *   }}
 *   existingVideoUrl={draftVideoInfo?.video_url}
 *   existingFileId={draftVideoInfo?.file_id}
 *   patientName="John Doe"
 *   sessionDate="2024-01-15"
 *   sessionNumber={1}
 *   numSpeakers={2}
 * />
 * ```
 */

interface VideoUploadProps {
  onUploadComplete: (videoUrl: string, fileKey: string, transcript?: string, scriptSegments?: ScriptSegment[], scriptText?: string) => void;
  onUploadStart?: () => void;
  onUploadError?: (error: string) => void;
  onVideoUploaded?: (videoUrl: string, fileKey: string) => void;
  patientName?: string;
  sessionDate?: string;
  sessionNumber?: number;
  sessionType?: string;
  numSpeakers?: number;
  disabled?: boolean;
  existingVideoUrl?: string;
  existingFileKey?: string; // Changed from existingFileId to existingFileKey
  existingTranscript?: string;
  existingAnalysis?: string;
  // New props for S3 structure
  therapistId?: string;
  patientId?: string;
}

export interface VideoUploadRef {
  resetUpload: () => void;
}

interface UploadState {
  isUploading: boolean;
  isS3Uploading: boolean; // Changed from isDriveUploading
  isTranscribing: boolean;
  progress: number;
  s3Progress: number; // Changed from driveProgress
  transcriptionProgress: number;
  error: string | null;
  videoUrl: string | null;
  fileKey: string | null; // Changed from fileId
  fileName: string | null;
  transcript: string | null;
  scriptSegments: ScriptSegment[] | null;
  scriptText: string | null;
  uploadedBytes: number;
  totalBytes: number;
  showScriptFormat: boolean;
  videoUploaded: boolean;
  transcriptionCompleted: boolean;
}

const VideoUpload = forwardRef<VideoUploadRef, VideoUploadProps>(({
  onUploadComplete,
  onUploadStart,
  onUploadError,
  onVideoUploaded,
  patientName = '',
  sessionDate = '',
  sessionNumber,
  sessionType,
  numSpeakers,
  disabled = false,
  existingVideoUrl,
  existingFileKey, // Changed from existingFileId
  existingTranscript,
  existingAnalysis,
  therapistId,
  patientId
}, ref) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>({
    isUploading: false,
    isS3Uploading: false, // Changed from isDriveUploading
    isTranscribing: false,
    progress: 0,
    s3Progress: 0, // Changed from driveProgress
    transcriptionProgress: 0,
    error: null,
    videoUrl: null,
    fileKey: null, // Changed from fileId
    fileName: null,
    transcript: null,
    scriptSegments: null,
    scriptText: null,
    uploadedBytes: 0,
    totalBytes: 0,
    showScriptFormat: false,
    videoUploaded: false,
    transcriptionCompleted: false
  });
  const [dragActive, setDragActive] = useState(false);

  // Check if video is already uploaded on component mount
  useEffect(() => {
    if (existingVideoUrl) {
      setUploadState(prev => ({
        ...prev,
        videoUploaded: true,
        videoUrl: existingVideoUrl,
        fileKey: existingFileKey || null, // Changed from fileId
        progress: 100,
        s3Progress: 100, // Changed from driveProgress
        transcript: existingTranscript || null,
        scriptText: existingTranscript || null, // Use existing transcript as script text
        transcriptionCompleted: !!existingTranscript,
        transcriptionProgress: existingTranscript ? 100 : 0
      }));
    }
  }, [existingVideoUrl, existingFileKey, existingTranscript]); // Updated dependency

  const resetUploadState = useCallback(() => {
    setUploadState({
      isUploading: false,
      isS3Uploading: false, // Changed from isDriveUploading
      isTranscribing: false,
      progress: 0,
      s3Progress: 0, // Changed from driveProgress
      transcriptionProgress: 0,
      error: null,
      videoUrl: null,
      fileKey: null, // Changed from fileId
      fileName: null,
      transcript: null,
      scriptSegments: null,
      scriptText: null,
      uploadedBytes: 0,
      totalBytes: 0,
      showScriptFormat: false,
      videoUploaded: false,
      transcriptionCompleted: false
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

    // Don't allow file drop if video is already uploaded
    if (uploadState.videoUploaded) {
      return;
    }

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFileSelect(files[0]);
    }
  }, [uploadState.videoUploaded]);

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

  const uploadToS3 = async () => {
    if (!selectedFile) {
      toast({
        title: "Error",
        description: "Por favor selecciona un archivo primero",
        variant: "destructive"
      });
      return;
    }

    if (!therapistId || !patientId) {
      toast({
        title: "Error de configuración",
        description: "Información de terapeuta y paciente requerida",
        variant: "destructive"
      });
      if (onUploadError) {
        onUploadError('Missing therapist or patient information');
      }
      return;
    }

    setUploadState(prev => ({ ...prev, isUploading: true, isS3Uploading: true, error: null }));
    if (onUploadStart) {
      onUploadStart();
    }

    try {
      const uploader = createS3VideoUploader();
      
      // Create custom path following therapist/patient/filename structure
      const fileName = generateFileName(selectedFile.name);
      const customPath = `${therapistId}/${patientId}`;
      
      const s3Result: UploadResult = await uploader.uploadVideo({
        file: selectedFile,
        fileName,
        customPath,
        onProgress: (progress: UploadProgress) => {
          setUploadState(prev => ({
            ...prev,
            s3Progress: progress.percentage,
            uploadedBytes: progress.uploadedBytes,
            totalBytes: progress.totalBytes,
            progress: progress.percentage
          }));
        }
      });

      if (!s3Result.success || !s3Result.fileUrl || !s3Result.fileKey) {
        throw new Error(s3Result.error || 'S3 upload failed');
      }


      
      setUploadState(prev => ({ 
        ...prev, 
        isUploading: false,
        isS3Uploading: false, 
        s3Progress: 100,
        progress: 100,
        videoUrl: s3Result.fileUrl!,
        fileKey: s3Result.fileKey!,
        fileName,
        videoUploaded: true
      }));

      toast({
        title: "Video subido exitosamente",
        description: "El video se ha subido a S3 correctamente. Ahora puedes generar la transcripción.",
      });

      // Notify parent component about successful video upload
      if (onVideoUploaded) {
        onVideoUploaded(s3Result.fileUrl!, s3Result.fileKey!);
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      setUploadState(prev => ({
        ...prev,
        isUploading: false,
        isS3Uploading: false,
        error: errorMessage,
        progress: 0
      }));

      toast({
        title: "Error en la subida",
        description: errorMessage,
        variant: "destructive"
      });

      if (onUploadError) {
        onUploadError(errorMessage);
      }
    }
  };

  const transcribeVideo = async () => {
    if (!uploadState.videoUrl || !uploadState.fileKey) {
      toast({
        title: "Error",
        description: "Primero debes subir un video",
        variant: "destructive"
      });
      return;
    }

    setUploadState(prev => ({ ...prev, isTranscribing: true, transcriptionProgress: 0 }));

    try {
      const formData = new FormData();
      formData.append('s3_url', uploadState.videoUrl);
      formData.append('s3_file_key', uploadState.fileKey);
      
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

      // Use new S3-only transcription endpoint
      const transcriptionResult = await apiUploadFile<EnhancedTranscriptionResponse>('/sesiones/transcribe-from-s3', formData);

      clearInterval(transcriptionInterval);

      if (transcriptionResult.status === 'completed') {
        setUploadState(prev => ({
          ...prev,
          isTranscribing: false,
          transcriptionProgress: 100,
          transcript: transcriptionResult.transcript,
          scriptSegments: transcriptionResult.script_segments,
          scriptText: transcriptionResult.script_text,
          transcriptionCompleted: true
        }));

        toast({
          title: "¡Transcripción completada!",
          description: "La transcripción con diarización se ha generado correctamente"
        });

        onUploadComplete(uploadState.videoUrl, uploadState.fileKey, transcriptionResult.transcript, transcriptionResult.script_segments, transcriptionResult.script_text);
      } else {
        throw new Error('Enhanced transcription failed with status: ' + transcriptionResult.status);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      setUploadState(prev => ({
        ...prev,
        isTranscribing: false,
        error: errorMessage,
        transcriptionProgress: 0
      }));

      toast({
        title: "Error en la transcripción",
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

  // Show video already uploaded message if existing video URL
  if (uploadState.videoUploaded && !selectedFile) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="h-5 w-5" />
            Video de Sesión
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
                      <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <div className="flex-1">
                <p className="text-sm text-green-700 font-medium">
                  Video ya subido a S3
                </p>
                <p className="text-xs text-green-600">
                  {uploadState.transcriptionCompleted 
                    ? "Video y transcripción ya disponibles" 
                    : "El video está listo para transcripción"}
                </p>
              </div>
            </div>

          {!uploadState.transcriptionCompleted && (
            <Button 
              onClick={transcribeVideo} 
              className="w-full"
              disabled={disabled || uploadState.isTranscribing}
            >
              {uploadState.isTranscribing ? (
                <>
                  <FileText className="h-4 w-4 mr-2 animate-spin" />
                  Generando transcripción... {uploadState.transcriptionProgress}%
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Generar Transcripción
                </>
              )}
            </Button>
          )}

          {uploadState.isTranscribing && (
            <div className="space-y-2">
              <Progress value={uploadState.transcriptionProgress} className="w-full" />
              <p className="text-xs text-gray-500 text-center">
                Procesando transcripción... {uploadState.transcriptionProgress}%
              </p>
            </div>
          )}

          {uploadState.transcript && uploadState.transcriptionCompleted && (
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

          {uploadState.error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <p className="text-sm text-red-700">{uploadState.error}</p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Video className="h-5 w-5" />
          Subir Video de Sesión
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!selectedFile && !uploadState.videoUploaded ? (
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
            onClick={() => !disabled && !uploadState.videoUploaded && document.getElementById('video-file-input')?.click()}
          >
            <Upload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="text-lg font-medium mb-2">
              Arrastra un video aquí o haz clic para seleccionar
            </p>
            <p className="text-sm text-gray-500">
              Formatos soportados: MP4, AVI, MOV, WMV (máx. 2GB)
            </p>
            <p className="text-xs text-blue-600 mt-2">
              Primero se subirá a S3, luego podrás generar la transcripción
            </p>
          </div>
        ) : selectedFile ? (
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
              {!uploadState.isUploading && !uploadState.videoUploaded && (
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
                  <span>Subiendo a S3...</span>
                  <span>{uploadState.s3Progress}%</span>
                </div>
                <Progress value={uploadState.s3Progress} className="w-full" />
                
                <div className="flex justify-between text-xs text-gray-500">
                  <span>{formatFileSize(uploadState.uploadedBytes)} subidos</span>
                  <span>{formatFileSize(uploadState.totalBytes)} total</span>
                </div>
              </div>
            )}

            {uploadState.videoUploaded && !uploadState.isTranscribing && !uploadState.transcriptionCompleted && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <div className="flex-1">
                                      <p className="text-sm text-green-700 font-medium">
                    Video subido exitosamente a S3
                  </p>
                  <p className="text-xs text-green-600">
                    Ahora puedes generar la transcripción
                  </p>
                  </div>
                </div>
                
                <Button 
                  onClick={transcribeVideo} 
                  className="w-full"
                  disabled={disabled}
                >
                  <Play className="h-4 w-4 mr-2" />
                  Generar Transcripción
                </Button>
              </div>
            )}

            {uploadState.isTranscribing && (
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span>Generando transcripción...</span>
                  <span>{uploadState.transcriptionProgress}%</span>
                </div>
                <Progress value={uploadState.transcriptionProgress} className="w-full" />
              </div>
            )}

            {uploadState.error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle className="h-5 w-5 text-red-500" />
                <p className="text-sm text-red-700">{uploadState.error}</p>
              </div>
            )}

            {uploadState.transcript && uploadState.transcriptionCompleted && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <div className="flex-1">
                    <p className="text-sm text-green-700 font-medium">
                      Proceso completado exitosamente
                    </p>
                    <p className="text-xs text-green-600">
                      Video en S3 y transcripción generada
                    </p>
                  </div>
                </div>
                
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

            {!uploadState.isUploading && !uploadState.videoUploaded && !uploadState.error && (
              <Button 
                onClick={uploadToS3} 
                className="w-full"
                disabled={disabled}
              >
                <Upload className="h-4 w-4 mr-2" />
                Subir a S3
              </Button>
            )}
          </div>
        ) : null}

        <input
          id="video-file-input"
          type="file"
          accept="video/*"
          onChange={handleFileInputChange}
          className="hidden"
          disabled={disabled || uploadState.videoUploaded}
        />
      </CardContent>
    </Card>
  );
});

VideoUpload.displayName = 'VideoUpload';

export default VideoUpload;
