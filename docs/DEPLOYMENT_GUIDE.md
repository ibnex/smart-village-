# Deployment Guide — Smart Village Informatics & Development Dashboard

## 1. Security Pre-Flight Checklist
- Confirm `.env` files are NEVER committed (`git check-ignore -v server/.env client/.env`).
- Rotate any credentials that were shared in chat or temporary environments before production deployment.
- Keep `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `MONGODB_URI`, and `CLOUDINARY_API_SECRET` strictly in host secret vaults (Render Environment Variables) and NEVER prefix them with `VITE_`.

## 2. MongoDB Atlas Setup
1. Create a dedicated least-privilege database user for `smart_village` (avoid reusing cluster admin credentials).
2. Configure Network Access (allow Render outbound IPs or temporary `0.0.0.0/0` with strong credentials during college demo).
3. Set `MONGODB_URI` in Render with explicit database name `/smart_village`.
4. Run the protected Super Admin seed script once with `SUPER_ADMIN_NAME`, `SUPER_ADMIN_PHONE`, and `SUPER_ADMIN_PASSWORD`:
   ```bash
   cd server
   npm run seed:admin
   ```

## 3. Cloudinary Setup (Complaint Photo Uploads)
1. Create a free Cloudinary account and copy `Cloud Name`, `API Key`, and `API Secret` into `server/.env` (local) or Render Environment Variables (production).
2. Public complaint photos upload to `smart-village/complaints/public/<villageId>` (`type: upload`).
3. Private complaint photos upload to `smart-village/complaints/private/<villageId>` (`type: authenticated`) and are accessed solely via backend-verified short-lived signed URLs.

## 4. Backend Deployment (Render)
- Blueprint provided in [render.yaml](../render.yaml).
- Root Directory: `server`
- Build Command: `npm install`
- Start Command: `npm start`
- Health Check Path: `/api/v1/health`
- Set `CLIENT_URL` to your exact Vercel frontend origin (e.g. `https://your-smart-village.vercel.app`) — required for CORS and `HttpOnly` refresh cookies (`SameSite=None; Secure` in production) and Socket.IO WebSockets.
- **Note on LGD Location Data:** Ensure `data/location_index/` (64 compact shards built from `data/village_location_directory.xlsx` via SheetJS) is deployed alongside the repository so Render boots in `< 100ms` with low RAM usage.

## 5. Frontend Deployment (Vercel)
- SPA rewrite & security headers configured in [client/vercel.json](../client/vercel.json).
- Root Directory: `client`
- Build Command: `npm run build`
- Output Directory: `dist`
- Public Environment Variables ONLY:
  - `VITE_API_BASE_URL=https://your-render-api.onrender.com/api/v1`
  - `VITE_SOCKET_URL=https://your-render-api.onrender.com`
