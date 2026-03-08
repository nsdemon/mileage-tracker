# Mileage Tracker

Web app that uses your phone’s GPS to track mileage while driving, stores trips, and sends you weekly summary emails plus oil check and oil change reminders.

## Features

- **GPS trip tracking** – Open the app on your phone, tap “Start Trip,” drive; tap “End Trip” to save mileage.
- **Stored history** – All trips are saved with date and miles.
- **Weekly email** – Summary of miles driven (runs every **Sunday at 9:00 AM**).
- **Oil check reminder** – Email every **Saturday at 8:00 AM** to check your oil.
- **Oil change reminder** – Email when it’s been **4 months** since your last oil change (at most once every 30 days until you log a new oil change).

## Quick start

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure email (optional but recommended)**

   Copy `.env.example` to `.env` and set your SMTP and recipient:

   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-app-password
   EMAIL_TO=your-email@gmail.com
   ```

   For Gmail, use an [App Password](https://support.google.com/accounts/answer/185833), not your normal password.

3. **Start the server**

   ```bash
   npm start
   ```

4. **Use the app**

   - On your computer: open **http://localhost:3000**
   - On your phone: use your PC’s local IP (e.g. **http://192.168.1.100:3000**) so the phone and server are on the same Wi‑Fi. For GPS, the page must be served over HTTPS or from localhost; on the same network, your phone’s browser will usually allow geolocation for the LAN URL.

   Tap **Start Trip** before driving and **End Trip** when done. Trips are saved and shown in “Recent Trips.”

## Oil change date

- The app assumes “last oil change” is today until you change it.
- When you get an oil change, open the app and tap **“I did an oil change today”** to set the new date. The next “oil change due” email will be sent about 4 months later.
- You can also set the date via API: `PUT /api/settings/last_oil_change` with body `{ "date": "2025-03-08" }`.

## Schedule summary

| What              | When                    |
|-------------------|-------------------------|
| Weekly summary    | Sunday 9:00 AM          |
| Oil check reminder| Saturday 8:00 AM        |
| Oil change reminder | Daily 8:05 AM (only if 4+ months since last change, max once per 30 days) |

The server must be running for these emails to be sent (e.g. run on a PC that’s on 24/7 or a small server).

## Data (local)

- Trips and settings are stored in **`mileage.db`** (SQLite) in the project folder. Back up this file to keep your history.

---

## Deploy to Vercel (access from anywhere)

Deploy so you can open the app on your phone from any network (no need to be on the same Wi‑Fi as your PC).

---

### Step 1: Create a Turso database

Turso stores your trips and settings in the cloud (replaces the local `mileage.db` file).

1. Go to **[turso.tech](https://turso.tech)** and sign up (GitHub or email).
2. In the Turso dashboard, click **Create database** (or **New database**).
3. Choose a name (e.g. `mileage-tracker`) and a region close to you. Click **Create**.
4. After the database is created:
   - Copy the **Database URL** (looks like `https://mileage-tracker-yourusername.turso.io`). You’ll use this as `TURSO_DATABASE_URL`.
   - Open the **Auth** or **Tokens** section and **Create token**. Copy the token; you’ll use it as `TURSO_AUTH_TOKEN`. (If you don’t see a token, create one and store it somewhere safe—Turso may show it only once.)

---

### Step 2: Put the project on GitHub

Vercel deploys from a Git repo. If the project isn’t on GitHub yet:

