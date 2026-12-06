# Student Task System

**SSE3308 – Web Application Development**

A secure, serverless task manager for students built with **React (Vite)** and **Supabase**
(Auth, Postgres database with Row Level Security, Realtime, Edge Functions).
Each student signs in and manages their own tasks with **due dates**. Tasks are sorted
by the closest deadline, can be **edited**, and appear on a **calendar**.

Runs entirely on the **Supabase Free plan**. No credit card is needed.

> **Note on the platform:** The assignment brief names Firebase. This version uses
> Supabase because Firebase Cloud Functions need the paid Blaze plan. Each Firebase
> part has a direct Supabase equivalent:
>
> | Firebase (brief) | Supabase (this project) |
> |---|---|
> | Firebase Authentication | Supabase Auth (email + password) |
> | Cloud Firestore + real-time listener | Postgres `tasks` table + Supabase Realtime |
> | Callable Cloud Functions | Edge Functions (`create-task`, `update-task`, `toggle-task`, `delete-task`) |
> | Firestore Security Rules | Postgres Row Level Security (RLS) policies |

---

## 1. Features (mapped to the assignment)

| # | Requirement | Where it is implemented |
|---|-------------|-------------------------|
| 1 | **Authentication**: register, login, logout | `src/pages/AuthPage.jsx`, `src/context/AuthProvider.jsx`, Logout in `src/components/Layout.jsx` |
| 2 | **Task dashboard**: the signed-in student's own tasks, closest due date on top, finished tasks at the bottom | `src/pages/Dashboard.jsx`, `src/hooks/useTasks.js`, `src/utils/dates.js` |
| 3 | **Task operations**: add (with optional due date), edit, mark done/not done, delete | `src/components/AddTaskForm.jsx`, `src/components/TaskItem.jsx` |
| 4 | **Server functions**: create, update, toggle, delete | `supabase/functions/create-task`, `update-task`, `toggle-task`, `delete-task` |
| 5 | **Security**: validate inputs, verify UID, check ownership, protect reads | `supabase/functions/_shared/utils.ts` + RLS in `supabase/migrations/` |
| + | **Calendar**: month view of what is due each day, add tasks for a chosen day | `src/pages/Calendar.jsx` |
| UI | Responsive layout (phone, tablet, laptop) with the same menu everywhere | `src/index.css`, `src/components/Layout.jsx` |

## 2. Project structure

```
student-task-system/
├── .env.example                 # copy to .env.local and fill in
├── index.html
├── package.json
├── supabase/
│   ├── config.toml              # function settings (functions check the JWT themselves)
│   ├── migrations/
│   │   ├── 20261201000000_create_tasks.sql   # table + RLS + Realtime
│   │   └── 20261201010000_add_due_date.sql   # due_date column
│   └── functions/
│       ├── _shared/utils.ts     # auth check, validation, ownership check, CORS
│       ├── create-task/index.ts
│       ├── update-task/index.ts
│       ├── toggle-task/index.ts
│       └── delete-task/index.ts
└── src/
    ├── main.jsx                 # entry point, wraps App in AuthProvider
    ├── App.jsx                  # shows AuthPage or Dashboard / Calendar / Profile
    ├── supabaseClient.js        # Supabase client (URL + publishable key)
    ├── index.css                # pink & purple responsive design
    ├── context/                 # auth state (onAuthStateChange)
    ├── hooks/useTasks.js        # shared task list + actions
    ├── services/tasks.js        # Realtime list + Edge Function calls
    ├── utils/                   # dates (sorting, due labels), friendly errors
    ├── components/              # Layout, TaskItem, AddTaskForm, Toasts, Icons
    └── pages/                   # AuthPage, Dashboard, Calendar, Profile
```

---

## 3. Setup (about 10 minutes, all free)

### 3.1 Create the Supabase project
1. Sign up at <https://supabase.com> and click **New project**.
   Choose a region near you (e.g. *Southeast Asia (Singapore)*) and set a database password.
2. **Authentication → Sign In / Providers → Email:** keep Email enabled and turn
   **"Confirm email" OFF** for an easy demo.

### 3.2 Create the table and security rules
In **SQL Editor → New query**, run these two files **in order** (paste each one, then click **Run**):
1. `supabase/migrations/20261201000000_create_tasks.sql`
2. `supabase/migrations/20261201010000_add_due_date.sql`

Check **Table Editor → tasks**. It should show **RLS enabled** and a `due_date` column.

### 3.3 Connect the React app
1. **Project Settings → API Keys**: copy the **Project URL** and the **publishable key** (`sb_publishable_…`).
2. Copy `.env.example` to `.env.local` and fill in:
   ```
   VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxx
   ```
   **Never** put the secret / service_role key in this file.

### 3.4 Deploy the Edge Functions
```bash
npx supabase login
npx supabase link --project-ref YOUR-PROJECT-REF
npx supabase functions deploy --use-api       # deploys all 4 functions
```
If your CLI doesn't recognise `--use-api`, run `npx supabase functions deploy`.
Check **Edge Functions** in the dashboard: `create-task`, `update-task`, `toggle-task` and `delete-task`.

