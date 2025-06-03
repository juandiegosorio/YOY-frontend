import React, { useState } from 'react';
import { 
  Play, 
  Download, 
  ExternalLink, 
  FileText, 
  Image as ImageIcon, 
  Video, 
  VolumeX,
  AlertCircle,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { 
  analyzeFileUrl, 
  getPreviewUrl, 
  getFileTypeName, 
  getGoogleDriveEmbedUrl,
  extractGoogleDriveFileId,
  FileInfo 
} from '@/utils/fileUtils';

interface FilePreviewProps {
  url: string;
  filename?: string;
  title?: string;
  className?: string;
  showTitle?: boolean;
  showControls?: boolean;
  compact?: boolean;
}

const FilePreview: React.FC<FilePreviewProps> = ({
  url,
  filename,
  title,
  className = '',
  showTitle = true,
  showControls = true,
  compact = false
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  if (!url) {
    return null;
  }

  const fileInfo: FileInfo = analyzeFileUrl(url, filename);
  const fileId = extractGoogleDriveFileId(url);

  const handlePreviewError = () => {
    setPreviewError(true);
    setIsLoading(false);
  };

  const handlePreviewLoad = () => {
    setIsLoading(false);
    setPreviewError(false);
  };

  const renderPreviewContent = (isFullscreenMode = false) => {
    if (!fileId) {
      return (
        <div className="flex flex-col items-center justify-center p-8 bg-gray-50 rounded-lg">
          <AlertCircle className="h-12 w-12 text-red-400 mb-4" />
          <p className="text-red-600 text-sm mb-4">
            URL de Google Drive no válida
          </p>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => window.open(url, '_blank')}
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Abrir enlace original
          </Button>
        </div>
      );
    }

    if (previewError) {
      return (
        <div className="flex flex-col items-center justify-center p-8 bg-red-50 rounded-lg">
          <AlertCircle className="h-12 w-12 text-red-400 mb-4" />
          <p className="text-red-600 text-sm mb-4">
            Error al cargar la vista previa
          </p>
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.open(url, '_blank')}
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Abrir en Google Drive
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.open(`https://drive.google.com/uc?export=download&id=${fileId}`, '_blank')}
            >
              <Download className="h-4 w-4 mr-2" />
              Descargar
            </Button>
          </div>
        </div>
      );
    }

    // Video preview - embedded Google Drive video player
    if (fileInfo.type === 'video') {
      const height = compact && !isFullscreenMode ? '300px' : isFullscreenMode ? '100%' : '500px';
      const embedUrl = `https://drive.google.com/file/d/${fileId}/preview`;
      
      return (
        <div className="relative bg-black rounded-lg overflow-hidden" style={{ height }}>
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
              <div className="flex flex-col items-center text-white">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mb-4"></div>
                <p className="text-sm">Cargando video...</p>
              </div>
            </div>
          )}
          <iframe
            src={embedUrl}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            onLoad={handlePreviewLoad}
            onError={handlePreviewError}
            style={{ display: isLoading ? 'none' : 'block' }}
            title={title || filename || 'Video'}
          />
        </div>
      );
    }

    // Image preview - direct image display
    if (fileInfo.type === 'image') {
      const imageUrl = `https://drive.google.com/uc?id=${fileId}`;
      
      return (
        <div className="relative">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg min-h-[200px]">
              <div className="flex flex-col items-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
                <p className="text-sm text-gray-600">Cargando imagen...</p>
              </div>
            </div>
          )}
          <img
            src={imageUrl}
            alt={filename || title || 'Imagen'}
            className={`w-full h-auto object-contain rounded-lg ${
              compact && !isFullscreenMode ? 'max-h-[300px]' : 'max-h-[500px]'
            }`}
            onLoad={handlePreviewLoad}
            onError={handlePreviewError}
            style={{ display: isLoading ? 'none' : 'block' }}
          />
        </div>
      );
    }

    // PDF preview - embedded Google Drive PDF viewer
    if (fileInfo.type === 'pdf') {
      const height = compact && !isFullscreenMode ? '400px' : isFullscreenMode ? '100%' : '600px';
      const embedUrl = `https://drive.google.com/file/d/${fileId}/preview`;
      
      return (
        <div className="relative bg-gray-100 rounded-lg overflow-hidden" style={{ height }}>
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex flex-col items-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mb-4"></div>
                <p className="text-sm text-gray-600">Cargando PDF...</p>
              </div>
            </div>
          )}
          <iframe
            src={embedUrl}
            className="w-full h-full border-0"
            onLoad={handlePreviewLoad}
            onError={handlePreviewError}
            style={{ display: isLoading ? 'none' : 'block' }}
            title={title || filename || 'PDF'}
          />
        </div>
      );
    }

    // Fallback for other file types
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-gray-50 rounded-lg">
        <div className="text-gray-400 mb-4">
          {fileInfo.type === 'audio' && <VolumeX className="h-12 w-12" />}
          {fileInfo.type === 'document' && <FileText className="h-12 w-12" />}
          {fileInfo.type === 'unknown' && <FileText className="h-12 w-12" />}
        </div>
        <p className="text-gray-600 text-sm mb-4 text-center">
          Vista previa no disponible para archivos de tipo {getFileTypeName(fileInfo.type)}
        </p>
        <div className="flex space-x-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => window.open(url, '_blank')}
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Abrir en Google Drive
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => window.open(`https://drive.google.com/uc?export=download&id=${fileId}`, '_blank')}
          >
            <Download className="h-4 w-4 mr-2" />
            Descargar
          </Button>
        </div>
      </div>
    );
  };

  const renderControls = () => {
    if (!showControls) return null;

    const canPreview = fileInfo.type === 'video' || fileInfo.type === 'image' || fileInfo.type === 'pdf';

    // Only show fullscreen button if content can be previewed and no errors
    if (canPreview && !previewError && fileId) {
      return (
        <div className="flex items-center space-x-2 mt-4">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setIsFullscreen(true)}
          >
            <Maximize2 className="h-4 w-4 mr-2" />
            Pantalla completa
          </Button>
        </div>
      );
    }

    // If we can't preview or there's an error, don't show any controls
    // (the external buttons are already shown in the fallback content)
    return null;
  };

  if (compact) {
    return (
      <div className={`w-full ${className}`}>
        {showTitle && (
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              {fileInfo.type === 'video' && <Video className="h-4 w-4 text-blue-600" />}
              {fileInfo.type === 'image' && <ImageIcon className="h-4 w-4 text-green-600" />}
              {fileInfo.type === 'pdf' && <FileText className="h-4 w-4 text-red-600" />}
              {fileInfo.type === 'audio' && <VolumeX className="h-4 w-4 text-purple-600" />}
              {(fileInfo.type === 'document' || fileInfo.type === 'unknown') && <FileText className="h-4 w-4 text-gray-600" />}
              <span className="text-sm font-medium">{title || filename || 'Archivo'}</span>
              <Badge variant="outline" className="text-xs">
                {getFileTypeName(fileInfo.type)}
              </Badge>
            </div>
          </div>
        )}
        
        {renderPreviewContent(false)}
        {renderControls()}

        {/* Fullscreen Dialog */}
        <Dialog open={isFullscreen} onOpenChange={setIsFullscreen}>
          <DialogContent className="max-w-7xl w-[95vw] h-[95vh] p-2">
            <DialogHeader className="pb-2">
              <DialogTitle className="flex items-center justify-between text-lg">
                <span>{title || filename || 'Vista previa del archivo'}</span>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setIsFullscreen(false)}
                >
                  <Minimize2 className="h-4 w-4" />
                </Button>
              </DialogTitle>
            </DialogHeader>
            <div className="flex-1 h-full overflow-hidden">
              {renderPreviewContent(true)}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <Card className={`w-full ${className}`}>
      {showTitle && (
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            {fileInfo.type === 'video' && <Video className="h-5 w-5 text-blue-600" />}
            {fileInfo.type === 'image' && <ImageIcon className="h-5 w-5 text-green-600" />}
            {fileInfo.type === 'pdf' && <FileText className="h-5 w-5 text-red-600" />}
            {fileInfo.type === 'audio' && <VolumeX className="h-5 w-5 text-purple-600" />}
            {(fileInfo.type === 'document' || fileInfo.type === 'unknown') && <FileText className="h-5 w-5 text-gray-600" />}
            <span>{title || filename || 'Archivo adjunto'}</span>
            <Badge variant="outline">
              {getFileTypeName(fileInfo.type)}
            </Badge>
          </CardTitle>
        </CardHeader>
      )}
      
      <CardContent>
        {renderPreviewContent(false)}
        {renderControls()}
      </CardContent>

      {/* Fullscreen Dialog */}
      <Dialog open={isFullscreen} onOpenChange={setIsFullscreen}>
        <DialogContent className="max-w-7xl w-[95vw] h-[95vh] p-2">
          <DialogHeader className="pb-2">
            <DialogTitle className="flex items-center justify-between text-lg">
              <span>{title || filename || 'Vista previa del archivo'}</span>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setIsFullscreen(false)}
              >
                <Minimize2 className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 h-full overflow-hidden">
            {renderPreviewContent(true)}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default FilePreview; 