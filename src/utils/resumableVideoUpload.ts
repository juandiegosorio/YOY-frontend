// Resumable Video Upload Service for Session Drafts
import { GoogleDriveUploader, UploadProgress, UploadResult } from './googleDriveUpload';
import { updateSessionDraft, ArchivoVideoInfo } from '@/lib/api';
import { toast } from 'sonner';

export interface VideoUploadOptions {
  file: File;
  patientName: string;
  sessionNumber: number;
  sessionDate: string;
  numSpeakers: number;
  draftId: string;
  onProgress?: (progress: UploadProgress) => void;
  onStateChange?: (state: VideoUploadState) => void;
  accessToken: string;
}

export interface VideoUploadState {
  estado: 'iniciando' | 'subiendo' | 'completado' | 'fallido';
  progress: number;
  uploadedBytes: number;
  totalBytes: number;
  videoUrl?: string;
  fileKey?: string;  // Changed from fileId to fileKey for S3
  error?: string;
}

export class ResumableVideoUploadService {
  private static readonly CHUNK_SIZE = 256 * 1024; // 256KB chunks
  private static readonly MAIN_FOLDER_NAME = 'YOY - Videos de Sesiones';

  /**
   * Start a new video upload or resume an existing one
   */
  static async uploadVideo(options: VideoUploadOptions): Promise<VideoUploadState> {
    const {
      file,
      patientName,
      sessionNumber,
      sessionDate,
      numSpeakers,
      draftId,
      onProgress,
      onStateChange,
      accessToken
    } = options;

    try {
      // Initialize uploader
      const uploader = new GoogleDriveUploader(accessToken);
      
      // Update draft with initial upload state
      const initialVideoInfo: ArchivoVideoInfo = {
        estado_upload: 'iniciando',
        total_bytes: file.size,
        uploaded_bytes: 0,
        upload_progress: 0,
        file_name: file.name
      };

      await this.updateDraftVideoInfo(draftId, initialVideoInfo);

      // Notify state change
      const initialState: VideoUploadState = {
        estado: 'iniciando',
        progress: 0,
        uploadedBytes: 0,
        totalBytes: file.size
      };
      onStateChange?.(initialState);

      // Create folder structure
      const folderResult = await this.createFolderStructure(
        uploader,
        patientName,
        new Date(sessionDate).getFullYear().toString()
      );

      if (!folderResult.success) {
        throw new Error(folderResult.error || 'Failed to create folder structure');
      }

      // Generate file name
      const fileName = this.generateFileName(patientName, sessionNumber, sessionDate, file.name);

      // Start upload with progress tracking
      const uploadState: VideoUploadState = {
        estado: 'subiendo',
        progress: 0,
        uploadedBytes: 0,
        totalBytes: file.size
      };
      onStateChange?.(uploadState);

      // Upload with progress tracking
      const uploadResult = await uploader.uploadVideo({
        file,
        fileName,
        folderId: folderResult.folderId,
        chunkSize: this.CHUNK_SIZE,
        onProgress: async (progress) => {
          // Update local state
          uploadState.progress = progress.percentage;
          uploadState.uploadedBytes = progress.uploadedBytes;
          onProgress?.(progress);
          onStateChange?.(uploadState);

          // Update draft every 10% or every 5MB
          if (progress.percentage % 10 === 0 || progress.uploadedBytes % (5 * 1024 * 1024) === 0) {
            const videoInfo: ArchivoVideoInfo = {
              estado_upload: 'subiendo',
              total_bytes: file.size,
              uploaded_bytes: progress.uploadedBytes,
              upload_progress: progress.percentage,
              file_name: fileName
            };
            await this.updateDraftVideoInfo(draftId, videoInfo);
          }
        }
      });

      if (!uploadResult.success) {
        throw new Error(uploadResult.error || 'Upload failed');
      }

      // Upload completed successfully - save video URL and file ID to draft
      const completedVideoInfo: ArchivoVideoInfo = {
        estado_upload: 'completado',
        total_bytes: file.size,
        uploaded_bytes: file.size,
        upload_progress: 100,
        video_url: uploadResult.fileUrl,
        file_key: uploadResult.fileId,
        file_name: fileName
      };

      await this.updateDraftVideoInfo(draftId, completedVideoInfo);

      const completedState: VideoUploadState = {
        estado: 'completado',
        progress: 100,
        uploadedBytes: file.size,
        totalBytes: file.size,
        videoUrl: uploadResult.fileUrl,
        fileKey: uploadResult.fileId
      };

      onStateChange?.(completedState);
      toast.success('Video subido correctamente a Google Drive');

      return completedState;

    } catch (error) {
      console.error('Video upload error:', error);
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown upload error';
      
      // Update draft with error state
      const errorVideoInfo: ArchivoVideoInfo = {
        estado_upload: 'fallido',
        total_bytes: file.size,
        uploaded_bytes: 0,
        upload_progress: 0,
        file_name: file.name
      };

      await this.updateDraftVideoInfo(draftId, errorVideoInfo);

      const errorState: VideoUploadState = {
        estado: 'fallido',
        progress: 0,
        uploadedBytes: 0,
        totalBytes: file.size,
        error: errorMessage
      };

      onStateChange?.(errorState);
      toast.error(`Error en la subida: ${errorMessage}`);

      return errorState;
    }
  }