1. Create a new repository on [github.com](https://github.com) (e.g. `mileage-tracker`). Don’t add a README or .gitignore if the project already has files.
2. On your PC, open a terminal in the project folder (`c:\Users\jeff\mileage tracker`) and run:

   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/mileage-tracker.git
   git push -u origin main
   ```

   Replace `YOUR_USERNAME` and `mileage-tracker` with your GitHub username and repo name.

---

### Step 3: Import the repo in Vercel

1. Go to **[vercel.com](https://vercel.com)** and sign in (use **Continue with GitHub** if you use GitHub).
2. Click **Add New…** → **Project** (or **Import Project**).
3. Under **Import Git Repository**, find your **mileage-tracker** (or whatever you named it) repo. Click **Import** next to it.
4. On the **Configure Project** screen:
   - **Project Name**: leave as is or rename (e.g. `mileage-tracker`).
   - **Framework Preset**: leave as **Other** (or **None**).
   - **Root Directory**: leave blank (`.`).
   - **Build and Output Settings**: leave defaults. (The app uses `outputDirectory: "public"` in `vercel.json`; you don’t need to change anything here.)
5. **Do not click Deploy yet.** Click **Environment Variables** to open the env vars section, then add the variables in Step 4. After that, you’ll deploy.

---

### Step 4: Set environment variables in Vercel

In the same **Configure Project** page, in the **Environment Variables** section, add each variable. Use **Production** (and optionally **Preview** if you want them on branch deploys). Add these one by one:

| Variable name | Value | Where to get it |
|---------------|--------|------------------|
| `TURSO_DATABASE_URL` | Your Turso database URL | Step 1 – Turso dashboard, database URL (e.g. `https://mileage-tracker-xxx.turso.io`) |
| `TURSO_AUTH_TOKEN` | Your Turso auth token | Step 1 – Turso dashboard, Auth/Tokens, create and copy token |
| `SMTP_HOST` | `smtp.gmail.com` | Use this exact value for Gmail |
| `SMTP_PORT` | `587` | Use this exact value for Gmail |
| `SMTP_SECURE` | `false` | Use this exact value for Gmail |
| `SMTP_USER` | Your Gmail address | e.g. `you@gmail.com` |
| `SMTP_PASS` | Gmail App Password | [Google App Passwords](https://support.google.com/accounts/answer/185833) – create one for “Mail”; use that 16‑character password, not your normal Gmail password |
| `EMAIL_TO` | Email for reports | Usually the same as `SMTP_USER` (e.g. `you@gmail.com`) |
| `CRON_SECRET` | A long random string | Optional but recommended. Generate one (e.g. run `openssl rand -hex 32` in a terminal, or use a password generator). Used so only Vercel Cron (or your external cron) can call the email endpoints. |

- For each row: type the **Name** (exactly as in the table), paste the **Value**, then click **Add** (or **Add Another**).
- After adding all of them, check that **Production** is selected for each so they apply to your live deployment.

---

### Step 5: Deploy

1. Click **Deploy** at the bottom of the Configure Project page.
2. Wait for the build to finish (usually under a minute). If it fails, check the build log; the most common issues are missing env vars (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`) or a typo in a variable name.
3. When it succeeds, you’ll see **Congratulations!** and a link like **https://mileage-tracker-xxx.vercel.app**. That’s your app URL.

---

### Step 6: Open the app and test

1. Open the Vercel URL on your phone (or computer).
2. Allow location when the browser asks (needed for GPS tracking).
3. Tap **Start Trip**, then **End Trip**, and confirm a trip appears under **Recent Trips**. That confirms the app is talking to Turso and saving data.

---

**How the scheduled emails run**

- **Vercel Cron** (included on the free Hobby plan): The `vercel.json` crons run automatically. Times are in **UTC** (e.g. “Sunday 9:00” = 9:00 AM UTC). If you set `CRON_SECRET` in Step 4, Vercel sends it when calling these endpoints.
- **External cron** (e.g. [cron-job.org](https://cron-job.org)): If you prefer your own time zone, create three cron jobs that call these URLs (replace with your Vercel URL and, if you use it, your `CRON_SECRET`):
  - Weekly summary: `https://your-project.vercel.app/api/cron/weekly?secret=YOUR_CRON_SECRET`
  - Oil check: `https://your-project.vercel.app/api/cron/oil-check?secret=YOUR_CRON_SECRET`
  - Oil change check: `https://your-project.vercel.app/api/cron/oil-change?secret=YOUR_CRON_SECRET`
