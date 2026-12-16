# Admin Setup Guide

Your MessageStack platform is now configured for controlled access with admin capabilities.

## 🎯 What's Changed

### 1. Removed Self-Signup
- ✅ No more "Get Started" page
- ✅ Users can only be created by you via Supabase
- ✅ Login page shows "Contact us for an account" instead of signup link

### 2. Public Demo Added
- ✅ Anyone can visit `/demo/dashboard` - no login required
- ✅ Shows sample projects with populated data
- ✅ Can click through all features (research, analytics, message grid, copy engine)
- ✅ Homepage "Try Live Demo" button goes to public demo

### 3. Admin Role Created
- ✅ Admin users can see ALL projects (not just their own)
- ✅ Admin users can modify any project
- ✅ Special admin-only features coming soon (user management, settings)

### 4. Create Project Works
- ✅ "New Project" button is functional
- ✅ Opens modal to create project
- ✅ Saves to real database
- ✅ Projects appear immediately in dashboard

---

## 🔧 Setup Your Admin Account

### Step 1: Create Admin User in Supabase

1. **Go to Supabase SQL Editor**
2. **Run this script** (copy from `supabase-admin-setup.sql`):

```sql
-- Add admin column (run once)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

-- Then create admin policies (run once)
-- Copy rest from supabase-admin-setup.sql
```

### Step 2: Sign Up Your Admin Account

Even though self-signup is disabled for public, you can still create your account:

**Option A: Create via Supabase Dashboard** (Recommended)
1. Go to **Authentication** → **Users** → **Add user**
2. Email: `ollie@boesenandco.com`
3. Password: `[choose a secure password]`
4. Click "Create user"

**Option B: Temporarily enable the signup**
1. I can re-enable signup temporarily
2. You sign up
3. I disable it again

### Step 3: Make Yourself Admin

In Supabase SQL Editor, run:

```sql
SELECT make_user_admin('ollie@boesenandco.com');
```

You should see: `"Success: ollie@boesenandco.com is now an admin"`

### Step 4: Log Out and Back In

Your session needs to refresh to pick up admin permissions:
1. Sign out
2. Sign back in
3. You now have admin access!

---

## 👤 How to Add New Users (Controlled Access)

Since self-signup is disabled, you add users manually:

### Method 1: Via Supabase Dashboard (Easiest)

1. **Go to Supabase** → **Authentication** → **Users**
2. **Click** "Add user" (green button, top right)
3. **Enter**:
   - Email address
   - Temporary password (share with them privately)
   - Auto Confirm User: YES (check this box)
4. **Click** "Create user"
5. **Share credentials** with them via email/Slack/etc.
6. **They can login** immediately at your site

### Method 2: Via SQL (Bulk users)

```sql
-- This creates the auth user and profile automatically
INSERT INTO auth.users (email, encrypted_password, email_confirmed_at)
VALUES ('user@example.com', crypt('temporary-password', gen_salt('bf')), NOW());
```

---

## 🎭 Demo vs Real Accounts

### Public Demo (`/demo/dashboard`)
- ✅ No login required
- ✅ Anyone can access
- ✅ Shows 3 sample projects
- ✅ All features work with demo data
- ✅ Nothing saves (resets on refresh)

### Real Login (`/login` → `/dashboard/client`)
- ✅ Requires account (you create them)
- ✅ Shows user's real projects
- ✅ Can create/edit/delete projects
- ✅ All data persists to database
- ✅ Your "ollie@boesenandco.com" account is here

### Admin Account (Coming Soon: `/admin`)
- ✅ See all users' projects
- ✅ Manage user accounts
- ✅ Platform settings
- ✅ Analytics across all users

---

## ✅ Test Your Setup

### 1. Test Public Demo
- Go to: http://localhost:3000
- Click "Try Live Demo"
- Should go to `/demo/dashboard`
- ✅ No login required
- ✅ See 3 sample projects
- ✅ Can click Research, Analytics, Message Grid, Copy Engine

### 2. Test Your Real Account
- Go to: http://localhost:3000/login
- Login with: `ollie@boesenandco.com`
- Should go to `/dashboard/client`
- ✅ See your real name
- ✅ Empty state or your real projects
- ✅ Click "New Project" → Opens modal
- ✅ Create a test project → Saves to database!

### 3. Test Admin Access (After Step 3 above)
- Login as admin
- Go to dashboard
- ✅ Can see all projects from all users
- ✅ (Admin dashboard coming soon)

---

## 📋 Current User Accounts

After initial setup, you should have:

1. **ollie@boesenandco.com**
   - Type: Client (can become admin)
   - Projects: Your real projects
   - Access: Full platform features

2. **(Add team members as needed)**
   - Type: Client
   - Projects: Their own projects only
   - Access: Standard platform features

---

## 🚀 Next Steps

1. **Run the admin SQL script** (`supabase-admin-setup.sql`)
2. **Create your account** (ollie@boesenandco.com)
3. **Make yourself admin** with SQL command
4. **Test creating a project**
5. **Add team members** as needed via Supabase dashboard

---

## 🔒 Security Notes

- ✅ Self-signup is completely disabled
- ✅ Only you can create user accounts
- ✅ Row-level security ensures users only see their own data
- ✅ Admin can see all data (by design)
- ✅ All passwords are encrypted by Supabase
- ✅ Sessions are secure and expire automatically

---

## ❓ Common Tasks

### Add a New Client
1. Supabase → Authentication → Users → Add user
2. Share credentials privately
3. They login and can start creating projects

### Remove a User
1. Supabase → Authentication → Users → Find user → Delete
2. All their projects are automatically deleted (CASCADE)

### Reset Someone's Password
1. Supabase → Authentication → Users → Find user → Send password reset email
2. OR: Delete and recreate with new password

### Make Someone Admin
```sql
SELECT make_user_admin('their-email@example.com');
```

### Remove Admin Access
```sql
UPDATE public.profiles SET is_admin = false WHERE email = 'their-email@example.com';
```

---

Need help? Let me know!
