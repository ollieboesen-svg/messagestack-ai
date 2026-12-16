# Survey Distribution System - Setup Guide

## 🎉 What You Just Got

Your MessageStack app now has a **complete survey distribution and response collection system**!

**New Features:**
- ✅ Public survey pages (shareable URLs)
- ✅ Share Survey button with copy-to-clipboard
- ✅ Response collection from stakeholders (no login required)
- ✅ Response count tracking
- ✅ Response viewer in admin dashboard
- ✅ CSV export for analysis

---

## ⚡ Quick Start (5 Minutes)

### Step 1: Run Database Migration

**You need to create the `survey_responses` table in Supabase.**

1. **Open Supabase Dashboard**
   - Go to: https://app.supabase.com
   - Select your MessageStack project

2. **Open SQL Editor**
   - Click "SQL Editor" in left sidebar
   - Click "+ New Query"

3. **Copy & Run Migration**
   - Open file: `messagestack-ai/supabase-survey-responses.sql`
   - Copy entire contents
   - Paste into SQL Editor
   - Click "Run" (or Cmd/Ctrl + Enter)

4. **Verify Success**
   - Should see: "Survey responses table created successfully!"
   - Go to Table Editor → See new `survey_responses` table

---

### Step 2: Import SitecoreAI Surveys (If Not Done)

**If you haven't imported the 5 SitecoreAI surveys yet:**

1. Open Supabase SQL Editor (same as above)
2. Open file: `messagestack-ai/scripts/create-sitecore-project.sql`
3. Copy and paste entire contents
4. Click "Run"
5. Should see: "Successfully created SitecoreAI project"

**Already imported?** Skip to Step 3!

---

### Step 3: Test the System

1. **Login to MessageStack**
   - Go to: http://localhost:3000
   - Sign in with your admin account

2. **Open SitecoreAI Project**
   - Go to Dashboard
   - Click "SitecoreAI Platform Launch" project
   - Navigate to "Research & Insights"

3. **Share a Survey**
   - Find any survey (e.g., "Executive Leadership Survey")
   - Click "Share" button
   - Link copied to clipboard automatically!
   - Notice the "✓ Copied!" confirmation

4. **Test Survey Response**
   - Open a new **incognito/private browser window**
   - Paste the survey link
   - Fill out the survey
   - Submit response
   - See "Thank You!" confirmation

5. **View Responses**
   - Go back to Research page (admin view)
   - See response count updated (e.g., "1 responses")
   - Click "Responses" button
   - See the submitted response
   - Click "Export CSV" to download data

---

## 🚀 How It Works

### **Admin Workflow (You)**

```
1. Create survey in Research page
   ↓
2. Add questions
   ↓
3. Click "Share" button
   ↓
4. Link copied to clipboard
   ↓
5. Send link to stakeholders via:
   - Email
   - Slack
   - LinkedIn
   - Newsletter
   ↓
6. Monitor responses in real-time
   ↓
7. View individual responses
   ↓
8. Export to CSV for analysis
```

### **Respondent Workflow (Stakeholders)**

```
1. Receive survey link from you
   ↓
2. Click link → Opens public survey page
   ↓
3. (Optional) Enter name, email, role, company
   ↓
4. Answer questions one by one
   ↓
5. Submit survey
   ↓
6. See "Thank You!" confirmation
```

---

## 📋 Survey Link Format

Survey links look like this:

```
http://localhost:3000/survey/{projectId}_{surveyId}
```

**Example:**
```
http://localhost:3000/survey/abc123-def456_1
```

**For production (after deployment):**
```
https://yourapp.com/survey/abc123-def456_1
```

---

## 🎯 Using the System

### **Share Surveys**

1. Go to Research page for any project
2. Find survey you want to distribute
3. Click "Share" button
4. Link auto-copied to clipboard
5. Paste and send to stakeholders

### **View Responses**

1. Response count shows next to each survey
2. Click "Responses" button to expand
3. See all submitted responses
4. Click "Export CSV" to download

### **Response Data Includes:**

- Respondent name (if provided)
- Respondent email (if provided)
- Respondent role (if provided)
- Respondent company (if provided)
- All question answers
- Submission timestamp
- Response ID

---

## 📊 For Your SitecoreAI Surveys

You now have 5 ready-to-distribute surveys:

### **1. Executive Leadership Survey**
- **Target:** CEOs, CMOs, VPs
- **Questions:** 8
- **Share with:** Leadership team, executive prospects

