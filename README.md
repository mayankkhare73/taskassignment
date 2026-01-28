# Task Management — Full Stack Mini Application

A simple Task Management web application built with **Next.js**, **TypeScript**, **Tailwind CSS**, and **Supabase**. Users can sign up, log in, and manage their own tasks (create, view, edit, delete).

---

## 🛠 Technical Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript |
| **Styling** | Tailwind CSS v4 |
| **Backend & Database** | Supabase (Auth + PostgreSQL) |
| **API** | Supabase REST APIs via `@supabase/supabase-js` client |

---

## 📁 Project Structure

```
task-main/
├── app/
│   ├── dashboard/page.tsx   # Dashboard – list, add, edit, delete tasks
│   ├── login/page.tsx       # Login (email + password)
│   ├── signup/page.tsx      # Sign up (email + password)
│   ├── page.tsx             # Home – redirects to /login
│   ├── layout.tsx           # Root layout
│   └── globals.css          # Tailwind + theme
├── lib/
│   ├── supabase.ts          # Supabase client
│   ├── auth.ts              # Auth helpers (e.g. requireAuth)
│   └── types.ts             # Task type
└── ...
```

---

## ✨ Features

- **Authentication**: Email + password login and signup via Supabase Auth.
- **CRUD for tasks**:
  - **Create** – Add task with title and description.
  - **View** – List all tasks for the signed-in user.
  - **Edit** – Update title/description via modal.
  - **Delete** – Remove a task (with confirmation).
- **User isolation**: Each user only sees and can modify their own tasks (enforced via Supabase Row Level Security and `user_id` on tasks).
- **UX**: Loading states on auth and CRUD actions, error messages, responsive layout (mobile + desktop).

---

## 🖥 Pages

| Route | Description |
|-------|-------------|
| `/` | Redirects to `/login`. |
| `/login` | Login form; link to signup. |
| `/signup` | Signup form; link to login. |
| `/dashboard` | Task list, add/edit/delete tasks, logout. |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project.

### 1. Clone and install

```bash
cd task-main
npm install
```

### 2. Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. In **Authentication → Providers**, ensure Email is enabled.
3. Create a `tasks` table, for example:

```sql
create table public.tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  description text,
  created_at timestamptz default now()
);

-- Row Level Security: users only see/edit their own tasks
alter table public.tasks enable row level security;

create policy "Users can manage own tasks"
  on public.tasks
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

4. In **Project Settings → API**, copy:
   - Project URL
   - `anon` public key

### 3. Environment variables

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Use your real Supabase URL and anon key. For production, set `NEXT_PUBLIC_SITE_URL` to your deployed URL.

### 4. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You’ll be redirected to `/login`.

### 5. Build for production

```bash
npm run build
npm run start
```

---

## 🌐 Deployment

The app is designed to be deployed on **Vercel** (recommended for Next.js):

1. Push the repo to GitHub (or connect your Git provider to Vercel).
2. In Vercel, create a new project from this repo.
3. Add the same env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL` (your production URL).
4. Deploy.

You can also host the Next.js app on Firebase Hosting or elsewhere; Supabase stays the same.

---

## 🧠 Mandatory Design & Thinking Questions

### 1. Why did you choose Firebase or Supabase for this assignment? What factors would make you choose the other option in a real production system?

**Why Supabase was chosen**

- **PostgreSQL + SQL**: Easier to model `tasks` and `user_id`, and to add RLS so each user only accesses their own rows. SQL is familiar and fits “list my tasks” queries.
- **Built-in Auth + DB**: One product for email/password auth and tables, with good TypeScript support and a small client API.
- **Open source and self-hostable**: Helpful if we ever need to move off a single vendor or run on-prem.
- **Generous free tier**: Enough for a demo and small production use.

**When Firebase would be a better fit in production**

- **Heavy real-time usage**: Firestore’s listeners and offline support are very strong; Supabase Realtime is good but Firebase is often chosen first for chat/live collaboration.
- **Mobile-first or offline-first**: Firebase SDKs and offline persistence are mature; Supabase is improving here but Firebase has a longer track record.
- **Existing GCP / Firebase stack**: If the rest of the system is on GCP or already uses Firestore/Functions, staying in Firebase avoids context switching and extra vendors.
- **Very low backend code**: Firestore rules + client SDK can get you far with almost no server; Supabase typically still benefits from a bit of SQL/RLS design.

---

### 2. If this app suddenly gets 10,000 active users, what are the first 3 problems or bottlenecks you expect, and how would you address them?

**1. Database and connection load**

- **Problem**: Single Supabase project and default connection/pool behavior can become a bottleneck under many concurrent requests.
- **Mitigation**:
  - Use connection pooling (Supabase PgBouncer / pooled connection string) and ensure the app uses the pool, not many direct DB connections.
  - Add read replicas if reads (e.g. “list my tasks”) dominate, and possibly use caching (e.g. Redis) for hot data.

