# 🚀 Import Your Surveys NOW (2-Minute Guide)

## Step 1: Open the SQL Script

1. In Same IDE, open this file:
   ```
   messagestack-ai/scripts/create-sitecore-project.sql
   ```

2. **Select ALL the text** (Cmd+A or Ctrl+A)

3. **Copy it** (Cmd+C or Ctrl+C)

---

## Step 2: Open Supabase Dashboard

1. Go to: **https://app.supabase.com**

2. Sign in to your account

3. **Click on your MessageStack project** (the one you're using for this app)

---

## Step 3: Run the SQL

1. **Click "SQL Editor"** in the left sidebar

2. **Click "+ New Query"** button

3. **Paste the SQL** you copied (Cmd+V or Ctrl+V)

4. **Click "RUN"** button (or press Cmd+Enter / Ctrl+Enter)

5. **Wait 2-3 seconds** for it to complete

---

## Step 4: Verify Success

You should see a success message:

```
✅ Successfully created SitecoreAI project
```

If you see an error like "No admin user found":
- First run this SQL to make yourself admin:
  ```sql
  SELECT make_user_admin('your-email@example.com');
  ```
- Then run the import script again

---

## Step 5: View in Your App

1. **Go back to your app:** http://localhost:3000

2. **Login** with your admin account

3. **Open Dashboard:** You should see a new project:
   ```
   📊 SitecoreAI Platform Launch
   ```

4. **Click "Open"** on that project

5. **Navigate to "Research & Insights"** (click Research quick link)

6. **See your 5 surveys!** 🎉
   - Leadership Survey (8 questions)
   - Prospect Survey (8 questions)
   - Customer Survey (9 questions)
   - Analyst Survey (8 questions)
   - Partner Survey (9 questions)

---

## That's It!

The surveys are now live in your database and visible in your app.

**What You Just Did:**
- ✅ Created a new project in Supabase PostgreSQL
- ✅ Inserted 5 comprehensive surveys with 42 total questions
- ✅ Populated research data based on real Symposium 2025 content
- ✅ Made it accessible to your admin user

**Next Steps:**
- Edit surveys in the Research page
- Add more questions
- Collect responses (when that feature is built)
- Generate insights from survey data

---

**Questions?** See the full explanation in:
- `.same/supabase-integration-explained.md` (How Supabase works)
- `.same/sitecore-surveys-readme.md` (Survey details)
- `SITECORE-SETUP.md` (Setup guide)
