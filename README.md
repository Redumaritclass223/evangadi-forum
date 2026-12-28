# Evangadi Forum

## Vercel deployment

The root `vercel.json` deploys the Express API and Vite frontend as separate services. `/api/*` routes to the backend and all other public paths route to the frontend. The backend `/health` endpoint is not publicly routed.

Before deploying:

- Connect a **private** Vercel Blob store to the Vercel project. The backend uses Vercel OIDC on Vercel and stores uploaded PDFs privately. For local Blob testing, configure `BLOB_READ_WRITE_TOKEN` outside Git; without Blob credentials, local development continues to use the ignored `backend/uploads` directory.
- Configure `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME`, `JWT_SECRET`, and `GEMINI_API_KEY` in Vercel. Use a MySQL host reachable from Vercel; do not commit secrets or put them in frontend `VITE_` variables.
- The backend requires Node.js 22 or later.

Existing local PDF files are not copied to Blob during deployment. New Vercel uploads use the connected private store.
