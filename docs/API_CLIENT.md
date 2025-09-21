## API clients

Two options are provided: a Fetch wrapper and an Axios client. Both inject the auth token and handle expiration.

### Fetch wrapper (`lib/api.ts`)

- `API_BASE_URL` from `VITE_API_URL`
- `createApiHeaders(includeContentType, token?)`: builds headers, adds ngrok header if needed
- `apiRequest(url, options)`: common request with 401/403 handling (clears storage, redirects)
- Convenience methods returning parsed JSON:
  - `apiGet<T>(endpoint)`
  - `apiPost<T>(endpoint, data)`
  - `apiPut<T>(endpoint, data)`
  - `apiPatch<T>(endpoint, data)`
  - `apiDelete<T>(endpoint)`
- File uploads:
  - `apiUploadFile<T>(endpoint, formData)` (omits `Content-Type` for FormData)

Example:

```ts
import { apiGet, apiPost } from '@/lib/api';

const items = await apiGet<MyItem[]>('/items');
const created = await apiPost<MyItem>('/items', { name: 'Test' });
```

### Axios client (`lib/axios-api.ts`)

- `apiClient` with baseURL and interceptors
- On 401/403: clears storage, optional toast, redirects to `/login`
- Helpers returning `response.data` directly:
  - `axiosGet`, `axiosPost`, `axiosPut`, `axiosDelete`

Example:

```ts
import { axiosGet } from '@/lib/axios-api';

const exercises = await axiosGet<Exercise[]>('ejercicios/');
```


