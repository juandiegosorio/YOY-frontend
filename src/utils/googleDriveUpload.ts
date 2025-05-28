// Google Drive API utility for video uploads
declare global {
  interface Window {
    gapi: any;
  }
}

interface UploadProgress {
  percentage: number;
  uploadedBytes: number;
  totalBytes: number;
}

interface UploadResult {
  success: boolean;
  fileId?: string;
  fileUrl?: string;
  error?: string;
}

interface GoogleDriveUploadOptions {
  file: File;
  fileName?: string;
  folderId?: string;
  onProgress?: (progress: UploadProgress) => void;
  chunkSize?: number;
}

class GoogleDriveUploader {
  private accessToken: string;
  private static readonly DRIVE_API_BASE = 'https://www.googleapis.com/upload/drive/v3/files';
  private static readonly CHUNK_SIZE = 256 * 1024; // 256KB chunks

  constructor(accessToken: string) {
    this.accessToken = accessToken;
  }

  /**
   * Upload a video file to Google Drive using resumable upload
   */
  async uploadVideo(options: GoogleDriveUploadOptions): Promise<UploadResult> {
    try {
      const {
        file,
        fileName = file.name,
        folderId,
        onProgress,
        chunkSize = GoogleDriveUploader.CHUNK_SIZE
      } = options;

      // Step 1: Initiate resumable upload session
      const uploadSession = await this.initiateUploadSession(file, fileName, folderId);
      if (!uploadSession.success || !uploadSession.uploadUrl) {
        return { success: false, error: uploadSession.error };
      }

      // Step 2: Upload file in chunks
      const uploadResult = await this.uploadFileInChunks(
        uploadSession.uploadUrl,
        file,
        chunkSize,
        onProgress
      );

      return uploadResult;
    } catch (error) {
      console.error('Upload error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown upload error'
      };
    }
  }

  /**
   * Step 1: Initiate resumable upload session
   */
  private async initiateUploadSession(
    file: File,
    fileName: string,
    folderId?: string
  ): Promise<{ success: boolean; uploadUrl?: string; error?: string }> {
    const metadata = {
      name: fileName,
      parents: folderId ? [folderId] : undefined,
      mimeType: file.type
    };

    const initRequest = {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': file.type,
        'X-Upload-Content-Length': file.size.toString()
      },
      body: JSON.stringify(metadata)
    };

    try {
      const response = await fetch(
        `${GoogleDriveUploader.DRIVE_API_BASE}?uploadType=resumable`,
        initRequest
      );

      if (!response.ok) {
        const errorData = await response.text();
        return { 
          success: false, 
          error: `Failed to initiate upload: ${response.status} ${errorData}` 
        };
      }

      const uploadUrl = response.headers.get('Location');
      if (!uploadUrl) {
        return { success: false, error: 'No upload URL received' };
      }

      return { success: true, uploadUrl };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  /**
   * Step 2: Upload file in chunks with progress tracking
   */
  private async uploadFileInChunks(
    uploadUrl: string,
    file: File,
    chunkSize: number,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<UploadResult> {
    let start = 0;
    const fileSize = file.size;

    while (start < fileSize) {
      const end = Math.min(start + chunkSize, fileSize);
      const chunk = file.slice(start, end);

      try {
        const chunkResult = await this.uploadChunk(uploadUrl, chunk, start, end - 1, fileSize);
        
        // Update progress
        if (onProgress) {
          onProgress({
            percentage: Math.round((end / fileSize) * 100),
            uploadedBytes: end,
            totalBytes: fileSize
          });
        }

        // If this was the final chunk and upload is complete
        if (chunkResult.complete && chunkResult.fileData) {
          const fileUrl = `https://drive.google.com/file/d/${chunkResult.fileData.id}/view`;
          return {
            success: true,
            fileId: chunkResult.fileData.id,
            fileUrl: fileUrl
          };
        }

        start = end;
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Chunk upload failed'
        };
      }
    }

    return { success: false, error: 'Upload completed but no file data received' };
  }

  /**
   * Upload a single chunk
   */
  private async uploadChunk(
    uploadUrl: string,
    chunk: Blob,
    start: number,
    end: number,
    totalSize: number
  ): Promise<{ complete: boolean; fileData?: any }> {
    const headers = {
      'Content-Range': `bytes ${start}-${end}/${totalSize}`,
      'Content-Length': chunk.size.toString()
    };

    const response = await fetch(uploadUrl, {
      method: 'PUT',
      headers,
      body: chunk
    });

    if (response.status === 308) {
      // Incomplete, continue with next chunk
      return { complete: false };
    } else if (response.status === 200 || response.status === 201) {
      // Upload complete
      const fileData = await response.json();
      return { complete: true, fileData };
    } else {
      const errorText = await response.text();
      throw new Error(`Upload chunk failed: ${response.status} ${errorText}`);
    }
  }

  /**
   * Create a folder in Google Drive if it doesn't exist
   */
  async createFolder(folderName: string, parentFolderId?: string): Promise<{ success: boolean; folderId?: string; error?: string }> {
    // First, check if folder already exists
    try {
      const searchQuery = `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
      const searchParams = new URLSearchParams({
        q: searchQuery,
        fields: 'files(id, name)'
      });

      if (parentFolderId) {
        searchParams.set('q', `${searchQuery} and '${parentFolderId}' in parents`);
      }

      const searchResponse = await fetch(
        `https://www.googleapis.com/drive/v3/files?${searchParams}`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`
          }
        }
      );

      if (searchResponse.ok) {
        const searchData = await searchResponse.json();
        if (searchData.files && searchData.files.length > 0) {
          return { success: true, folderId: searchData.files[0].id };
        }
      }

      // Folder doesn't exist, create it
      const metadata = {
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder',
        parents: parentFolderId ? [parentFolderId] : undefined
      };

      const createResponse = await fetch(
        'https://www.googleapis.com/drive/v3/files',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(metadata)
        }
      );

      if (!createResponse.ok) {
        const errorData = await createResponse.text();
        return { success: false, error: `Failed to create folder: ${createResponse.status} ${errorData}` };
      }

      const folderData = await createResponse.json();
      return { success: true, folderId: folderData.id };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Folder creation error'
      };
    }
  }
}

/**
 * Helper function to get Google access token from storage or authentication
 */
export const getGoogleAccessToken = (): string | null => {
  // Try to get token from localStorage (you might store it during login)
  return localStorage.getItem('google_access_token');
};

/**
 * Helper function to store Google access token
 */
export const setGoogleAccessToken = (token: string): void => {
  localStorage.setItem('google_access_token', token);
};

export { GoogleDriveUploader };
export type { UploadProgress, UploadResult, GoogleDriveUploadOptions };
