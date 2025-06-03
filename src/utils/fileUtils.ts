// Utility functions for file handling and Google Drive URL manipulation

export interface FileInfo {
  url: string;
  type: 'video' | 'image' | 'pdf' | 'document' | 'audio' | 'unknown';
  fileId: string | null;
  canPreview: boolean;
  canEmbed: boolean;
}

/**
 * Extract file ID from Google Drive URL
 */
export const extractGoogleDriveFileId = (url: string): string | null => {
  if (!url) return null;
  
  // Handle different Google Drive URL formats
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9-_]+)/,  // Standard share URL
    /id=([a-zA-Z0-9-_]+)/,          // Direct link format
    /\/d\/([a-zA-Z0-9-_]+)/,        // Short format
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }

  return null;
};

/**
 * Convert Google Drive URL to embeddable format
 */
export const getGoogleDriveEmbedUrl = (url: string, type: 'preview' | 'view' | 'download' = 'preview'): string | null => {
  const fileId = extractGoogleDriveFileId(url);
  if (!fileId) return null;

  switch (type) {
    case 'preview':
      return `https://drive.google.com/file/d/${fileId}/preview`;
    case 'view':
      return `https://drive.google.com/file/d/${fileId}/view`;
    case 'download':
      return `https://drive.google.com/uc?export=download&id=${fileId}`;
    default:
      return `https://drive.google.com/file/d/${fileId}/preview`;
  }
};

/**
 * Get direct image URL from Google Drive
 */
export const getGoogleDriveImageUrl = (url: string): string | null => {
  const fileId = extractGoogleDriveFileId(url);
  if (!fileId) return null;
  
  return `https://drive.google.com/uc?id=${fileId}`;
};

/**
 * Determine file type from URL or filename
 */
export const getFileType = (url: string, filename?: string): FileInfo['type'] => {
  const urlLower = url.toLowerCase();
  const filenameLower = filename?.toLowerCase() || '';
  
  // Video extensions
  if (urlLower.includes('video') || 
      /\.(mp4|avi|mov|wmv|flv|webm|mkv|m4v)($|\?|#)/i.test(urlLower) ||
      /\.(mp4|avi|mov|wmv|flv|webm|mkv|m4v)$/i.test(filenameLower)) {
    return 'video';
  }
  
  // Image extensions
  if (urlLower.includes('image') || 
      /\.(jpg|jpeg|png|gif|bmp|webp|svg)($|\?|#)/i.test(urlLower) ||
      /\.(jpg|jpeg|png|gif|bmp|webp|svg)$/i.test(filenameLower)) {
    return 'image';
  }
  
  // PDF
  if (urlLower.includes('pdf') || 
      /\.pdf($|\?|#)/i.test(urlLower) ||
      /\.pdf$/i.test(filenameLower)) {
    return 'pdf';
  }
  
  // Document extensions
  if (/\.(doc|docx|txt|rtf|odt)($|\?|#)/i.test(urlLower) ||
      /\.(doc|docx|txt|rtf|odt)$/i.test(filenameLower)) {
    return 'document';
  }
  
  // Audio extensions
  if (urlLower.includes('audio') || 
      /\.(mp3|wav|flac|aac|ogg|wma|m4a)($|\?|#)/i.test(urlLower) ||
      /\.(mp3|wav|flac|aac|ogg|wma|m4a)$/i.test(filenameLower)) {
    return 'audio';
  }
  
  return 'unknown';
};

/**
 * Analyze file URL and return comprehensive file information
 */
export const analyzeFileUrl = (url: string, filename?: string): FileInfo => {
  const type = getFileType(url, filename);
  const fileId = extractGoogleDriveFileId(url);
  const isGoogleDrive = fileId !== null;
  
  return {
    url,
    type,
    fileId,
    canPreview: isGoogleDrive && (type === 'video' || type === 'image' || type === 'pdf'),
    canEmbed: isGoogleDrive && (type === 'video' || type === 'pdf'),
  };
};

/**
 * Get appropriate preview URL based on file type
 */
export const getPreviewUrl = (fileInfo: FileInfo): string | null => {
  if (!fileInfo.canPreview) return null;
  
  switch (fileInfo.type) {
    case 'video':
    case 'pdf':
      return getGoogleDriveEmbedUrl(fileInfo.url, 'preview');
    case 'image':
      return getGoogleDriveImageUrl(fileInfo.url);
    default:
      return null;
  }
};

/**
 * Get human-readable file type name
 */
export const getFileTypeName = (type: FileInfo['type']): string => {
  switch (type) {
    case 'video': return 'Video';
    case 'image': return 'Imagen';
    case 'pdf': return 'PDF';
    case 'document': return 'Documento';
    case 'audio': return 'Audio';
    default: return 'Archivo';
  }
};

/**
 * Check if a URL is a valid Google Drive URL
 */
export const isGoogleDriveUrl = (url: string): boolean => {
  return url.includes('drive.google.com') && extractGoogleDriveFileId(url) !== null;
}; 