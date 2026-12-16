# SitecoreAI Surveys - Quick Setup Guide

## What You're Getting

✅ **1 Pre-populated Project:** SitecoreAI Platform Launch
✅ **5 Comprehensive Surveys:**
  - Leadership (C-suite, VPs) - 8 questions
  - Prospects (Evaluating Sitecore) - 8 questions
  - Customers (Current users) - 9 questions
  - Analysts (Gartner, Forrester) - 8 questions
  - Partners (Agencies, SIs) - 9 questions

✅ **42 Total Research Questions** based on real Symposium 2025 announcements

---

## Prerequisites

✅ Supabase configured and running
✅ Admin user created (you!)
✅ Database schema applied (supabase-schema.sql already run)

---

## Step 1: Import the Surveys (2 minutes)

1. **Open Supabase Dashboard**
   → Go to your project: https://app.supabase.com

2. **Open SQL Editor**
   → Click **SQL Editor** in left sidebar
   → Click **New Query**

3. **Copy & Paste**
   → Open: `scripts/create-sitecore-project.sql`
   → Copy entire contents
   → Paste into SQL Editor

4. **Run the Script**
   → Click **Run** (or Cmd/Ctrl + Enter)
   → Should see: ✅ "Successfully created SitecoreAI project"

---

## Step 2: View in MessageStack (1 minute)

1. **Login to MessageStack**
   → Go to: http://localhost:3000/login
   → Sign in with your admin account

2. **Open Dashboard**
   → You should see new project: **"SitecoreAI Platform Launch"**

3. **Click "Open" on the project**
   → Goes to project overview

4. **Navigate to Research & Insights**
   → Click "Research" quick link
   → Or go to: http://localhost:3000/project/[project-id]/research

5. **View Your 5 Surveys!**
   → All surveys should be listed
   → Each with full question sets

---

## Step 3: Review the Surveys

### Leadership Survey
**Target:** CEOs, CMOs, VPs
**Questions:**
- Top 3 business priorities for digital
- View of AI in digital strategy
- Confidence factors for AI-first platforms
- Competitive evaluation criteria
- ROI proof point importance
- And more...

### Prospect Survey
**Target:** Organizations evaluating DXP
**Questions:**
- What prompted platform evaluation?
- Competitive alternatives being reviewed
- Agentic Studio differentiation
- Migration concerns
- Buying process preferences
- And more...

### Customer Survey
**Target:** Existing Sitecore users
**Questions:**
- Current product usage
- Reaction to rebrand
- Excitement about new features
- Pain points and frustrations
- Net Promoter Score
- And more...

### Analyst Survey
**Target:** Industry analysts
**Questions:**
- Strategic direction assessment
- Competitive positioning
- Market trend importance
- Vendor viability
- Key differentiators
- And more...

### Partner Survey
**Target:** Agencies, SIs, ISVs
**Questions:**
- Partner practice impact
- Studio Marketplace opportunity
- Service opportunities
- Competitive positioning
- Support needs
- And more...

---

## What's Included in Each Survey

### Survey Metadata
- **Title:** Descriptive name
- **Description:** Purpose and focus
- **Audience:** Target stakeholder group
- **Status:** Active (ready to deploy)

### Question Types
- **Multiple Choice:** Select one or multiple options
- **Scale:** 1-5 rating scales
- **Text:** Open-ended responses

### Based on Real Data
All surveys incorporate:
- ✅ Actual SitecoreAI features (Agentic Studio, Studio Marketplace)
- ✅ Real proof points (371% ROI, 50% conversion lift)
- ✅ Symposium 2025 announcements (Orlando, November 2025)
- ✅ Competitive intelligence (Adobe, Optimizely, Contentful)
- ✅ Customer examples (Berkeley Homes, AFL, Regal Rexnord, Hexagon)

---

## Troubleshooting

### "No admin user found" error

**Solution:**
1. Make yourself admin first:
```sql
SELECT make_user_admin('your-email@example.com');
```
2. Then run the import script again

### Can't see the project

**Check:**
1. Did the SQL run successfully? Look for success message
2. Are you logged in as the admin user?
3. Try refreshing the dashboard page

### Surveys aren't showing

**Check:**
1. Go to Supabase → Table Editor → `research_data`
2. Look for your project_id
3. Check `survey_data` column has JSON data
4. If empty, re-run the import script

---

## Next Steps

### 1. Customize the Surveys (Optional)

You can:
- Add more questions
- Edit existing questions
- Change question types
- Update audiences

**How:** Use the "Add Questions" button in the Research page

### 2. Deploy to Stakeholders

**Distribution ideas:**
- Email to stakeholder groups
- Embed in Symposium follow-up
- Share in customer portal
- Include in partner communications
- Use in analyst briefings

### 3. Collect Responses

Currently, the surveys don't collect responses (placeholder functionality). To add response collection:
- Build a survey response form
- Store responses in `research_data.responses` JSON field
- Create analytics dashboard

### 4. Generate Insights

Use the collected data to:
- Validate messaging positioning
- Identify concerns and objections
- Prioritize feature development
- Refine competitive positioning
- Build customer success stories

---

## Documentation

📖 **Full Documentation:**
   → `.same/sitecore-surveys-readme.md`
   → Includes all survey details, research themes, and competitive intelligence

📊 **Survey Questions:**
   → All 42 questions listed in documentation
   → Organized by stakeholder group

🎯 **Strategic Context:**
   → Symposium 2025 highlights
   → SitecoreAI key features
   → Competitive landscape
   → Customer proof points

---

## Support

**Questions?**
- Check `.same/sitecore-surveys-readme.md` for detailed info
- Review `scripts/create-sitecore-project.sql` to see the data structure
- Contact Same support at support@same.new

**Found an issue?**
- The surveys are editable - you can modify directly in the UI
- Or update the SQL script and re-run

---

**You're all set!** 🎉
Go to your dashboard and explore the 5 SitecoreAI research surveys.
