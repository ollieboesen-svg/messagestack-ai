# Supabase Backend Setup Guide

This guide will help you set up a real backend for MessageStack using Supabase (PostgreSQL + Authentication).

## What You'll Get

✅ **Real user accounts** - Sign up, login, logout with session management
✅ **Project management** - Create, edit, delete projects
✅ **Data persistence** - Save research, analytics, frameworks, generated copy
✅ **Row-level security** - Users can only see their own data
✅ **Social authentication** - Google and GitHub login (optional)

---

## Step 1: Create Supabase Account

1. Go to [https://supabase.com](https://supabase.com)
2. Click "Start your project" and sign up (free tier available)
3. Create a new project:
   - **Name**: `messagestack` (or your choice)
   - **Database Password**: Choose a strong password
   - **Region**: Select closest to you
   - Wait 2-3 minutes for project to initialize

---

## Step 2: Run Database Schema

1. In your Supabase dashboard, click **SQL Editor** in the left sidebar
2. Click **New Query**
3. Copy the entire contents of `supabase-schema.sql` (in this project root)
4. Paste into the SQL editor
5. Click **Run** (bottom right)
6. ✅ You should see "Success. No rows returned"

This creates all tables, security policies, and triggers.

---

## Step 3: Get Your API Keys

1. In Supabase dashboard, click **Settings** (gear icon) → **API**
2. Find these values:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon public key**: Starts with `eyJhb...`

---

## Step 4: Configure Environment Variables

1. In your MessageStack project, create `.env.local`:

```bash
cp .env.local.example .env.local
```

2. Edit `.env.local` and add your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

3. Restart your dev server:

```bash
bun run dev
```

---

## Step 5: Test Authentication

### Sign Up New User:
1. Go to `/get-started`
2. Fill out the form
3. Choose "7-Day Free Trial"
4. Enter email and password on the signup page
5. Check Supabase dashboard → **Authentication** → **Users** to see new user

### Login:
1. Go to `/login`
2. Enter your email and password
3. You should be redirected to `/dashboard/client`

### Verify Database:
1. In Supabase, go to **Table Editor**
2. Check `profiles` table - you should see your user
3. Create a project - check `projects` table

---

## Step 6: Enable Social Auth (Optional)

### Google Login:
1. In Supabase dashboard → **Authentication** → **Providers**
2. Enable **Google**
3. Follow Supabase instructions to:
   - Create Google OAuth app
   - Add Client ID and Secret
4. The login page will automatically use real Google auth

### GitHub Login:
1. In Supabase → **Authentication** → **Providers**
2. Enable **GitHub**
3. Follow Supabase instructions to:
   - Create GitHub OAuth app
   - Add Client ID and Secret

---

## Step 7: Verify Everything Works

### Test Checklist:
- [ ] Sign up new user → Check `profiles` table
- [ ] Login with email/password → Redirects to dashboard
- [ ] Create new project → Check `projects` table
- [ ] Save research data → Check `research_data` table
- [ ] Generate copy → Check `generated_copy` table
- [ ] Logout → Session cleared
- [ ] Login again → See your projects

---

## What's Already Implemented

The following files are ready to use:

### Authentication:
- `src/lib/supabase.ts` - Supabase client configuration
- `src/lib/auth.ts` - Sign up, login, logout functions
- `src/lib/projects.ts` - Project CRUD operations

### Next Steps (You need to update):
1. Update `/login/page.tsx` to use real auth
2. Update `/get-started/page.tsx` to create real users
3. Update `/dashboard/client/page.tsx` to fetch real projects
4. Add "Create Project" functionality
5. Update demo project pages to save/load real data

---

## Common Issues

### ❌ "Invalid API key"
- Check `.env.local` has correct values
- Restart dev server after changing `.env.local`

### ❌ "Row Level Security violation"
- Make sure you ran the full `supabase-schema.sql`
- Check Authentication → Users to verify user exists

### ❌ "Email not confirmed"
- In Supabase → Authentication → Settings
- Disable "Enable email confirmations" for testing
- Or check your email for confirmation link

### ❌ Can't see data in tables
- Log in first (authentication required)
- Check browser console for errors
- Verify RLS policies are created

---

## Database Structure

```
profiles (users)
  ↓
projects
  ├─ research_data
  ├─ strategy_data
  ├─ message_frameworks
  └─ generated_copy
```

Each user can have multiple projects.
Each project can have research, strategy, frameworks, and generated copy.
All data is secured with Row-Level Security (users can only see their own data).

---

## Next Steps

Now that the backend is ready, you need to:

1. ✅ **Update login page** - Use `signIn()` from `src/lib/auth.ts`
2. ✅ **Update signup page** - Use `signUp()` from `src/lib/auth.ts`
3. ✅ **Update dashboards** - Use `getUserProjects()` from `src/lib/projects.ts`
4. ✅ **Add create project** - Use `createProject()` from `src/lib/projects.ts`
5. ✅ **Save demo data** - Use `saveResearchData()`, `saveStrategyData()`, etc.

Ready to implement? Let me know and I'll update the frontend components!