  /**
   * Resume an existing upload from draft info
   */
  static async resumeUpload(
    draftId: string,
    file: File,
    videoInfo: ArchivoVideoInfo,
    accessToken: string,
    onProgress?: (progress: UploadProgress) => void,
    onStateChange?: (state: VideoUploadState) => void
  ): Promise<VideoUploadState> {
    // TODO: Implement resume logic using the upload_url from videoInfo
    // This would involve checking the current upload status with Google Drive
    // and continuing from the last uploaded byte
    
    console.log('Resume upload not yet implemented', { draftId, videoInfo });
    
    // For now, return current state
    return {
      estado: videoInfo.estado_upload === 'borrador' ? 'fallido' : (videoInfo.estado_upload as VideoUploadState['estado']) || 'fallido',
      progress: videoInfo.upload_progress || 0,
      uploadedBytes: videoInfo.uploaded_bytes || 0,
      totalBytes: videoInfo.total_bytes || file.size,
      videoUrl: videoInfo.video_url,
              fileKey: videoInfo.file_key,
      error: 'Resume upload not yet implemented'
    };
  }

  /**
   * Check if video is already uploaded for a draft
   */
  static isVideoUploaded(videoInfo?: ArchivoVideoInfo): boolean {
    // Accept video as uploaded if we have estado_upload === 'completado' and video_url
    // file_key can be extracted from URL if missing
    const hasRequiredData = videoInfo?.estado_upload === 'completado' && videoInfo?.video_url;
    return !!hasRequiredData;
  }

  /**
   * Get video information from draft
   */
  static getVideoInfo(videoInfo?: ArchivoVideoInfo): { videoUrl?: string; fileKey?: string } | null {
    if (this.isVideoUploaded(videoInfo)) {
      let fileKey = videoInfo!.file_key;
      
      // Extract file key from S3 URL if missing
      if (!fileKey && videoInfo!.video_url?.includes('/aws-s3/files/')) {
        const pathParts = videoInfo!.video_url.split('/aws-s3/files/')[1];
        if (pathParts) {
          fileKey = pathParts;
        }
      }
      
      return {
        videoUrl: videoInfo!.video_url,
        fileKey: fileKey
      };
    }
    
    return null;
  }

