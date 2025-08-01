import { Link } from "react-router-dom";

const Footer = () => {
  const currentYear = new Date().getFullYear();
  
  return (
    <footer className="bg-therapy-blue/90 backdrop-blur-sm text-white shadow-lg">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col items-center justify-center">
          <h2 className="text-2xl font-semibold mb-2 text-white">YOY</h2>
          <p className="text-white/95 text-sm">
            &copy; {currentYear} YOY. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
