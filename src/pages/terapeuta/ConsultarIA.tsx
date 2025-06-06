
import AIChat from "@/components/AIChat";

const ConsultarIA = () => {
  return (
    <div className="flex flex-col h-[calc(100vh-12rem)]">
      <h1 className="text-2xl font-bold text-therapy-navy mb-6">Consultar IA</h1>
      
      <AIChat 
        title=""
        placeholder="Escribe tu consulta aquí..."
        className="flex-1"
      />
    </div>
  );
};

export default ConsultarIA;
