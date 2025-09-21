## Development

### Requirements

- Node.js 18+
- npm 9+

### Setup

1) Copy `.env.example` to `.env` and fill values
2) Install deps: `npm install`
3) Start dev server: `npm run dev`

Dev server runs on port 8080 and proxies `/api` to `VITE_API_URL`.

### Code quality

- Lint: `npm run lint`
- TypeScript strictness is configured via `tsconfig*.json`

### UI system

- Tailwind utilities with theme from `tailwind.config.ts`
- shadcn-ui components in `src/components/ui`


