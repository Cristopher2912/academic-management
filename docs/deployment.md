# Deployment

**Owner:** Kevin Tenorio

| Part | Service (free plan) | Why |
| --- | --- | --- |
| PostgreSQL database | Neon (https://neon.tech) | Managed PostgreSQL with TLS connection |
| Next.js application | Vercel (https://vercel.com) | Supports Next.js SSR, SSG, ISR and Route Handlers |
| WebSocket server | Render (https://render.com) | Node.js process that keeps connections open |
| Jamstack site | Vercel or Netlify (`jamstack/out` folder) | Static files from a CDN |

## 1. Database (Neon)

1. Create the project `academic-management` and copy the *connection string*.
2. On a computer with the repository: put that URL in `.env` and run `npx prisma migrate deploy` and `npm run db:seed`.

## 2. WebSocket (Render)

1. New → **Blueprint** → connect the GitHub repository (it uses `render.yaml`).
2. Variables: `WS_TOKEN_SECRET`, `WS_INTERNAL_SECRET` (the same as in Vercel) and `ALLOWED_ORIGINS=https://<app>.vercel.app`.
3. Copy the public URL, for example `https://academic-management-ws.onrender.com`.

## 3. Application (Vercel)

1. Add New → Project → import the repository. Vercel detects Next.js and uses the `vercel-build` script
   (`prisma generate && prisma migrate deploy && next build`).
2. Environment variables (Settings → Environment Variables):

| Variable | Production value |
| --- | --- |
| `DATABASE_URL` | Neon connection string |
| `AUTH_SECRET` | `npx auth secret` (different from the development one) |
| `AUTH_URL`, `NEXT_PUBLIC_APP_URL` | `https://<app>.vercel.app` |
| `ALLOWED_ORIGINS` | `https://<app>.vercel.app` |
| `NEXT_PUBLIC_WS_URL` | `wss://academic-management-ws.onrender.com` (with **wss**, encrypted) |
| `WS_INTERNAL_URL` | `https://academic-management-ws.onrender.com` |
| `WS_INTERNAL_SECRET`, `WS_TOKEN_SECRET` | the same as in Render |
| `WEBHOOK_SECRET` | long random secret |
| `AI_API_KEY` | optional |

3. Deploy. Test `/`, `/degree-programs`, `/announcements`, log in and the notification bell.

## 4. Jamstack

cd jamstack && npm install
API_URL=https://<app>.vercel.app npm run build

Upload the `out/` folder to Netlify (drag and drop at https://app.netlify.com/drop) or create another project on Vercel with
*Root Directory* = `jamstack`.

## 5. If it cannot be deployed

The assignment accepts an application that is **runnable locally with reproducible instructions**: follow `README.md` with
`docker compose up -d`, `npm run db:migrate`, `npm run db:seed`, `npm run dev` and `npm run ws:dev`, and document the
limitation in the report (for example, Render's free plan goes to sleep after 15 minutes without use and takes a few seconds to wake up).
