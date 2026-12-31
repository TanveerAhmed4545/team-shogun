# ⚔️ Team Shogun

A web app for running a Fiverr agency team: track orders, deadlines, developers and revenue in one place, behind a 3D animated landing page.

**Created by Tanveer Ahmed** · [Live site](https://team-shogun.vercel.app)

<p align="center">
  <img src="design-previews/hero.jpg" alt="The 3D samurai used on the landing page" width="360" />
</p>

## Features

**Landing page**
- Sword-cut opening animation
- Realistic 3D samurai (Three.js) that changes pose as you scroll and can be dragged through a full 360° turn

**Dashboard**
- Revenue, active and overdue orders, success rate and cancellations, all calculated from your orders
- Revenue chart for the last 12 months, by delivery month
- Active orders sorted by nearest deadline
- Top performers ranked by the value of their finished orders
- Export to CSV (projects) or JSON (numbers, team and projects)

**Projects**
- Table and kanban views with the statuses `Pending`, `WIP`, `Revision`, `Delivered`, `Completed` and `Cancelled`
- Chat inside each project
- Warning when an order number already exists

**Team**
- Sign-up with admin approval
- Leaderboard, profiles and monthly revenue targets
- Notifications in the app, plus deadline alerts by app and email at 72 and 24 hours to the assigned developer and all active admins (including warnings for orders with no developer or a suspended one); each person can switch them off in Settings
- Activity log for admins

## Tech stack

| Area | Tools |
| :--- | :--- |
| App | Next.js 16 (App Router), React 19, TypeScript and JavaScript |
| UI | Tailwind CSS 4, Base UI, Recharts, Lucide, SweetAlert2 |
| 3D and animation | Three.js, GSAP, Framer Motion |
| Data | MongoDB with Mongoose, TanStack Query, Zod |
| Login | NextAuth.js (email and password) |
| Live updates | Socket.IO on a separate Express server |
| Email and images | Nodemailer, ImgBB |

## Getting started

You need **Node.js 20.19 or newer**, a **MongoDB** database, an **ImgBB** API key and an **SMTP** email account.

### 1. Install

```bash
git clone https://github.com/TanveerAhmed4545/team-shogun.git
cd team-shogun
npm install
```

### 2. Add your settings

Create a file named `.env.local` in the project folder. Git ignores it; never commit it.

```env
# Database
MONGODB_URI=your_mongodb_uri

# Login
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=a_long_random_secret

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@example.com
SMTP_PASS=your_email_app_password

# Image uploads
IMGBB_API_KEY=your_imgbb_key

# Deadline alerts
CRON_SECRET=another_long_random_secret

# Live updates
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
INTERNAL_SOCKET_URL=http://localhost:4000
```

To create a random secret, run this once for each one:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Two more settings are optional: `SOCKET_PORT` (default `4000`), and `SOCKET_SECRET`, a separate secret for the socket server. If you set `SOCKET_SECRET`, use the same value for the app and the socket server.

### 3. Create the first admin

Add these two lines to `.env.local`. The password must have at least 12 characters.

```env
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=choose_a_strong_password
```

Run `node seed.js`, then remove both lines. The script never deletes data, and it skips an email that already has an account.

### 4. Start

```bash
npm run dev
```

This starts the app at [localhost:3000](http://localhost:3000) and the socket server on port 4000.

## Commands

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Starts the app and the socket server for development |
| `npm run build` | Builds the app for production; stops on type errors |
| `npm start` | Runs the production build (app only) |
| `node socket-server.js` | Runs the socket server on its own |
| `npm run lint` | Checks the code style |
| `node scripts/link-project-developers.mjs` | Shows which older projects can be linked to a user account; add `--apply` to save |
| `node scripts/bake-samurai.mjs` | Rebuilds the samurai surface data; run it after changing the 3D model |

## Who can do what

New accounts are **pending** and cannot sign in until an admin approves them.

| Action | Admin | Order creator | Assigned developer | Other active members |
| :--- | :---: | :---: | :---: | :---: |
| View dashboard, projects and team | ✅ | ✅ | ✅ | ✅ |
| Create orders | ✅ | ✅ | ✅ | ✅ |
| Edit an order, change its status, use its chat | ✅ | ✅ | ✅ | ❌ |
| Change the order value | ✅ | ✅ | ❌ | ❌ |
| Assign a developer, set stars | ✅ | ❌ | ❌ | ❌ |
| Delete an order | ✅ | ✅ | ❌ | ❌ |
| Receive deadline alerts for the order | ✅ | ❌ | ✅ | ❌ |
| Manage team, targets and activity log | ✅ | ❌ | ❌ | ❌ |

Orders created by members are always assigned to themselves.

## Security

- Roles and account status are checked against the database on every request
- Sign-in attempts are rate limited, and new passwords need at least 10 characters
- Socket connections use short-lived signed tickets
- Uploads must be real image files, and a Content Security Policy limits what pages can load

If you find a security problem, please contact the owner privately instead of opening a public issue.

## Deployment

**App (Vercel):** add the settings from step 2 to the project's environment variables, and set `NEXTAUTH_URL` to your live address. [vercel.json](vercel.json) runs the deadline check once a day at 00:00 UTC, which needs `CRON_SECRET`.

**Socket server (optional):** Vercel can't run it, so host `socket-server.js` on a service that keeps a Node.js process running.

1. On that service, set `MONGODB_URI`, `NEXTAUTH_URL` and the same `NEXTAUTH_SECRET` as the app.
2. In Vercel, set `NEXT_PUBLIC_SOCKET_URL` and `INTERNAL_SOCKET_URL` to the socket server's address, then deploy again.

Without the socket server the app still works, but the dashboard shows "Not live" and other people's changes don't appear instantly.

## Project structure

```text
app/               Pages and API routes
components/        Landing page, dashboard and shared UI
hooks/             Data loading and live updates
lib/               Login, permissions, services and helpers
models/            Database models
scripts/           Maintenance scripts
socket-server.js   Live update server
proxy.js           Page protection and security headers
```

## Credits

3D model: [Shadowflame Samurai](https://sketchfab.com/3d-models/shadowflame-samurai-03def921ed814b3a9de5c5962b86a45c) by [dark_igorek](https://sketchfab.com/dark_igorek), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Materials and lighting were modified.
