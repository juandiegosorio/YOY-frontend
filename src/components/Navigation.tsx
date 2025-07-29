import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";

export default function Navigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="fixed top-0 z-50 w-full bg-[rgba(44,62,80,0.96)] text-white shadow-lg">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center">
            <span className="text-2xl font-semibold text-white drop-shadow-sm">YOY</span>
          </Link>
          
          {/* Desktop Navigation */}
          <div className="hidden md:block">
            <div className="flex items-center space-x-4">
              <Link to="/" className="text-white hover:text-therapy-magenta px-3 py-2 rounded-md text-sm font-medium transition-colors">Inicio</Link>
              <Link to="/features" className="text-white hover:text-therapy-magenta px-3 py-2 rounded-md text-sm font-medium transition-colors">Características</Link>
              <Link to="/about" className="text-white hover:text-therapy-magenta px-3 py-2 rounded-md text-sm font-medium transition-colors">Nosotros</Link>
              <Link to="/contact" className="text-white hover:text-therapy-magenta px-3 py-2 rounded-md text-sm font-medium transition-colors">Contacto</Link>

              {user ? (
                <>
                  <div className="flex items-center space-x-4">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.avatar_url || user.foto_perfil || "/placeholder.svg"} />
                      <AvatarFallback>
                        <User className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                    <Button variant="outline" className="border-white/70 text-white bg-white/25 hover:bg-therapy-magenta hover:border-therapy-magenta hover:text-white backdrop-blur-sm" onClick={handleLogout}>
                      Cerrar Sesión
                    </Button>
                    <Link
                      to={user.role === "terapeuta" ? "/dashboard/terapeuta" : "/dashboard/paciente"}
                      className="bg-therapy-magenta hover:bg-therapy-magenta/90 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors backdrop-blur-sm"
                    >
                      Dashboard
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <Link to="/login">
                    <Button
                      variant="outline"
                      className="border-white/70 text-white bg-white/25 hover:bg-therapy-magenta hover:border-therapy-magenta hover:text-white transition-colors backdrop-blur-sm"
                    >
                      Iniciar Sesión
                    </Button>
                  </Link>
                  {/* Register button temporarily disabled - only invited users can register */}
                  {/* <Link to="/register">
                    <Button
                      className="bg-therapy-magenta hover:bg-therapy-magenta/90 text-white backdrop-blur-sm"
                    >
                      Registrarse
                    </Button>
                  </Link> */}
                </>
              )}
            </div>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <button
              onClick={toggleMenu}
              className="p-2 rounded-md text-white hover:text-therapy-magenta focus:outline-none transition-colors"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 bg-therapy-blue shadow-lg">
            <Link to="/" className="block px-3 py-2 rounded-md text-base font-medium text-white hover:text-therapy-magenta hover:bg-white/25 transition-colors">Inicio</Link>
            <Link to="/features" className="block px-3 py-2 rounded-md text-base font-medium text-white hover:text-therapy-magenta hover:bg-white/25 transition-colors">Características</Link>
            <Link to="/about" className="block px-3 py-2 rounded-md text-base font-medium text-white hover:text-therapy-magenta hover:bg-white/25 transition-colors">Nosotros</Link>
            <Link to="/contact" className="block px-3 py-2 rounded-md text-base font-medium text-white hover:text-therapy-magenta hover:bg-white/25 transition-colors">Contacto</Link>

            {user ? (
              <>
                <div className="flex items-center space-x-2 mb-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.avatar_url || user.foto_perfil || "/placeholder.svg"} />
                    <AvatarFallback>
                      <User className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-white text-sm">{user.name}</span>
                </div>
                <Button variant="outline" className="border-white/70 text-white bg-white/25 hover:bg-therapy-magenta hover:border-therapy-magenta hover:text-white w-full justify-center transition-colors backdrop-blur-sm" onClick={handleLogout}>
                  Cerrar Sesión
                </Button>
                <Link
                  to={user.role === "terapeuta" ? "/dashboard/terapeuta" : "/dashboard/paciente"}
                  className="block text-center bg-therapy-magenta hover:bg-therapy-magenta/90 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors backdrop-blur-sm"
                >
                  Dashboard
                </Link>
              </>
            ) : (
              <div className="flex flex-col space-y-2 pt-2">
                <Link to="/login">
                  <Button variant="outline" className="border-white/70 text-white bg-white/25 hover:bg-therapy-magenta hover:border-therapy-magenta hover:text-white transition-colors w-full justify-center backdrop-blur-sm">
                    Iniciar Sesión
                  </Button>
                </Link>
                {/* Register button temporarily disabled - only invited users can register */}
                {/* <Link to="/register">
                  <Button className="bg-therapy-magenta hover:bg-therapy-magenta/90 text-white w-full justify-center transition-colors backdrop-blur-sm">
                    Registrarse
                  </Button>
                </Link> */}
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
