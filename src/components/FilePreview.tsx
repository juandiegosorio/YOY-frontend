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

  if (!url) {
    return null;
  }

  const renderPreviewContent = (isFullscreenMode = false) => {
    // Check if this is an S3 URL (videos stored in S3)
    const isS3Url = url.startsWith('/aws-s3/files/');
    
    if (isS3Url) {
      return (
        <div className="flex flex-col items-center justify-center p-8 bg-blue-50 rounded-lg">
          <Video className="h-12 w-12 text-blue-600 mb-4" />
          <p className="text-blue-800 text-sm mb-4 text-center">
            Video almacenado en servidor seguro
          </p>
          <p className="text-blue-600 text-xs mb-4 text-center">
            Este video está disponible para descarga desde la sección de detalles de la sesión
          </p>
        </div>
      );
    }
    
    // For any other URLs, show a generic message
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-gray-50 rounded-lg">
        <FileText className="h-12 w-12 text-gray-400 mb-4" />
        <p className="text-gray-600 text-sm mb-4 text-center">
          Archivo no disponible
        </p>
        <p className="text-gray-500 text-xs text-center">
          Este archivo ya no está disponible o ha sido movido
        </p>
      </div>
    );
  };

  const renderControls = () => {
    if (!showControls) return null;

    // Only show fullscreen button for S3 URLs that can be previewed
    const isS3Url = url.startsWith('/aws-s3/files/');
    if (isS3Url) {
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

    return null;
  };

  const getFileIcon = () => {
    if (url.startsWith('/aws-s3/files/')) {
      return <Video className="h-4 w-4 text-blue-600" />;
    }
    return <FileText className="h-4 w-4 text-gray-600" />;
  };

  const getFileIconLarge = () => {
    if (url.startsWith('/aws-s3/files/')) {
      return <Video className="h-5 w-5 text-blue-600" />;
    }
    return <FileText className="h-5 w-5 text-gray-600" />;
  };

  const getFileTypeName = () => {
    if (url.startsWith('/aws-s3/files/')) {
      return "Video";
    }
    return "Archivo";
  };

  if (compact) {
    return (
      <div className={`w-full ${className}`}>
        {showTitle && (
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              {getFileIcon()}
              <span className="text-sm font-medium">{title || filename || 'Archivo'}</span>
              <Badge variant="outline" className="text-xs">
                {getFileTypeName()}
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
            {getFileIconLarge()}
            <span>{title || filename || 'Archivo adjunto'}</span>
            <Badge variant="outline">
              {getFileTypeName()}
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