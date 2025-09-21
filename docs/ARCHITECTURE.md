## Architecture

This app is a React + TypeScript SPA built with Vite and Tailwind. It uses shadcn-ui (Radix primitives) for UI and React Router v6 for routing.

### Key directories

- `src/pages`: route pages (public, auth, therapist, patient, dashboards)
- `src/components`: reusable UI and feature components
  - `components/ui`: shadcn-ui wrappers
  - `components/layouts`: `TherapistLayout`, `PatientLayout`
  - `components/auth`: `ProtectedRoute`
- `src/contexts` / `src/hooks`: auth provider and hook
- `src/lib`: API clients (`api.ts`, `axios-api.ts`)
- `src/config`: OAuth provider setup
- `src/utils`: helpers (e.g., upload utilities)

### App providers

`src/App.tsx` composes:

- `Router` (React Router)
- `GoogleAuthProvider` (Google OAuth client)
- `AuthProvider` (session and user state)
- `QueryClientProvider` (TanStack Query)

A guard `ForcePasswordChangeGuard` blocks patient navigation until password change is completed.

### Styling

- Tailwind CSS with custom theme in `tailwind.config.ts`
- shadcn-ui components in `components/ui`

### API communication

- Fetch-based wrapper in `lib/api.ts` with auth header injection, token expiry handling, and helpers (GET/POST/PUT/PATCH/DELETE, file upload)
- Axios alternative in `lib/axios-api.ts` with interceptors

### Video workflow

- `components/VideoUpload.tsx` handles a 2-step flow:
  1) Upload video to S3 (with progress and custom pathing)
  2) Trigger background transcription via parent callback

The component supports previously uploaded videos (read-only state) and shows transcript/script previews when available.