  /**
   * Create folder structure for organizing videos
   */
  private static async createFolderStructure(
    uploader: GoogleDriveUploader,
    patientName: string,
    year: string
  ): Promise<{ success: boolean; folderId?: string; error?: string }> {
    try {
      // Create main folder
      const mainFolderResult = await uploader.createFolder(this.MAIN_FOLDER_NAME);
      if (!mainFolderResult.success) {
        return mainFolderResult;
      }

      // Create year folder
      const yearFolderResult = await uploader.createFolder(year, mainFolderResult.folderId);
      if (!yearFolderResult.success) {
        return yearFolderResult;
      }

      // Create patient folder
      const patientFolderResult = await uploader.createFolder(
        this.sanitizeFolderName(patientName),
        yearFolderResult.folderId
      );

      return patientFolderResult;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Folder creation failed'
      };
    }
  }

  /**
   * Generate standardized file name
   */
  private static generateFileName(
    patientName: string,
    sessionNumber: number,
    sessionDate: string,
    originalFileName: string
  ): string {
    const date = new Date(sessionDate);
    const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD
    const extension = originalFileName.split('.').pop() || 'mp4';
    const sanitizedName = this.sanitizeFolderName(patientName);
    
    return `${sanitizedName}_Sesion_${sessionNumber}_${dateStr}.${extension}`;
  }

  /**
   * Sanitize folder/file names for Google Drive
   */
  private static sanitizeFolderName(name: string): string {
    return name
      .replace(/[<>:"/\\|?*]/g, '_') // Replace invalid characters
      .replace(/\s+/g, '_') // Replace spaces with underscores
      .substring(0, 100); // Limit length
  }

  /**
   * Update draft with video upload info
   */
  private static async updateDraftVideoInfo(
    draftId: string,
    videoInfo: ArchivoVideoInfo
  ): Promise<void> {
    try {
      // We need to preserve existing datos_sesion when updating video info
      // Get current draft data first
      const { getProcessingProgress } = await import('@/lib/api');
      const currentDraft = await getProcessingProgress(draftId);
      
      // Build datos_sesion from current draft
      const datosSesion = {
        titulo: currentDraft.titulo || '',
        descripcion: currentDraft.descripcion || '',
        tipo_sesion_id: currentDraft.tipo_sesion_id || '',
        fecha: currentDraft.fecha || '',
        numero_sesion: currentDraft.numero_sesion || 1,
        num_voces: currentDraft.num_voces || 2,
        notas: currentDraft.notas || '',
        temas_importantes: currentDraft.temas_importantes || '',
        intencion: currentDraft.intencion || '',
        observaciones: currentDraft.observaciones || '',
        campos_datos: currentDraft.campos_datos || {}
      };
      
      await updateSessionDraft(draftId, {
        datos_sesion: datosSesion,
        archivo_video_info: videoInfo
      });
    } catch (error) {
      console.error('Failed to update draft with video info:', error);
      // Don't throw error to avoid interrupting upload flow
    }
  }

  /**
   * Update draft with video URL and file ID when upload completes
   */
  static async updateDraftWithVideoInfo(
    draftId: string,
    videoUrl: string,
    fileKey: string  // Changed from fileId to fileKey for S3
  ): Promise<void> {
    try {
      const { getProcessingProgress, updateSessionDraft } = await import('@/lib/api');
      const currentDraft = await getProcessingProgress(draftId);
      
      // Preserve current video info and add new video data
      const currentVideoInfo = currentDraft.archivo_video_info || {};
      const updatedVideoInfo: ArchivoVideoInfo = {
        ...currentVideoInfo,
        video_url: videoUrl,
        file_key: fileKey,
        estado_upload: 'completado',
        upload_progress: 100
      };
      
      // Build datos_sesion from current draft (preserve existing data)
      const datosSesion = {
        titulo: currentDraft.titulo || '',
        descripcion: currentDraft.descripcion || '',
        tipo_sesion_id: currentDraft.tipo_sesion_id || '',
        fecha: currentDraft.fecha || '',
        numero_sesion: currentDraft.numero_sesion || 1,
        num_voces: currentDraft.num_voces || 2,
        notas: currentDraft.notas || '',
        temas_importantes: currentDraft.temas_importantes || '',
        intencion: currentDraft.intencion || '',
        observaciones: currentDraft.observaciones || '',
        campos_datos: currentDraft.campos_datos || {}
      };

      await updateSessionDraft(draftId, {
        datos_sesion: datosSesion,
        archivo_video_info: updatedVideoInfo
      });
    } catch (error) {
      console.error('Failed to update draft with video info:', error);
      throw error; // Re-throw to let caller handle the error
    }
  }

  /**
   * Update draft with transcript and analysis information
   */
  static async updateDraftWithTranscriptAndAnalysis(
    draftId: string,
    transcript?: string,
    scriptText?: string,
    analysis?: string
  ): Promise<void> {
    try {
      const { getProcessingProgress, updateSessionDraft } = await import('@/lib/api');
      const currentDraft = await getProcessingProgress(draftId);
      
      // Preserve current video info and add transcript/analysis
      const currentVideoInfo = currentDraft.archivo_video_info || {};
      const updatedVideoInfo: ArchivoVideoInfo = {
        ...currentVideoInfo,
        ...(transcript && { transcript }),
        ...(scriptText && { script_text: scriptText }),
        ...(analysis && { analisis_ia: analysis })
      };
      
      // Build datos_sesion from current draft
      const datosSesion = {
        titulo: currentDraft.titulo || '',
        descripcion: currentDraft.descripcion || '',
        tipo_sesion_id: currentDraft.tipo_sesion_id || '',
        fecha: currentDraft.fecha || '',
        numero_sesion: currentDraft.numero_sesion || 1,
        num_voces: currentDraft.num_voces || 2,
        notas: currentDraft.notas || '',
        temas_importantes: currentDraft.temas_importantes || '',
        intencion: currentDraft.intencion || '',
        observaciones: currentDraft.observaciones || '',
        campos_datos: currentDraft.campos_datos || {}
      };
      
      await updateSessionDraft(draftId, {
        datos_sesion: datosSesion,
        archivo_video_info: updatedVideoInfo
      });
    } catch (error) {
      console.error('Failed to update draft with transcript/analysis:', error);
      throw error; // Re-throw to let caller handle the error
    }
  }

  /**
   * Get transcript and analysis from video info
   */
  static getTranscriptAndAnalysis(videoInfo?: ArchivoVideoInfo): { 
    transcript?: string; 
    scriptText?: string; 
    analysis?: string; 
  } {
    if (!videoInfo) return {};
    
    return {
      transcript: videoInfo.transcript,
      scriptText: videoInfo.script_text,
      analysis: videoInfo.analisis_ia
    };
  }

  /**
   * Start transcription for an already uploaded video
   */
  static async startTranscription(
    draftId: string,
    videoUrl: string,
    fileKey: string,  // Changed from fileId to fileKey for S3
    numSpeakers: number = 2
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // This would call the new backend endpoint for transcription
      const { apiPost } = await import('@/lib/api');
      
      const formData = new FormData();
      formData.append('draft_id', draftId);
      formData.append('video_url', videoUrl);
      formData.append('s3_file_key', fileKey);
      formData.append('num_voces', numSpeakers.toString());
      
      await apiPost('/sesiones/transcribe-draft-video', formData);
      
      toast.success('Transcripción iniciada correctamente');
      return { success: true };
      
    } catch (error) {
      console.error('Failed to start transcription:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error al iniciar transcripción';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  }
}

export default ResumableVideoUploadService; 