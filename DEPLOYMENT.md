# Lcode Apis - Deployment Documentation

This document provides a step-by-step guide to deploy the Lcode Apis platform. 

The architecture is decoupled:
- **Backend (Express + Prisma)**: Deployed on **Railway**
- **Database (PostgreSQL)**: Deployed on **Railway**
- **Frontend (Next.js + Shadcn UI)**: Deployed on **Vercel**

---

## A. Deploy PostgreSQL Database on Railway

1. **Create a Database Service**:
   - Go to your [Railway Dashboard](https://railway.app) and log in.
   - Click **New Project** &rarr; **Provision PostgreSQL**.
   - Railway will create a new PostgreSQL database service for you.

2. **Retrieve Connection Details**:
   - Click on the newly provisioned PostgreSQL service block.
   - Select the **Variables** tab.
   - Find and copy the value of the `DATABASE_URL` variable. It will look like:
     `postgresql://postgres:password@containers.railway.app:port/railway`
   - Store this URL safely; you will inject it into your backend environment configuration.

---

## B. Deploy Backend to Railway

1. **Connect Repository**:
   - On the Railway Dashboard, click **New Project** &rarr; **Deploy from GitHub repo**.
   - Select your cloned `Base-Api` / `lcode-apis` repository.

2. **Configure Service Settings**:
   - Click on your newly added backend service block.
   - Go to **Settings**.
   - Under **General**, set the **Root Directory** to `/` (the root directory where `package.json` for Express is located).
   - Under **Build & Deploy**, ensure:
     - **Build Command**: `npm run build` (runs `prisma generate` to configure TypeScript mapping).
     - **Start Command**: `npm run start` (runs `prisma db push && node index.js` which automatically builds your PostgreSQL tables and fires up Express).

3. **Add Environment Variables**:
   - Go to the **Variables** tab of the backend service.
   - Click **Raw Editor** or add variables individually. Inject the following environment values:
     ```env
     DATABASE_URL=your_postgres_connection_url_from_step_a
     JWT_SECRET=generate_a_secure_random_string
     JWT_REFRESH_SECRET=generate_another_secure_random_string
     FRONTEND_URL=your_vercel_frontend_url (e.g., https://lcode-apis.vercel.app)
     BASE_URL=your_railway_backend_url (e.g., https://lcode-apis-backend.up.railway.app)
     PORT=4000
     HOST=0.0.0.0
     NODE_ENV=production
     ```

4. **Verify Database Push**:
   - Once Railway starts the build, it will compile and run the `start` command.
   - The start script triggers `prisma db push` which directly provisions all PostgreSQL tables (User, Key, Category, Endpoint, RequestLog) into the database without needing manual migrations.
   - Check the service deployment logs to ensure you see:
     ```
     Ready - Database tables generated / synchronized
     Server started successfully on host 0.0.0.0 port 4000
     ```

5. **Generate Backend URL**:
   - Go to the backend service block **Settings** tab.
   - Under **Environment** &rarr; **Domains**, click **Generate Domain** or configure your custom domain.
   - Copy this URL (e.g., `https://lcode-apis-backend.up.railway.app`). This is your backend endpoints host URL.

---

## C. Deploy Frontend to Vercel

1. **Import Repository**:
   - Go to your [Vercel Dashboard](https://vercel.com) and log in.
   - Click **Add New** &rarr; **Project**.
   - Import your cloned `lcode-apis` repository.

2. **Configure Project Roots**:
   - In the project setup panel, look for **Root Directory**.
   - Click **Edit** and select the `/frontend` subfolder. Next.js will build from this directory.

3. **Add Environment Variables**:
   - Expand the **Environment Variables** accordion.
   - Add the following variable:
     - **Key**: `NEXT_PUBLIC_API_URL`
     - **Value**: The Railway backend URL obtained in Step B-5 (e.g., `https://lcode-apis-backend.up.railway.app`). Do NOT append a trailing slash.

4. **Deploy Application**:
   - Click **Deploy**.
   - Vercel will install dependencies, compile the production bundles, run type checks, and host the Next.js app static routing.
   - Copy the generated deployment URL (e.g., `https://lcode-apis.vercel.app`).

---

## D. Connecting Frontend with Backend

1. Now that your frontend has been deployed to Vercel (e.g., `https://lcode-apis.vercel.app`):
   - Go back to your Railway backend service **Variables** tab.
   - Update the value of `FRONTEND_URL` to match your Vercel deployment origin (e.g., `https://lcode-apis.vercel.app`).
   - Railway will trigger an automated redeployment to register the new CORS allowances.
   - This ensures safe, verified client-side access control.

---

## E. Verification and Testing

1. **Test Landing Page**:
   - Open your Vercel frontend URL in a browser.
   - Verify that the statistics dashboard cards successfully fetch and render statistical metrics (Total Users, Active Status) from the Railway backend.

2. **Register Account**:
   - Navigate to `/register`.
   - Register a new user account.
   - Check that the registration completes and routes you directly to the `/dashboard`.

3. **Login Account**:
   - Sign out, then go to `/login`.
   - Verify credentials authenticate successfully and redirect to `/dashboard`.

4. **Generate API Key**:
   - In the dashboard, click **Generate Key**.
   - Check that a key (e.g., `lc_...`) is generated and listed in the keys table.

5. **Test Simulator Playground**:
   - Go to the `/playground` page.
   - Select the test endpoint (`GET /api/test/hello`).
   - Choose your generated key in the dropdown.
   - Click **Send API Query** and verify the JSON output returns a successful response from PostgreSQL via Railway.

6. **Check Database Synchronization**:
   - Log in back to the backend or use Prisma studio locally connected to the Railway PostgreSQL URL using `npm run prisma:studio` to check that new users and API keys are successfully written to database rows.