**2. Auth and session handling**

- **Problem**: 10k users means more token refresh, session checks, and auth API calls; auth can dominate latency and rate limits.
- **Mitigation**:
  - Prefer Supabase SSR/auth helpers (e.g. `@supabase/ssr`) and short-lived tokens with refresh, to avoid repeated full logins.
  - Cache “current user” in a short-lived cache where safe; rate-limit and back off on auth endpoints to avoid bursts.

**3. Frontend and API usage patterns**

- **Problem**: Every dashboard load can trigger “fetch all my tasks” with no pagination or virtualization; large task lists increase payload and render cost.
- **Mitigation**:
  - Add **pagination** (e.g. limit/offset or cursor) and **lazy loading** so the client only fetches and renders a window of tasks.
  - Consider **virtualization** (e.g. `react-window`) for long lists, and **caching** (e.g. React Query / SWR) to avoid refetching on every navigation.

---

### 3. One design or technical decision you made that you know is not ideal, but accepted due to time constraints.

**Calling Supabase only from the client (no dedicated backend API layer).**

All Supabase calls are made from the browser via the Supabase JS client. That keeps the demo small and uses Supabase’s RLS for security, but it has downsides:

- **Leaky abstractions**: Frontend code is coupled to Supabase types, table names, and RLS. Swapping the backend later would require changes across many components.
- **Harder to add server-side logic**: Validation, rate limiting, and auditing are easier and safer in a backend. Right now we depend entirely on RLS and client-side checks.
- **Keys and logic in the client**: The anon key is in the client; security relies entirely on RLS and correct policies. A backend would allow a service role only on the server and keep more logic and secrets off the client.

A more robust design would introduce a small **Next.js API Routes (or Route Handlers)** layer that talks to Supabase server-side, and have the UI call those APIs instead of the Supabase client directly. That was skipped to ship the assignment quickly.

---

### 4. How would you modify the system if…

**a) Firebase/Supabase is removed**

- Introduce a **backend service** (Node/Next API routes, or a separate service in Go/Rust/Node) that owns all data and auth.
- **Database**: Use PostgreSQL (or MySQL) via an ORM (e.g. Prisma, Drizzle) or raw SQL. Migrations would define `users` and `tasks` and indexes.
- **Auth**: Integrate a dedicated auth system (e.g. **Auth.js / NextAuth**, **Clerk**, **Lucia**, or a custom JWT flow with something like **Argon2** for passwords and **jose** for tokens). Sessions could be cookies or bearer tokens.
- **API**: Replace Supabase client calls with **REST** (or tRPC/GraphQL) to this backend. Frontend would call `/api/tasks`, `/api/auth/login`, etc., and the backend would validate the session and apply authorization (e.g. “only this user’s tasks”).
- **Deployment**: Backend can run on Vercel (serverless) or on a long-lived process (Railway, Fly, AWS, etc.); DB can be managed (e.g. Neon, PlanetScale, RDS).

**b) Role-based access is introduced**

- **Data model**: Add a `roles` table and a `user_roles` (or `role` on `users`) and possibly `task_assignee` / `task_owner` so tasks can be shared or assigned.
- **Backend**: Every task API would resolve the current user, load their roles (e.g. `admin`, `manager`, `member`), and apply rules (e.g. admins see all tasks; managers see team tasks; members see own + assigned).
- **Policies**: Encode rules in backend logic or, if staying on Supabase, in RLS that uses `auth.jwt() ->> 'role'` or a small `get_my_roles()` helper. UI would show/hide actions and routes based on role.
- **Invites and teams**: Optionally add `organizations` / `teams` and membership tables so “manager” and “member” are scoped to a team rather than global.

**c) Activity/audit logs are required**

- **New storage**: Add an `activity_logs` (or `audit_events`) table: e.g. `id`, `user_id`, `action` (e.g. `task.created`, `task.updated`, `task.deleted`, `login`), `resource_type`, `resource_id`, `payload` (JSON), `ip`, `user_agent`, `created_at`.
- **Writing logs**: In the backend (or in Supabase Edge Functions / DB triggers), after each mutation or login, insert a row. Prefer **server-side** writes so clients cannot skip or forge events.
- **Retention and indexing**: Index by `user_id`, `resource_type`, and `created_at` for “activity for user X” or “history for task Y”. Define retention and archive/delete old logs if needed.
- **UI**: Add an “Activity” or “Audit” view (and/or API) that queries this table with filters and pagination, restricted by role (e.g. admins see all, users see own).

---

## 📜 License

MIT (or as specified for the assignment).
