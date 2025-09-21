## Routing

React Router v6 is used. See `src/App.tsx` for the full route tree.

### Public routes

- `/` → `pages/Index`
- `/features` → `pages/Features`
- `/about` → `pages/About`
- `/login` → `pages/auth/LoginPage`
- `/register/invited` → `pages/auth/InvitedRegisterPage`
- `/forgot-password` → `pages/auth/ForgotPasswordPage`
- `/reset-password` → `pages/auth/ResetPasswordPage`
- `/change-password` → `pages/auth/ChangePasswordPage`
- `/unauthorized` → `pages/UnauthorizedPage`

### Therapist routes (guarded)

- `/dashboard/terapeuta` → `TherapistDashboard`
- `/dashboard/terapeuta/pacientes` → `MisPacientes`
- `/dashboard/terapeuta/pacientes/:id` → `PatientDetail`
- `/dashboard/terapeuta/tipos-sesiones` → `TiposSesiones`
- `/dashboard/terapeuta/nueva-sesion` → `NuevaSesion`
- `/dashboard/terapeuta/consultar-ia` → `ConsultarIA`
- `/dashboard/terapeuta/ejercicios` → `BancoEjercicios`
- `/dashboard/terapeuta/perfil` → `PerfilTerapeuta`

All therapist routes are wrapped by `components/auth/ProtectedRoute` with `allowedRoles={['terapeuta']}` and rendered inside `components/layouts/TherapistLayout`.

### Patient routes (guarded)

- `/dashboard/paciente` → `PatientDashboard`
- `/dashboard/paciente/sesiones` → `SesionesAnteriores`
- `/dashboard/paciente/ejercicios` → `EjerciciosSugeridos`
- `/dashboard/paciente/chat-ia` → `ChatIA`
- `/dashboard/paciente/perfil` → `PerfilPaciente`

All patient routes are wrapped by `ProtectedRoute` with `allowedRoles={['paciente']}` and rendered inside `components/layouts/PatientLayout`.

### Guards

- `ProtectedRoute` redirects unauthenticated users to `/login` and mismatched roles to `/unauthorized`.
- `ForcePasswordChangeGuard` in `App.tsx` forces patients to visit `/change-password` when `mustChangePassword` is set in `localStorage`.

### Not found

- `*` → `pages/NotFound`


