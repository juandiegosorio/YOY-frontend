import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const CallToAction = () => {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    navigate('/login');
  };

  return (
    <section className="py-16 bg-gradient-to-br from-therapy-blue via-therapy-magenta to-therapy-teal">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-therapy-blue/30 rounded-3xl p-8 md:p-12 lg:p-16 text-center md:text-left md:flex md:items-center md:justify-between">
          <div className="md:max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              ¿Listo para mejorar tu práctica terapéutica?
            </h2>
            <p className="mt-4 text-lg text-white/90">
              Comienza a optimizar la gestión de tus sesiones hoy con YOY.
              Accede a la plataforma con tu invitación personalizada.
            </p>
          </div>
          <div className="mt-8 md:mt-0 md:flex md:flex-shrink-0 md:items-center">
            <Button 
              onClick={handleGetStarted}
              className="w-full md:w-auto bg-therapy-landingYellow hover:bg-therapy-landingYellow/90 text-gray-900 px-8 py-6 text-lg font-semibold"
            >
              Comenzar
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CallToAction;
