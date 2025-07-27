import { useState, useRef, useEffect } from "react";
import { Send, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { apiPost } from "@/lib/api";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

type Message = {
  id: number;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
};

interface AIChatProps {
  title?: string;
  placeholder?: string;
  patientId?: string; // If provided, chat will be patient-specific
  therapistId?: string; // If provided, chat will have therapist context
  initialMessage?: string;
  className?: string;
}

const AIChat = ({ 
  title = "Consultar IA", 
  placeholder = "Escribe tu consulta aquí...",
  patientId,
  therapistId,
  initialMessage,
  className = ""
}: AIChatProps) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  
  // Initialize with welcome message
  useEffect(() => {
    const welcomeMessage = initialMessage || (patientId 
      ? "Hola, soy tu asistente de IA especializado en este paciente. Puedo ayudarte con análisis específicos, recomendaciones terapéuticas y seguimiento de su progreso."
      : therapistId 
        ? "Hola, soy tu asistente de YOY. Tengo acceso a toda la información de tus pacientes y sesiones. ¿En qué puedo ayudarte hoy?"
        : "Hola, soy tu asistente de YOY. ¿En qué puedo ayudarte hoy? Puedes consultarme sobre tus pacientes, técnicas terapéuticas o cualquier otra duda profesional."
    );
    
    setMessages([{
      id: 1,
      content: welcomeMessage,
      role: 'assistant',
      timestamp: new Date(),
    }]);
  }, [patientId, therapistId, initialMessage]);
  
  // Scroll to bottom when messages change
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage: Message = {
      id: messages.length + 1,
      content: inputMessage,
      role: "user",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    const messageToSend = inputMessage;
    setInputMessage("");
    setIsLoading(true);

    try {
      const requestData: { message: string; patient_id?: string } = {
        message: messageToSend,
      };
      
      // Add patient_id if this is a patient-specific chat
      if (patientId) {
        requestData.patient_id = patientId;
      }

      // Use patient-specific endpoint for patients or regular endpoint for therapists
      const endpoint = (user?.role === 'paciente') ? "/ai-agent/patient-chat" : "/ai-agent/chat";
      
      const response = await apiPost<{
        response: string;
        user_type: string;
        timestamp: string;
      }>(endpoint, requestData);

      const assistantMessage: Message = {
        id: messages.length + 2,
        content: response.response,
        role: "assistant",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Error:", error);
      toast.error("Error al consultar la IA", {
        description: "Hubo un problema al comunicarse con el asistente.",
      });
      
      const errorMessage: Message = {
        id: messages.length + 2,
        content: "Lo siento, hubo un error al procesar tu consulta. Por favor, intenta nuevamente.",
        role: "assistant",
        timestamp: new Date(),
      };
      
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('es-ES', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className={`flex flex-col ${className}`}>
      <Card className="flex flex-col overflow-hidden">
        {title && (
          <CardHeader className="pb-3 flex-shrink-0">
            <CardTitle className="text-lg font-semibold text-therapy-navy flex items-center gap-2">
              <Bot className="h-5 w-5" />
              {title}
              {therapistId && (
                <span className="text-sm font-normal text-gray-500 ml-2">
                  (Contexto completo del terapeuta)
                </span>
              )}
              {patientId && (
                <span className="text-sm font-normal text-gray-500 ml-2">
                  (Consulta específica del paciente)
                </span>
              )}
            </CardTitle>
          </CardHeader>
        )}
        
        <div className="h-[400px] relative border-b">
          <ScrollArea ref={scrollAreaRef} className="h-full w-full p-4" type="auto">
            <div className="space-y-4 pr-4">
              {messages.map((message) => (
                <div 
                  key={message.id} 
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex max-w-[80%] ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div className={`px-4 py-3 rounded-lg ${
                      message.role === 'user' 
                        ? 'bg-therapy-teal text-white ml-2' 
                        : 'bg-gray-100 mr-2'
                    }`}>
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                      <p className={`text-xs mt-1 ${
                        message.role === 'user' 
                          ? 'text-white/70 text-right' 
                          : 'text-gray-500'
                      }`}>
                        {formatTime(message.timestamp)}
                      </p>
                    </div>
                    
                    <Avatar className="h-8 w-8 flex-shrink-0">
                      {message.role === 'user' ? (
                        <AvatarFallback className="bg-therapy-teal text-white text-xs">
                          TR
                        </AvatarFallback>
                      ) : (
                        <AvatarFallback className="bg-therapy-deep-purple text-white">
                          <Bot className="h-4 w-4" />
                        </AvatarFallback>
                      )}
                    </Avatar>
                  </div>
                </div>
              ))}
              
              {isLoading && (
                <div className="flex justify-start">
                  <div className="flex flex-row">
                    <Avatar className="h-8 w-8 flex-shrink-0">
                      <AvatarFallback className="bg-therapy-deep-purple text-white">
                        <Bot className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="bg-gray-100 rounded-lg p-3 ml-2">
                      <div className="flex space-x-2">
                        <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                        <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                        <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '600ms' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
        
        <CardContent className="p-4 border-t flex-shrink-0">
          <div className="flex gap-2">
            <Textarea
              placeholder={placeholder}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              className="min-h-[60px] resize-none"
              disabled={isLoading}
            />
            <Button 
              onClick={handleSendMessage} 
              disabled={!inputMessage.trim() || isLoading}
              className="self-end flex-shrink-0"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AIChat; 