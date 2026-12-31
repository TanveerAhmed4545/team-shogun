<div align="center">

# ⚔️ Team Shogun

**Fiverr agency operations platform — manage orders, deadlines, developers, and revenue behind a 3D interactive landing page.**

[![Live Site](https://img.shields.io/badge/Live_Site-team--shogun.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://team-shogun.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js_16-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-black?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com/)

Created by **Tanveer Ahmed**

[Live Demo](https://team-shogun.vercel.app) · [Features](#-features) · [3D Showcase](#-3d-samurai-showcase) · [Quick Start](#-quick-start) · [Permissions](#-permissions--roles) · [Deployment](#-deployment)

</div>

---

## 🥷 3D Samurai Showcase

The public landing page opens with a sword-cut reveal and pairs agency storytelling with a real-time **Three.js** samurai that responds to scroll and supports an interactive **360° drag turntable**.

<table>
  <tr>
    <td align="center" width="33%">
      <img src="design-previews/hero.jpg" alt="Full-body 3D samurai hero render" />
      <br />
      <sub><strong>Hero Pose</strong> — Scroll-driven stance</sub>
    </td>
    <td align="center" width="33%">
      <img src="design-previews/close.jpg" alt="Close-up armor and katana detail" />
      <br />
      <sub><strong>Armor & Katana</strong> — Custom materials & lighting</sub>
    </td>
    <td align="center" width="33%">
      <img src="design-previews/turn.jpg" alt="360 degree samurai turntable angles" />
      <br />
      <sub><strong>360° Turntable</strong> — Interactive drag inspection</sub>
    </td>
  </tr>
</table>

---

## ✨ Features

| Area | What's Included |
| :--- | :--- |
| **🎭 3D Landing Experience** | Sword-cut opening animation, scroll-choreographed Three.js samurai poses, GSAP scroll triggers, and interactive 360° turntable section |
| **📊 Agency Dashboard** | Live KPIs (revenue, active & overdue orders, completion rate, cancellations) computed from MongoDB, 12-month delivery revenue chart, active orders sorted by nearest deadline, and top-performer rankings |
| **📦 Orders & Collaboration** | Table & Kanban views (`Pending`, `WIP`, `Revision`, `Delivered`, `Completed`, `Cancelled`), per-order live chat, duplicate order ID warnings, and CSV / JSON exports |
| **👥 Team & Governance** | Admin approval gate for new registrations, developer leaderboard, individual profiles, monthly revenue targets, and admin activity logs |
| **🔔 Alerts & Notifications** | Real-time in-app alerts via Socket.IO plus automated 72h and 24h deadline notifications (in-app + email) for assigned developers and active admins — including alerts for unassigned or suspended-developer orders, customizable in Settings |

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router, `proxy.js`), React 19, TypeScript & JavaScript |
| **Styling & UI** | Tailwind CSS 4, Base UI, Radix Tooltip, Recharts, Lucide Icons, SweetAlert2 |
| **3D & Motion** | Three.js, GSAP, Framer Motion |
| **Data & Validation** | MongoDB, Mongoose, TanStack Query v5, Zod |
| **Auth & Real-Time** | NextAuth.js (credentials), Socket.IO + Express (`socket-server.js`) |
| **Media & Email** | ImgBB API, Nodemailer (SMTP) |

---

## 🚀 Quick Start

**Prerequisites:** Node.js **20.19+**, a **MongoDB** database, an **ImgBB** API key, and an **SMTP** account.

### 1. Clone & install

```bash
git clone https://github.com/TanveerAhmed4545/team-shogun.git
cd team-shogun
npm install
```

### 2. Configure environment variables

Create `.env.local` in the project root (ignored by Git):

```env
# Database
MONGODB_URI=your_mongodb_uri

# Authentication
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=a_long_random_secret

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@example.com
SMTP_PASS=your_email_app_password

# Image Uploads
IMGBB_API_KEY=your_imgbb_key

# Deadline Alerts Cron
CRON_SECRET=another_long_random_secret

# Live Socket Server
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
INTERNAL_SOCKET_URL=http://localhost:4000
```

<details>
<summary>Generate secrets & optional socket variables</summary>

Run this command once for each secret (`NEXTAUTH_SECRET`, `CRON_SECRET`):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Optional socket configuration:
- `SOCKET_PORT` — port for `socket-server.js` (defaults to `4000`)
- `SOCKET_SECRET` — dedicated signing secret for socket tokens; if set, use the same value in both the Next.js app and `socket-server.js`

</details>

### 3. Seed the first admin account

Temporarily add these two lines to `.env.local` (password must be **12+ characters**):

```env
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=choose_a_strong_password
```

Run the seed script, then remove both variables from `.env.local`:

```bash
node seed.js
```

> `seed.js` is non-destructive and skips any email that already exists.

### 4. Start development servers

```bash
npm run dev
```

This runs both the Next.js app (`http://localhost:3000`) and the Socket.IO server (`http://localhost:4000`) concurrently.

---

## 🧰 Scripts & Maintenance

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js and `socket-server.js` concurrently |
| `npm run build` | Build for production (webpack) and check TypeScript types |
| `npm start` | Start the compiled Next.js production server |
| `node socket-server.js` | Run the standalone Socket.IO server |
| `npm run lint` | Run ESLint checks |
| `node scripts/link-project-developers.mjs` | Preview linking legacy projects to user accounts (pass `--apply` to save) |
| `node scripts/bake-samurai.mjs` | Regenerate `public/samurai-surface.bin` after modifying the 3D model |

---

## 🔐 Permissions & Roles

Newly registered accounts stay **pending** and cannot sign in until approved by an admin. Member-created orders are automatically assigned to their creator.

| Capability | Admin | Order Creator | Assigned Developer | Other Active Members |
| :--- | :---: | :---: | :---: | :---: |
| View dashboard, projects & team | ✅ | ✅ | ✅ | ✅ |
| Create orders | ✅ | ✅ | ✅ | ✅ |
| Edit order, update status & chat | ✅ | ✅ | ✅ | ❌ |
| Modify order value | ✅ | ✅ | ❌ | ❌ |
| Assign developer & set star rating | ✅ | ❌ | ❌ | ❌ |
| Delete order | ✅ | ✅ | ❌ | ❌ |
| Receive deadline alerts | ✅ | ❌ | ✅ | ❌ |
| Manage team, targets & activity logs | ✅ | ❌ | ❌ | ❌ |

---

## 🛡️ Security

- **Server-side enforcement:** User roles and active/pending/suspended status are verified against MongoDB on every request.
- **Auth hardening:** Rate-limited sign-in attempts and minimum 10-character password policy.
- **Authenticated sockets:** Socket.IO connections authenticate with short-lived signed tokens (`/api/socket-token`).
- **Upload & header protection:** Image uploads are validated as real image files, and `proxy.js` enforces security headers including Content Security Policy.

> If you discover a security vulnerability, please contact the repository owner privately rather than opening a public issue.

---

## ☁️ Deployment

### Main App (Vercel)

1. Add all environment variables from Step 2 to your Vercel project settings, updating `NEXTAUTH_URL` to your production domain.
2. [vercel.json](vercel.json) schedules `/api/cron/check-deadlines` daily at `00:00 UTC` (authenticated via `CRON_SECRET`).

### Socket Server (Optional)

Vercel serverless functions do not host persistent WebSocket servers. To enable real-time updates in production, deploy `socket-server.js` to any persistent Node.js host:

1. Set `MONGODB_URI`, `NEXTAUTH_URL`, and the same `NEXTAUTH_SECRET` (plus `SOCKET_SECRET` if used) on the socket host.
2. Set `NEXT_PUBLIC_SOCKET_URL` and `INTERNAL_SOCKET_URL` in Vercel to your socket server URL, then redeploy.

> Without the socket server, all core features continue to work; the dashboard simply displays `"Not live"` and updates appear on refresh/refetch.

---

## 📁 Project Structure

```text
team-shogun/
├── app/                # Next.js App Router pages & API route handlers
├── components/         # Landing 3D sections, dashboard views & UI components
├── design-previews/    # Samurai preview renders used in documentation
├── hooks/              # TanStack Query & Socket.IO client hooks
├── lib/                # Auth, permissions, services, samurai data & utilities
├── models/             # Mongoose schemas
├── public/             # Static assets & baked 3D samurai surface binary
├── scripts/            # Data migration & 3D surface baking scripts
├── proxy.js            # Route protection & security headers
├── seed.js             # Initial admin account seeder
└── socket-server.js    # Standalone Express + Socket.IO server
```

---

## 🙏 Credits

- **3D Samurai Model:** [Shadowflame Samurai](https://sketchfab.com/3d-models/shadowflame-samurai-03def921ed814b3a9de5c5962b86a45c) by [dark_igorek](https://sketchfab.com/dark_igorek), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (materials and lighting customized).
