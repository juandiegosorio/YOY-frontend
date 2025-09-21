## Authentication

### Provider and hook

- Source of truth: `src/hooks/useAuth.tsx`
  - Exposes `AuthProvider` and `useAuth()`
  - Persists `access_token` and `auth_user` in `localStorage`
  - Validates token via `GET {VITE_API_URL}/auth/me`
  - Periodically re-validates every 5 minutes
  - `forceLogout()` clears storage without toasts (used for token expiry)

Note: A separate `src/contexts/AuthContext.tsx` exists but `App.tsx` uses the provider from `hooks/useAuth.tsx`.

### Session data

- `localStorage.access_token`: JWT returned by backend
- `localStorage.auth_user`: cached user profile

### Login

- Call `login(token)` with a JWT from your auth flow
- It fetches the full profile from `/auth/me`, stores it, and sets state

### Logout

- `logout()` clears storage and state and shows a toast

### Token expiration handling

- Fetch wrapper (`lib/api.ts`) and Axios client (`lib/axios-api.ts`) clear storage and redirect to `/login` on 401/403, showing a one-time toast.


