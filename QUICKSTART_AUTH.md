# Quick Start: Real Authentication Setup

I've just updated your app to use **real authentication** with Supabase! Here's what changed and what you need to do:

## ✅ What's New

### Login Page
- Now uses real Supabase authentication
- Creates actual user sessions
- Shows proper error messages
- Google/GitHub login ready (when enabled in Supabase)

### Dashboard
- Shows your **real name** from your profile
- Loads your **real projects** from the database
- Shows empty state if you have no projects yet
- Sign out clears your session properly

### Sign Up
- Creates real user accounts
- Saves profile information
- Generates secure temporary password
- Email verification (optional)

---

## 🚀 Setup Steps (Required)

### Step 1: Create Supabase Project (5 minutes)

1. Go to [https://supabase.com](https://supabase.com)
2. Sign up (free tier is fine)
3. Click "New Project"
   - **Name**: `messagestack`
   - **Password**: Choose a strong password (save it!)
   - **Region**: Choose closest to you
4. Wait 2-3 minutes for setup

### Step 2: Run Database Schema (2 minutes)

1. In Supabase dashboard, click **SQL Editor** (left sidebar)
2. Click **New Query**
3. Open `supabase-schema.sql` from your project
4. Copy entire contents
5. Paste into SQL editor
6. Click **Run**
7. ✅ Should see "Success. No rows returned"

### Step 3: Get API Keys (1 minute)

1. In Supabase, click **Settings** (gear icon) → **API**
2. Copy these two values:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon public**: Long key starting with `eyJhb...`

### Step 4: Add Environment Variables (1 minute)

1. Create `.env.local` in your project root:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

2. Restart your dev server:
```bash
bun run dev
```

### Step 5: Disable Email Confirmation (Optional - for testing)

1. In Supabase → **Authentication** → **Providers** → **Email**
2. Turn OFF "Confirm email"
3. This lets you test immediately without clicking email links

---

## ✅ Test It Out

### Create Your First Account

1. Go to http://localhost:3000/get-started
2. Fill out the form
3. Click "Continue"
4. Choose "7-Day Free Trial"
5. **Save the temporary password** shown on screen
6. Click "Go to Login"
7. Login with your email and temp password
8. **You should see your name on the dashboard!**

### What You'll See

**Dashboard will show:**
- ✅ Your real name (from signup form)
- ✅ "No projects yet" message
- ✅ Empty state with "Create Your First Project"

**This is correct!** New users start with zero projects.

---

## 🎯 Create Demo Account (Optional)

If you want the "Try Demo" buttons to work:

1. Go to `/get-started`
2. Use these credentials:
   - **Email**: `demo@messagestack.ai`
   - **Name**: `Demo User`
   - **Company**: `MessageStack Demo`
3. Complete signup
4. Now "Try Client Demo" button will work!

---

## 🐛 Troubleshooting

### "Invalid API key" error
- Check `.env.local` has correct values
- Restart dev server: `bun run dev`

### "Email already registered"
- That email exists! Try:
  - Different email, OR
  - Login instead of signup

### Can't see my name on dashboard
- Check Supabase → **Table Editor** → `profiles`
- Your user should be there with `full_name` filled
- If not, the profile wasn't created - check console for errors

### Dashboard shows loading forever
- Open browser console (F12)
- Look for errors
- Common: Authentication failed → Check if logged in

### Demo buttons don't work
- Create the demo account (see above)
- Or just use regular login

---

## 📊 Check Your Data

### Verify Everything is Working

1. **Check Users**:
   - Supabase → **Authentication** → **Users**
   - Should see your email

2. **Check Profile**:
   - Supabase → **Table Editor** → `profiles`
   - Should see your full name, company, etc.

3. **Check Session**:
   - Login
   - Refresh page
   - Should stay logged in ✅

---

## 🎉 Next Steps

Once authentication is working:

1. **Create projects** - I'll add the "New Project" functionality
2. **Save research data** - Demo pages will save to database
3. **Add team members** - Share projects with colleagues
4. **Deploy** - Put it live with Vercel + Supabase

---

## 💡 Tips

### For Development
- Keep Supabase dashboard open
- Check **Table Editor** to see data being saved
- Use **SQL Editor** for quick queries

### For Production
- Enable email confirmation
- Set up custom email templates
- Configure row-level security (already done!)
- Add proper error handling

---

## 📚 Full Documentation

For detailed info, see:
- `SUPABASE_SETUP.md` - Complete setup guide
- `.same/backend-implementation.md` - What's been built
- `.same/todos.md` - What's next

---

## ❓ Need Help?

If something's not working:
1. Check browser console for errors
2. Check Supabase logs (Logs & Observability)
3. Verify `.env.local` is correct
4. Make sure dev server restarted after adding env vars

**Common issue**: Forgot to restart dev server after adding `.env.local` → Always restart!
