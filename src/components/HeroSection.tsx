import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const HeroSection = () => {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    navigate('/login');
  };

  const handleLearnMore = () => {
    navigate('/features');
  };

  return (
    <div className="relative overflow-hidden bg-[radial-gradient(circle_at_40%_50%,_#ff0000_0%,_#ff00ff_30%,_#9966ff_50%,_#0000ff_70%,_#99ccff_90%,_#cccccc_100%)] pt-16 pb-16 sm:pb-24 min-h-screen flex items-center">
      <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl animate-fade-in">
            Eleva tu práctica terapéutica con <span className="text-therapy-landingYellow">YOY</span>
          </h1>
          <p className="mt-6 text-lg leading-8 text-white animate-fade-in" style={{ animationDelay: "0.2s" }}>
            Una plataforma segura para almacenar, gestionar y analizar sesiones de terapia.
            Mejora la atención al paciente con análisis impulsados por IA y gestión fluida de sesiones.
          </p>
          <div className="mt-10 flex items-center justify-center gap-x-6 animate-fade-in" style={{ animationDelay: "0.4s" }}>
            <Button 
              onClick={handleGetStarted}
              className="bg-therapy-landingYellow hover:bg-therapy-landingYellow/90 text-gray-900 px-8 py-6 text-lg transition-colors font-semibold"
            >
              Comenzar
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button 
              onClick={handleLearnMore}
              variant="outline" 
              className="border-therapy-landingGray bg-therapy-landingGray text-gray-700 hover:bg-therapy-landingGray/80 hover:border-therapy-landingGray/80 px-8 py-6 text-lg font-semibold"
            >
              Saber Más
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeroSection;