### **2. Prospect Survey**
- **Target:** Organizations evaluating DXP
- **Questions:** 8
- **Share with:** Companies in sales pipeline

### **3. Customer Survey**
- **Target:** Existing Sitecore users
- **Questions:** 9
- **Share with:** Current customers, user community

### **4. Analyst Survey**
- **Target:** Gartner, Forrester analysts
- **Questions:** 8
- **Share with:** Industry analysts, tech press

### **5. Partner Survey**
- **Target:** Agencies, SIs, ISVs
- **Questions:** 9
- **Share with:** Partner network, resellers

**Distribution Ideas:**

- Email campaigns to each audience segment
- LinkedIn posts for prospects
- Customer newsletter for current users
- Partner portal for agencies/SIs
- Analyst briefing materials
- Symposium follow-up emails

---

## 💡 Pro Tips

### **Anonymous vs. Identified Responses**

All respondent info fields are **optional**:
- Name
- Email
- Role
- Company

Respondents can choose to:
- ✅ Provide full details (identified)
- ✅ Stay completely anonymous
- ✅ Mix (e.g., provide role but not name)

### **Response Privacy**

- Only project owners and admins can view responses
- Respondents don't need accounts
- No login required to take surveys
- Data stored securely in Supabase
- Row-Level Security enforced

### **Monitoring Progress**

Response count updates in real-time:
- Refresh Research page to see latest count
- Response count shows: "X responses"
- Click to expand and view details

---

## 🔍 Troubleshooting

### **"Survey not found" error when opening link**

**Cause:** Survey link might be malformed or survey was deleted

**Fix:**
1. Regenerate link by clicking "Share" again
2. Verify survey still exists in Research page
3. Check that project isn't archived

### **Can't see responses after submission**

**Cause:** Database migration not run, or RLS policy issue

**Fix:**
1. Verify `survey_responses` table exists in Supabase
2. Check Table Editor → `survey_responses`
3. Re-run migration if needed
4. Check browser console for errors

### **"Failed to submit survey" error**

**Cause:** Database connection issue or validation error

**Fix:**
1. Check browser console for detailed error
2. Verify all required questions are answered
3. Check Supabase connection in `.env.local`
4. Try submitting again

### **Export CSV doesn't download**

**Cause:** Browser popup blocker or JavaScript error

**Fix:**
1. Allow popups for localhost in browser settings
2. Check browser console for errors
3. Try different browser
4. Ensure responses exist before exporting

---

## 📈 Next Steps

### **Phase 2: Enhanced Analytics** (Available on Request)

Want more analytics features? We can add:

- ✅ Response rate charts (responses over time)
- ✅ Multiple choice question aggregation (bar charts)
- ✅ Scale question averages (score trends)
- ✅ Word clouds for open-ended responses
- ✅ Cross-tabulation (by role, company, etc.)
- ✅ Response completion time tracking
- ✅ Filter responses by date, respondent, etc.

### **Phase 3: Advanced Distribution** (Available on Request)

- ✅ Email survey invitations directly from app
- ✅ Scheduled survey campaigns
- ✅ QR codes for events/presentations
- ✅ Survey closing dates (auto-close)
- ✅ Response limits (first X responses only)
- ✅ Anonymous mode toggle
- ✅ Survey preview before sharing

---

## 📂 Files Created

### **Database**
- `supabase-survey-responses.sql` - Database migration

### **Code**
- `src/lib/survey-responses.ts` - Response CRUD operations
- `src/app/survey/[surveyId]/page.tsx` - Public survey page
- Updated: `src/app/project/[projectId]/research/page.tsx` - Added share & view responses

### **Documentation**
- `SURVEY-SYSTEM-SETUP.md` - This guide
- `.same/survey-testing-distribution-guide.md` - Technical details
- `.same/SURVEY-STATUS-SUMMARY.md` - Feature status

---

## ✅ You're Ready to Go!

**Next Actions:**

1. ✅ Run database migration (5 min)
2. ✅ Import surveys if not done (2 min)
3. ✅ Test by sharing a survey (2 min)
4. ✅ Send survey links to real stakeholders
5. ✅ Start collecting real feedback!

**Questions?** Check the troubleshooting section or see `.same/survey-testing-distribution-guide.md` for detailed technical documentation.

---

**Happy surveying!** 🎉
