# How Supabase Works with MessageStack

## Overview: What is Supabase in Your App?

**Supabase is your complete backend infrastructure.** It's an open-source alternative to Firebase that provides:

1. **PostgreSQL Database** - Where ALL your persistent data lives
2. **Authentication System** - Handles user login, sessions, and security
3. **Row-Level Security (RLS)** - Automatic data access control
4. **Real-time Subscriptions** - Live data updates (not currently used in your app)
5. **REST API** - Automatically generated from your database schema

---

## The Big Picture: How Data Flows

```
┌─────────────────┐
│  Your Browser   │
│  (React/Next)   │
└────────┬────────┘
         │
         ↓
┌─────────────────────────────────┐
│   Supabase JavaScript Client    │
│   (@supabase/supabase-js)       │
└────────┬────────────────────────┘
         │
         ↓ HTTPS requests
         │
┌─────────────────────────────────┐
│   Supabase Cloud Service        │
│   ┌──────────────────────────┐  │
│   │  PostgreSQL Database     │  │
│   │  ├── profiles table      │  │
│   │  ├── projects table      │  │
│   │  ├── research_data table │  │
│   │  └── ...more tables      │  │
│   └──────────────────────────┘  │
│   ┌──────────────────────────┐  │
│   │  Auth System             │  │
│   │  ├── User sessions       │  │
│   │  ├── Password hashing    │  │
│   │  └── JWT tokens          │  │
│   └──────────────────────────┘  │
│   ┌──────────────────────────┐  │
│   │  Row-Level Security      │  │
│   │  (Automatic filtering)   │  │
│   └──────────────────────────┘  │
└─────────────────────────────────┘
```

---

## Where is Your Data Stored?

**YES - ALL persistent data is stored in Supabase PostgreSQL database.**

Here's exactly what lives in Supabase:

### 📊 Database Tables

| Table | What It Stores | Example Data |
|-------|---------------|--------------|
| `profiles` | User accounts, roles, company info | Your email, name, is_admin status |
| `projects` | Client projects and metadata | "SitecoreAI Platform Launch" |
| `research_data` | Surveys, questions, responses | All 5 surveys you want to import |
| `strategy_data` | Positioning briefs, imperatives | Strategic messaging frameworks |
| `message_frameworks` | Message architectures | Audience-specific messaging |
| `generated_copy` | AI-generated content | Headlines, CTAs, email copy |

### What's NOT in Supabase?

- **Demo mode data** - Lives in browser memory (`src/lib/demo-data.ts`)
- **Temporary UI state** - React component state
- **Images/assets** - Currently using external URLs
- **API keys** - Stored in `.env.local` file

---

## How Does Supabase "Automate" Things?

### 1. **Authentication (Automatic)**

When you login:

```typescript
// You write this simple code:
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'you@example.com',
  password: 'your-password'
});

// Supabase automatically:
✅ Hashes and verifies password
✅ Creates encrypted session token (JWT)
✅ Stores session in browser localStorage
✅ Returns user object
✅ Manages session expiration
```

### 2. **Row-Level Security (Automatic)**

When you query projects:

```typescript
// You write this:
const { data } = await supabase
  .from('projects')
  .select('*');

// Supabase automatically:
✅ Checks current user's session
✅ Applies RLS policies
✅ Only returns projects you have access to
✅ Prevents unauthorized access
✅ No need to write WHERE user_id = X
```

**RLS Policies in Action:**

```sql
-- Policy defined once in database
CREATE POLICY "Users can view their own projects"
ON projects FOR SELECT
USING (auth.uid() = user_id);

-- Now ALL queries are automatically filtered
-- You can't accidentally see other users' data
```

### 3. **Real-time Data Sync (Not Currently Used)**

Supabase CAN automatically push updates to your browser:

```typescript
// Example (not in your app yet):
supabase
  .channel('projects')
  .on('postgres_changes',
    { event: 'INSERT', schema: 'public', table: 'projects' },
    (payload) => {
      console.log('New project created!', payload.new)
    }
  )
  .subscribe();

// Supabase automatically:
✅ Detects database changes
✅ Pushes updates to browser via WebSocket
✅ No polling needed
```

### 4. **REST API Generation (Automatic)**

Supabase reads your database schema and generates:
- REST endpoints for every table
- JSON responses
- Filter, sort, pagination
- Relationship joins

You never write API routes manually!

---

## How Your App Interacts with Supabase

### Connection Setup

**File:** `src/lib/supabase.ts`

```typescript
import { createClient } from '@supabase/supabase-js';

// Read credentials from environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Create the client
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

**Configuration:** `.env.local`

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...your-key
```

### Common Operations

#### **1. Fetch Data**

**File:** `src/lib/projects.ts`

```typescript
export async function getUserProjects(userId: string) {
  const { data, error } = await supabase
    .from('projects')           // Table name
    .select('*')                // Columns to fetch
    .eq('user_id', userId)      // Filter condition
    .order('updated_at', { ascending: false }); // Sort

  if (error) throw error;
  return data;
}
```

**What happens:**
1. Supabase client sends HTTPS request
2. Supabase checks session token
3. Applies RLS policies
4. Runs SQL query
5. Returns JSON response

#### **2. Insert Data**

```typescript
export async function createProject(userId: string, projectData: CreateProjectData) {
  const { data, error } = await supabase
    .from('projects')
    .insert({
      user_id: userId,
      name: projectData.name,
      description: projectData.description,
      status: 'draft',
      progress: 0,
      current_stage: 'research',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}
```

#### **3. Update Data**

