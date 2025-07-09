// S3 API utility for video uploads using presigned URLs
interface UploadProgress {
  percentage: number;
  uploadedBytes: number;
  totalBytes: number;
}

interface UploadResult {
  success: boolean;
  fileKey?: string;
  fileUrl?: string;
  error?: string;
}

interface S3UploadOptions {
  file: File;
  fileName?: string;
  customPath?: string; // For therapist/patient/filename structure
  onProgress?: (progress: UploadProgress) => void;
  chunkSize?: number;
}

interface PresignedUrlResponse {
  upload_url: string;
  file_key: string;
  bucket_name: string;
  expires_at: string;
}

class S3VideoUploader {
  private static readonly CHUNK_SIZE = 256 * 1024; // 256KB chunks
  private static readonly API_BASE = '/aws-s3'; // Our backend S3 router

  /**
   * Upload a video file to S3 (tries direct upload, falls back to proxy on CORS error)
   */
  async uploadVideo(options: S3UploadOptions): Promise<UploadResult> {
    try {
      const {
        file,
        fileName = file.name,
        customPath,
        onProgress,
        chunkSize = S3VideoUploader.CHUNK_SIZE
      } = options;

      // Try direct S3 upload first
      try {
        // Step 1: Get presigned URL for upload
        const presignedResult = await this.getPresignedUploadUrl(file, fileName, customPath);
        if (!presignedResult.success || !presignedResult.uploadUrl || !presignedResult.fileKey) {
          throw new Error(presignedResult.error || 'Failed to get presigned URL');
        }

        // Step 2: Upload file using presigned URL (direct to S3)
        const uploadResult = await this.uploadFileToS3(
          presignedResult.uploadUrl,
          file,
          onProgress
        );

        if (uploadResult.success) {
          // Generate public URL from file key
          const fileUrl = this.generateFileUrl(presignedResult.fileKey);
          return {
            success: true,
            fileKey: presignedResult.fileKey,
            fileUrl: fileUrl
          };
        }
        throw new Error(uploadResult.error || 'Direct upload failed');
      } catch (directUploadError) {
        // If direct upload fails with CORS, try proxy upload
        console.warn('Direct S3 upload failed, trying proxy upload:', directUploadError);
        return await this.uploadViaProxy(file, fileName, customPath, onProgress);
      }
    } catch (error) {
      console.error('S3 Upload error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown upload error'
      };
    }
  }

  /**
   * Upload via backend proxy (fallback for CORS issues)
   */
  private async uploadViaProxy(
    file: File,
    fileName: string,
    customPath?: string,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<UploadResult> {
    try {
      const { apiUploadFile } = await import('@/lib/api');
      
      const formData = new FormData();
      formData.append('file', file);
      if (customPath) {
        formData.append('custom_path', customPath);
      }

      // Simulate progress during upload
      if (onProgress) {
        const progressInterval = setInterval(() => {
          onProgress({
            percentage: 50,
            uploadedBytes: file.size * 0.5,
            totalBytes: file.size
          });
        }, 100);

        setTimeout(() => clearInterval(progressInterval), 1000);
      }

      const response = await apiUploadFile<{
        success: boolean;
        file_key: string;
        file_url: string;
        error?: string;
      }>('/aws-s3/proxy-upload', formData);

      if (onProgress) {
        onProgress({
          percentage: 100,
          uploadedBytes: file.size,
          totalBytes: file.size
        });
      }

      return {
        success: response.success,
        fileKey: response.file_key,
        fileUrl: response.file_url,
        error: response.error
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Proxy upload failed'
      };
    }
  }

  /**
   * Step 1: Get presigned URL from our backend using the existing API utility
   */
  private async getPresignedUploadUrl(
    file: File,
    fileName: string,
    customPath?: string
  ): Promise<{ success: boolean; uploadUrl?: string; fileKey?: string; error?: string }> {
    try {
      const requestBody = {
        file_name: fileName,
        content_type: file.type,
        ...(customPath && { custom_path: customPath })
      };

      // Use the existing API utility that handles authentication automatically
      const { apiPost } = await import('@/lib/api');
      const data: PresignedUrlResponse = await apiPost(`${S3VideoUploader.API_BASE}/presigned-upload-url`, requestBody);
      
      return { 
        success: true, 
        uploadUrl: data.upload_url,
        fileKey: data.file_key
      };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  /**
   * Step 2: Upload file directly to S3 using presigned URL
   */
  private async uploadFileToS3(
    presignedUrl: string,
    file: File,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<UploadResult> {
    try {
      // For smaller files, upload directly without chunking
      if (file.size <= S3VideoUploader.CHUNK_SIZE * 10) {
        return await this.uploadFileDirect(presignedUrl, file, onProgress);
      } else {
        // For larger files, we'd need multipart upload (more complex)
        // For now, let's use direct upload and handle large files later if needed
        return await this.uploadFileDirect(presignedUrl, file, onProgress);
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed'
      };
    }
  }

  /**
   * Direct upload to S3 presigned URL using existing apiRequest infrastructure
   */
  private async uploadFileDirect(
    presignedUrl: string,
    file: File,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<UploadResult> {
    try {
      // Create a custom fetch request for the presigned URL (external S3 endpoint)
      const response = await fetch(presignedUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': file.type,
        },
        body: file,
      });

      if (response.ok) {
        // Simulate progress completion for successful upload
        if (onProgress) {
          onProgress({
            percentage: 100,
            uploadedBytes: file.size,
            totalBytes: file.size
          });
        }
        return { success: true };
      } else {
        return { 
          success: false, 
          error: `Upload failed with status: ${response.status}` 
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed'
      };
    }
  }

  /**
   * Generate file URL using our backend endpoint that provides presigned download URLs
   */
  private generateFileUrl(fileKey: string): string {
    // Return the backend endpoint that will generate presigned download URLs
    return `/aws-s3/files/${fileKey}`;
  }

  // Remove the getAuthToken method since we're using the existing API utilities
  // that handle authentication automatically

  /**
   * Check upload status (if needed for resumable uploads)
   */
  async checkUploadStatus(fileKey: string): Promise<{ exists: boolean; error?: string }> {
    try {
      // Use the existing API utility that handles authentication automatically
      const { apiGet } = await import('@/lib/api');
      const data = await apiGet<{ objects?: { key: string }[] }>(`${S3VideoUploader.API_BASE}/bucket-contents?prefix=${encodeURIComponent(fileKey)}`);
      
      const exists = !!(data.objects && data.objects.some((obj) => obj.key === fileKey));
      return { exists };
    } catch (error) {
      return { 
        exists: false, 
        error: error instanceof Error ? error.message : 'Status check error'
      };
    }
  }
}

// Export utility functions
export const createS3VideoUploader = (): S3VideoUploader => {
  return new S3VideoUploader();
};

export type { UploadProgress, UploadResult, S3UploadOptions };
export { S3VideoUploader }; 