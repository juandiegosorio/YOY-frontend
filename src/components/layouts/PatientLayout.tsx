import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Calendar,
  Dumbbell,
  MessageSquare,
  LogOut,
  User as UserIcon
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import Footer from "@/components/Footer";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/components/ui/use-toast";

interface PatientLayoutProps {
  children: React.ReactNode;
}

export default function PatientLayout({ children }: PatientLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { logout } = useAuth();

  const handleLogout = () => {
    try {
      logout();
      navigate("/"); // Redirect to home page
      toast({
        title: "Sesión cerrada",
        description: "Has cerrado sesión correctamente",
      });
    } catch (error) {
      toast({
        title: "Error al cerrar sesión",
        description: "No se pudo cerrar sesión correctamente",
        variant: "destructive",
      });
      console.error("Error logging out:", error);
    }
  };

  const navLinks = [
    {
      title: "Sesiones Anteriores",
      path: "/dashboard/paciente/sesiones",
      icon: <Calendar className="h-5 w-5 mr-2" />
    },
    {
      title: "Ejercicios Sugeridos",
      path: "/dashboard/paciente/ejercicios",
      icon: <Dumbbell className="h-5 w-5 mr-2" />
    },
    {
      title: "Chat con IA",
      path: "/dashboard/paciente/chat-ia",
      icon: <MessageSquare className="h-5 w-5 mr-2" />
    },
  ];

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  // Get user profile picture from localStorage
  const userPicture = localStorage.getItem('user_picture') || '/placeholder.svg';
  // Get user name initials for avatar fallback
  const userName = localStorage.getItem('user_name') || 'Paciente';
  const userInitials = userName.split(' ').map(n => n[0]).join('').toUpperCase();

  return (
    <div className="flex flex-col min-h-screen">
      <header className="sticky top-0 z-30 w-full bg-[rgba(44,62,80,0.96)] text-white">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center">
              <Link to="/dashboard/paciente" className="text-2xl font-semibold text-white">
                YOY
              </Link>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex space-x-6">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={cn(
                    "flex items-center text-sm font-medium transition-colors hover:text-therapy-magenta",
                    location.pathname === link.path ||
                    (link.path.includes("sesiones") && location.pathname === "/dashboard/paciente")
                      ? "text-white"
                      : "text-white/80"
                  )}
                >
                  {link.icon}
                  {link.title}
                </Link>
              ))}
            </nav>

            <div className="flex items-center space-x-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="outline-none">
                    <Avatar>
                      <AvatarImage src={userPicture} alt="Perfil" />
                      <AvatarFallback className="bg-therapy-magenta text-white">{userInitials}</AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-white">
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard/paciente/perfil" className="flex items-center cursor-pointer">
                      <UserIcon className="mr-2 h-4 w-4" />
                      <span>Ver perfil</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-gray-200/70" />
                  <DropdownMenuItem onClick={handleLogout} className="flex items-center cursor-pointer">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Cerrar Sesión</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden">
              <button
                onClick={toggleMenu}
                className="p-2 rounded-md text-white hover:text-therapy-magenta focus:outline-none transition-colors"
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  {isMenuOpen ? (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  ) : (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  )}
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        <div className={`md:hidden transition-all duration-300 ease-in-out ${
          isMenuOpen
            ? "max-h-screen opacity-100"
            : "max-h-0 opacity-0 overflow-hidden"
        }`}>
          <div className="px-2 pt-2 pb-3 space-y-1 bg-therapy-blue border-b border-therapy-blue">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={cn(
                  "flex items-center px-3 py-2 rounded-md text-base font-medium",
                  location.pathname === link.path
                    ? "text-therapy-magenta bg-white/25"
                    : "text-white hover:text-therapy-magenta hover:bg-white/25"
                )}
                onClick={() => setIsMenuOpen(false)}
              >
                {link.icon}
                {link.title}
              </Link>
            ))}
            <Link
              to="/dashboard/paciente/perfil"
              className="flex items-center px-3 py-2 rounded-md text-base font-medium text-white hover:text-therapy-magenta hover:bg-white/25"
              onClick={() => setIsMenuOpen(false)}
            >
              <UserIcon className="h-5 w-5 mr-2" />
              Ver perfil
            </Link>
            <button
              onClick={handleLogout}
              className="flex w-full items-center px-3 py-2 rounded-md text-base font-medium text-white hover:text-therapy-magenta hover:bg-white/25"
            >
              <LogOut className="h-5 w-5 mr-2" />
              Cerrar Sesión
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-6 bg-therapy-softBlue">
        {children}
      </main>

      <Footer />
    </div>
  );
}