```typescript
export async function updateProject(projectId: string, updates: Partial<Project>) {
  const { data, error } = await supabase
    .from('projects')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', projectId)
    .select()
    .single();

  if (error) throw error;
  return data;
}
```

#### **4. Delete Data**

```typescript
export async function deleteProject(projectId: string) {
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId);

  if (error) throw error;
}
```

---

## Security: How Supabase Protects Your Data

### 1. **Environment Variables**

Sensitive credentials NEVER go in code:

```typescript
// ✅ GOOD - Read from environment
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

// ❌ BAD - Hardcoded credentials
const supabaseUrl = 'https://my-project.supabase.co';
```

### 2. **Row-Level Security Policies**

Every table has policies that control access:

```sql
-- Users can only see their own projects
CREATE POLICY "Users view own projects"
ON projects FOR SELECT
USING (auth.uid() = user_id);

-- Users can only update their own projects
CREATE POLICY "Users update own projects"
ON projects FOR UPDATE
USING (auth.uid() = user_id);

-- Only admins can create users
CREATE POLICY "Admin creates users"
ON profiles FOR INSERT
WITH CHECK (
  auth.uid() IN (
    SELECT id FROM profiles WHERE is_admin = true
  )
);
```

### 3. **Session Management**

Supabase handles:
- Secure session tokens (JWT)
- Automatic token refresh
- Session expiration
- Logout cleanup

### 4. **Password Security**

Supabase automatically:
- Hashes passwords with bcrypt
- Never stores plain text passwords
- Validates password strength
- Prevents brute force attacks

---

## When/How Does Data Update?

### **Immediate Updates**

When you call a Supabase function, data is:
1. **Sent immediately** via HTTPS request
2. **Processed immediately** by PostgreSQL
3. **Returned immediately** as JSON

**Example Timeline:**

```
0ms   → User clicks "Create Project" button
10ms  → React calls createProject()
15ms  → Supabase client sends HTTPS request
150ms → Supabase processes request
155ms → Database INSERT completes
160ms → Response returns to browser
165ms → UI updates with new project
```

### **Manual Refreshes**

Your app currently refreshes data:
- On page load
- After create/update/delete operations
- When user navigates

**Example:**

```typescript
// Dashboard page loads
useEffect(() => {
  loadProjects(); // Fetches fresh data from Supabase
}, []);

// After creating project
const handleCreate = async () => {
  await createProject(userId, newProjectData);
  await loadProjects(); // Refresh list
};
```

### **Real-time Updates (Not Enabled)**

You COULD enable live updates:

```typescript
// Subscribe to project changes
supabase
  .channel('projects')
  .on('postgres_changes',
    { event: '*', schema: 'public', table: 'projects' },
    () => loadProjects() // Auto-refresh when data changes
  )
  .subscribe();
```

---

## Supabase Dashboard: Your Control Panel

**URL:** https://app.supabase.com

### What You Can Do:

1. **Table Editor**
   - View all data in spreadsheet format
   - Manually add/edit/delete records
   - Export to CSV

2. **SQL Editor**
   - Run SQL queries
   - Import SQL scripts (like `create-sitecore-project.sql`)
   - Create tables, policies, functions

3. **Authentication**
   - View all users
   - Reset passwords
   - Manually create users
   - Configure auth settings

4. **Database**
   - View schema
   - Create tables
   - Add indexes
   - Set up relationships

5. **Logs**
   - API request logs
   - Error logs
   - Query performance

---

## How to Import the Surveys

The 5 SitecoreAI surveys are currently just a **SQL script**. They don't exist in your database yet!

### **Quick Steps:**

1. **Open Supabase Dashboard**
   → https://app.supabase.com
   → Select your MessageStack project

2. **Go to SQL Editor**
   → Click "SQL Editor" in left sidebar
   → Click "+ New Query"

3. **Copy the SQL Script**
   → Open: `messagestack-ai/scripts/create-sitecore-project.sql`
   → Copy entire contents

4. **Paste and Run**
   → Paste into SQL Editor
   → Click "Run" button (or Cmd+Enter)

5. **Verify Success**
   → Should see: "Successfully created SitecoreAI project"
   → Go to Table Editor → `projects` → See new project
   → Go to Table Editor → `research_data` → See survey data

6. **View in App**
   → Refresh dashboard
   → Open "SitecoreAI Platform Launch" project
   → Navigate to Research & Insights
   → See all 5 surveys!

---

## Common Questions

### **Q: Is Supabase always running?**
**A:** Yes! It's a cloud service that runs 24/7. Your data persists even when your dev server is off.

### **Q: Do I need to start Supabase manually?**
**A:** No! It's hosted. You just connect to it via the Supabase client.

### **Q: What happens if I lose my .env.local file?**
**A:** Get new credentials from Supabase Dashboard → Settings → API. Your data is safe!

### **Q: Can I use a different database?**
**A:** Technically yes, but you'd need to rewrite all data layer code. Supabase provides a great integrated solution.

### **Q: Does Supabase cost money?**
**A:** Free tier includes 500MB database, 50k auth users. Paid plans for production scale.

### **Q: How do I backup my data?**
**A:** Supabase Dashboard → Database → Backups. Or export SQL from Table Editor.

---

## Next Steps

1. **Import the Surveys** (see steps above)
2. **Explore Supabase Dashboard** to see your data
3. **Test Creating/Editing Projects** to see data flow
4. **Review RLS Policies** in Database → Policies

---

**Documentation Files:**
- Full setup: `SUPABASE_SETUP.md`
- Admin setup: `ADMIN_SETUP.md`
- Survey details: `.same/sitecore-surveys-readme.md`
- Quick import: `SITECORE-SETUP.md`