### 3.5 Run
```bash
npm install
npm run dev
```
Open <http://localhost:5173>.

### 3.6 (Optional) Put the website online for free
`npm run build` produces a `dist/` folder. Drag it onto <https://app.netlify.com/drop>,
or import the repo into Vercel and add the two `VITE_…` environment variables.

---

## 4. How Auth, the database and Edge Functions work together

```
 ┌──────────────────────────── React app (browser) ────────────────────────────┐
 │ 1. supabase.auth.signUp / signInWithPassword ──► user gets a JWT (has UID)   │
 │                                                                              │
 │ 2. READ : supabase.from("tasks").select()   ◄── live refresh via Realtime   │
 │           └─► Postgres RLS: only rows where user_id = auth.uid()             │
 │                                                                              │
 │ 3. WRITE: supabase.functions.invoke("create-task" | "update-task" |          │
 │                                     "toggle-task" | "delete-task")           │
 └──────────────────────────────────────────────────────────────────────────────┘
                     │                                           ▲
                     ▼                                           │ Realtime change event
 ┌──────── Edge Function (Deno, server) ────────┐   ┌──────── Postgres ────────┐
 │ • auth.getUser(JWT) → verified UID           │   │ tasks                    │
 │ • validate title / due date / task id        │──►│  id, user_id, title,     │
 │ • check task.user_id == UID (ownership)      │   │  completed, due_date,    │
 │ • write with secret key (server only)        │   │  created_at   (RLS ON)   │
 └───────────────────────────────────────────────┘   └──────────────────────────┘
```

1. **Supabase Auth** identifies the student. After login, the browser holds a JWT
   with the student's **user ID**.
2. **The database** stores each task with the owner's `user_id` and an optional `due_date`.
   The app loads the student's tasks and listens with **Realtime**, so changes appear
   instantly on the Dashboard and the Calendar. The **RLS policy** allows `SELECT` only
   when `auth.uid() = user_id`. Browser users have no `INSERT/UPDATE/DELETE` privileges.
3. **Edge Functions** do every write. The function verifies the JWT to get the real UID,
   validates the input (title 1–100 chars; due date a real `YYYY-MM-DD` date) and checks
   that the task belongs to the caller. Only then does it write, using the server-only secret key.

### Security design

| Threat | Protection |
|--------|-----------|
| Not logged in | Functions return `401 unauthenticated`. RLS gives anonymous users nothing. |
| Reading another student's tasks | RLS policy `auth.uid() = user_id` returns zero rows |
| Writing directly to the table from the browser | `revoke insert, update, delete … from anon, authenticated` → `permission denied` |
| Faking the owner on create | `user_id` comes from the verified JWT, never from the request body |
| Editing, toggling or deleting someone else's task | Function checks `task.user_id === uid` and otherwise returns `403 permission-denied` |
| Bad input | Title 1–100 chars, trimmed, control chars stripped (also a DB `CHECK`). Due date must be a real date between 2000 and 2100. Task ID must be a UUID. |
| Race conditions | Toggle uses a conditional update, so the server returns `409` if the task changed in between |
| Spam | Max 200 tasks per user |
| Secret key leak | Secret key only in Edge Functions. The browser has only the publishable key. |

---

## 5. Demonstration script (two accounts)

1. **Register Student A.** Add 3–4 tasks with different due dates (one in the past, one
   today, one next week) and one without a date. Show that the list orders them by the
   closest deadline (overdue first) and labels them *Overdue* / *Due today* / *Due in X days*.
2. **Edit** a task (pencil icon): change its title and due date. It moves to the right place in the list.
3. **Tick** a task. It moves down to **Completed**. Untick it and it moves back. **Delete** one.
4. Open **Calendar** to show the tasks on their due days. Click a day and add a task for that day.
5. **Logout** and **register Student B**. B's Dashboard and Calendar are **empty**,
   so B cannot see A's tasks. Add a task as B.
6. In the Supabase dashboard, show **Table Editor → tasks**: both students' rows exist,
   each with a different `user_id`. That proves the isolation comes from RLS and the functions, not the UI.
7. Show the app on phone, tablet and laptop sizes (browser DevTools device toolbar, or resize the window).
8. Explain the flow using section 4.

---

## 6. Troubleshooting

| Problem | Fix |
|---------|-----|
| Red "Supabase is not configured" box | Create `.env.local` (section 3.3) and **restart** `npm run dev` |
| "Could not reach the server. Are the Edge Functions deployed?" | Run section 3.4. Check the dashboard lists all 4 functions. |
| "Could not create/update the task" or `column "due_date" does not exist` | Run the second SQL file (section 3.2) |
| Editing a task fails but adding works | `update-task` isn't deployed. Run `npx supabase functions deploy --use-api` again. |
| "Check your email to confirm" after registering | Turn off **Confirm email** (section 3.1) |
| List doesn't update live | Re-run the first SQL file (it adds the table to Realtime). The app also reloads after each action. |
| Free project paused | Free projects pause after about a week of inactivity. Click **Restore** in the dashboard before your demo. |
