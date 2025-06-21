import React from "react";
import { Toaster as Sonner } from "sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { GoogleAuthProvider } from '@/config/OAuthConfig';

// Public Pages
import Index from '@/pages/Index';
import Features from '@/pages/Features';
import About from '@/pages/About';
import Contact from '@/pages/Contact';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import UnauthorizedPage from '@/pages/UnauthorizedPage';
import NotFound from '@/pages/NotFound';
import InvitedRegisterPage from './pages/auth/InvitedRegisterPage';

// Layouts
import TherapistLayout from '@/components/layouts/TherapistLayout';
import PatientLayout from '@/components/layouts/PatientLayout';

// Therapist Pages
import MisPacientes from '@/pages/terapeuta/MisPacientes';
import NuevaSesion from '@/pages/terapeuta/NuevaSesion';
import PatientDetail from '@/pages/terapeuta/PatientDetail';
import ConsultarIA from '@/pages/terapeuta/ConsultarIA';
import BancoEjercicios from '@/pages/terapeuta/BancoEjercicios';
import PerfilTerapeuta from '@/pages/terapeuta/PerfilTerapeuta';
import TiposSesiones from '@/pages/terapeuta/TiposSesiones';

// Patient Pages
import SesionesAnteriores from '@/pages/paciente/SesionesAnteriores';
import EjerciciosSugeridos from '@/pages/paciente/EjerciciosSugeridos';
import ChatIA from '@/pages/paciente/ChatIA';
import PerfilPaciente from '@/pages/paciente/PerfilPaciente';

// Dashboard Pages
import TherapistDashboard from '@/pages/dashboard/TherapistDashboard';
import PatientDashboard from '@/pages/dashboard/PatientDashboard';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: 1,
    },
  },
});

const App: React.FC = () => {
  return (
    <Router>
      <GoogleAuthProvider>
        <AuthProvider>
          <QueryClientProvider client={queryClient}>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<Index />} />
              <Route path="/features" element={<Features />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />
              <Route path="/register/invited" element={<InvitedRegisterPage />} />

              {/* Therapist routes */}
              <Route
                path="/dashboard/terapeuta"
                element={
                  <ProtectedRoute allowedRoles={['terapeuta']}>
                    <TherapistLayout>
                      <TherapistDashboard />
                    </TherapistLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/terapeuta/pacientes"
                element={
                  <ProtectedRoute allowedRoles={['terapeuta']}>
                    <TherapistLayout>
                      <MisPacientes />
                    </TherapistLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/terapeuta/pacientes/:id"
                element={
                  <ProtectedRoute allowedRoles={['terapeuta']}>
                    <TherapistLayout>
                      <PatientDetail />
                    </TherapistLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/terapeuta/tipos-sesiones"
                element={
                  <ProtectedRoute allowedRoles={['terapeuta']}>
                    <TherapistLayout>
                      <TiposSesiones />
                    </TherapistLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/terapeuta/nueva-sesion"
                element={
                  <ProtectedRoute allowedRoles={['terapeuta']}>
                    <TherapistLayout>
                      <NuevaSesion />
                    </TherapistLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/terapeuta/consultar-ia"
                element={
                  <ProtectedRoute allowedRoles={['terapeuta']}>
                    <TherapistLayout>
                      <ConsultarIA />
                    </TherapistLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/terapeuta/ejercicios"
                element={
                  <ProtectedRoute allowedRoles={['terapeuta']}>
                    <TherapistLayout>
                      <BancoEjercicios />
                    </TherapistLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/terapeuta/perfil"
                element={
                  <ProtectedRoute allowedRoles={['terapeuta']}>
                    <TherapistLayout>
                      <PerfilTerapeuta />
                    </TherapistLayout>
                  </ProtectedRoute>
                }
              />

              {/* Patient routes */}
              <Route
                path="/dashboard/paciente"
                element={
                  <ProtectedRoute allowedRoles={['paciente']}>
                    <PatientLayout>
                      <PatientDashboard />
                    </PatientLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/paciente/sesiones"
                element={
                  <ProtectedRoute allowedRoles={['paciente']}>
                    <PatientLayout>
                      <SesionesAnteriores />
                    </PatientLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/paciente/ejercicios"
                element={
                  <ProtectedRoute allowedRoles={['paciente']}>
                    <PatientLayout>
                      <EjerciciosSugeridos />
                    </PatientLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/paciente/chat-ia"
                element={
                  <ProtectedRoute allowedRoles={['paciente']}>
                    <PatientLayout>
                      <ChatIA />
                    </PatientLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/paciente/perfil"
                element={
                  <ProtectedRoute allowedRoles={['paciente']}>
                    <PatientLayout>
                      <PerfilPaciente />
                    </PatientLayout>
                  </ProtectedRoute>              }              />

              {/* Catch all route */}
              <Route path="*" element={<NotFound />} />
            </Routes>
            <Sonner position="top-right" />
          </QueryClientProvider>
        </AuthProvider>
      </GoogleAuthProvider>
    </Router>
  );
};

export default App;