// S3 API utility for exercise file uploads using presigned URLs
import { apiPost, apiDelete } from '@/lib/api';

interface UploadProgress {
  percentage: number;
  uploadedBytes: number;
  totalBytes: number;
}

interface UploadResult {
  success: boolean;
  fileKey?: string;
  fileUrl?: string;
  fileName?: string;  // Original filename
  error?: string;
}

interface S3UploadOptions {
  file: File;
  fileName?: string;
  therapistId?: string;
  onProgress?: (progress: UploadProgress) => void;
}

interface PresignedUrlResponse {
  upload_url: string;
  file_key: string;
  bucket_name: string;
  expires_at: string;
}

class S3ExerciseUploader {
  private static readonly API_BASE = '/aws-s3';

  /**
   * Upload an exercise file to S3
   */
  async uploadExerciseFile(options: S3UploadOptions): Promise<UploadResult> {
    try {
      const {
        file,
        fileName = file.name,
        therapistId,
        onProgress
      } = options;

      // Step 1: Get presigned URL for upload
      const presignedResult = await this.getPresignedUploadUrl(file, fileName, therapistId);
      if (!presignedResult.success || !presignedResult.uploadUrl || !presignedResult.fileKey) {
        throw new Error(presignedResult.error || 'Failed to get presigned URL');
      }

      // Step 2: Upload file using presigned URL
      const uploadResult = await this.uploadFileToS3(
        presignedResult.uploadUrl,
        file,
        therapistId,
        onProgress
      );

      if (uploadResult.success) {
        // Use the file URL and key from the backend response
        return {
          success: true,
          fileKey: uploadResult.fileKey || presignedResult.fileKey,
          fileUrl: uploadResult.fileUrl || this.generateFileUrl(presignedResult.fileKey),
          fileName: uploadResult.fileName || fileName  // Use original filename
        };
      }
      throw new Error(uploadResult.error || 'Upload failed');
    } catch (error) {
      console.error('S3 Exercise Upload error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown upload error'
      };
    }
  }

  private async getPresignedUploadUrl(
    file: File,
    fileName: string,
    therapistId?: string
  ): Promise<{ success: boolean; uploadUrl?: string; fileKey?: string; error?: string }> {
    try {
      const data: PresignedUrlResponse = await apiPost<PresignedUrlResponse>(
        `${S3ExerciseUploader.API_BASE}/presigned-upload-url`,
        {
          file_name: fileName,
          file_type: file.type,
          file_size: file.size,
          custom_path: `therapists/${therapistId}`
        }
      );

      return {
        success: true,
        uploadUrl: data.upload_url,
        fileKey: data.file_key
      };
    } catch (error) {
      console.error('Presigned URL request failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get presigned URL'
      };
    }
  }

  private async uploadFileToS3(
    presignedUrl: string,
    file: File,
    therapistId?: string,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<UploadResult> {
    try {
      
      // Use proxy upload through backend to avoid CORS issues
      const formData = new FormData();
      formData.append('file', file);
      
      // No custom_path needed - backend will use therapist structure
      
      const uploadUrl = `${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${S3ExerciseUploader.API_BASE}/proxy-upload`;
      
      const response = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Upload failed' }));
        throw new Error(errorData.detail || 'Upload failed');
      }

      const data = await response.json();
      
      // Simulate progress for proxy upload
      if (onProgress) {
        onProgress({
          percentage: 100,
          uploadedBytes: file.size,
          totalBytes: file.size
        });
      }

      return { 
        success: true,
        fileKey: data.file_key,
        fileUrl: data.file_url,
        fileName: data.file_name  // Include original filename from backend
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed'
      };
    }
  }

  private generateFileUrl(fileKey: string): string {
    // Generate a public URL for the file
    // This will be used for display/download
    return `/aws-s3/files/${fileKey}`;
  }

  /**
   * Get a presigned download URL for a file
   */
  async getDownloadUrl(fileKey: string): Promise<{ success: boolean; downloadUrl?: string; error?: string }> {
    try {
      const data = await apiPost<{ download_url: string }>(
        `${S3ExerciseUploader.API_BASE}/download-url`,
        { file_key: fileKey }
      );

      return {
        success: true,
        downloadUrl: data.download_url
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get download URL'
      };
    }
  }

  /**
   * Delete a file from S3
   */
  async deleteFile(fileKey: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Use fetch directly for DELETE with body since apiDelete doesn't support it
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${S3ExerciseUploader.API_BASE}/delete-file`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
        },
        body: JSON.stringify({ file_key: fileKey })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Failed to delete file' }));
        throw new Error(errorData.detail || 'Failed to delete file');
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete file'
      };
    }
  }
}

export const createS3ExerciseUploader = (): S3ExerciseUploader => {
  return new S3ExerciseUploader();
};

export type { UploadProgress, UploadResult, S3UploadOptions }; 