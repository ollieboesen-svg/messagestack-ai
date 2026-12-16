# Project Edit and Archive Features

## Overview

Added comprehensive project management features to the MessageStack dashboard:
- ✅ Edit project title and description
- ✅ Archive/unarchive projects
- ✅ Delete projects permanently
- ✅ Dropdown menu for project actions
- ✅ Click-outside to close menus

## Features

### 1. Edit Project Details

Users can now edit their project name and description at any time:

**How it works:**
1. Click the three-dot menu (⋮) on any project card
2. Select "Edit Details"
3. Modal opens with pre-filled name and description
4. Make changes and click "Save Changes"
5. Project updates immediately in the database and UI

**Implementation:**
- `handleEditProject()` - Updates project via `updateProject()` function
- Real-time local state update for instant UI feedback
- Form validation (name required)
- Loading state while saving

### 2. Archive Projects

Projects can be archived to hide them from the main view without deleting them:

**How it works:**
1. Click three-dot menu on project card
2. Select "Archive Project"
3. Confirmation dialog appears
4. Project status changes to 'archived'
5. Project disappears from main view (unless "Show Archived" is toggled)

**Archived projects:**
- Have gray/muted styling
- Don't show progress bar or quick links
- Show "Restore Project" option instead of "Archive"
- Can be permanently deleted if needed

**Implementation:**
- `archiveProject()` - Sets status to 'archived'
- `unarchiveProject()` - Sets status back to 'active'
- Database constraint updated to include 'archived' status
- Filter logic: `projects.filter(p => p.status !== 'archived')`

### 3. Show/Hide Archived

Toggle button appears when user has archived projects:

**How it works:**
1. Button shows count: "Show Archived (3)"
2. Click to toggle between showing/hiding archived
3. Button highlights when archived projects are visible
4. Empty state if viewing archived with none

**Implementation:**
- `showArchived` state controls filter
- Badge with Archive icon and count
- Conditional rendering based on archived project count

### 4. Delete Project

Permanently delete projects (cannot be undone):

**How it works:**
1. Click three-dot menu
2. Select "Delete Forever"
3. Confirmation dialog with warning
4. Project and all related data deleted from database
5. Removed from UI immediately

**Implementation:**
- `deleteProject()` - Deletes from database
- Cascade delete removes all research, strategy, frameworks, copy
- Local state update removes from projects array

### 5. Dropdown Menu

Three-dot menu (⋮) on each project card:

**Options:**
- **Edit Details** - Opens edit modal
- **Archive Project** - Archives (or "Restore Project" if archived)
- **Delete Forever** - Permanently deletes with confirmation

**UX Features:**
- Click outside to close menu
- Click menu button again to close
- Menu closes after action selected
- Proper z-index layering
- Hover states for each option
- Color-coded actions (red for delete, amber for archive)

### 6. Status Badges

Projects now show status badges:

**Status types:**
- **draft** - Gray badge
- **active** - Green badge
- **completed** - Blue badge
- **archived** - Amber badge

## Database Changes

### Schema Update Required

Run this in Supabase SQL Editor:

```sql
-- Drop old constraint
ALTER TABLE projects DROP CONSTRAINT IF EXISTS projects_status_check;

-- Add new constraint with 'archived' status
ALTER TABLE projects ADD CONSTRAINT projects_status_check
  CHECK (status IN ('draft', 'active', 'completed', 'archived'));
```

### New Functions

**In `src/lib/projects.ts`:**

```typescript
// Archive project
export async function archiveProject(projectId: string): Promise<Project>

// Unarchive project
export async function unarchiveProject(projectId: string): Promise<Project>

// Update project (already existed, now used by archive functions)
export async function updateProject(projectId: string, updates: Partial<Project>): Promise<Project>

// Delete project (already existed)
export async function deleteProject(projectId: string): Promise<void>
```

## UI Components

### Edit Project Modal

**Location:** Dashboard → Three-dot menu → Edit Details

**Fields:**
- Project Name (required)
- Description (optional)

**Actions:**
- Save Changes (with loading state)
- Cancel

**Validation:**
- Name cannot be empty
- Save button disabled while saving or if name empty

### Dropdown Menu

**Location:** Dashboard → Three-dot menu button on project card

**Positioning:**
- Absolute positioned
- Right-aligned to button
- Proper z-index (z-10)
- Shadow and border for depth

**Click Handling:**
- Click button to toggle
- Click outside to close
- Click option to execute and close
- stopPropagation on button to prevent outside click

## User Experience

### Visual Feedback

1. **Archived projects:**
   - Muted gray background (`bg-slate-50`)
   - Gray border (`border-slate-300`)
   - No progress bar shown
   - No quick action buttons (Research, Strategy, etc.)

2. **Hover states:**
   - Menu items highlight on hover
   - Proper cursor pointers
   - Color-coded hover backgrounds

3. **Loading states:**
   - Spinner while saving edits
   - Disabled buttons during operations
   - "Saving..." text feedback

4. **Confirmations:**
   - Archive: "Archive [name]? You can restore it later..."
   - Delete: "Permanently delete [name]? This cannot be undone!"

### Empty States

1. **No projects:**
   - Icon + message
   - "Create Your First Project" button

2. **No archived projects:**
   - When viewing archived with none
   - Archive icon + "No archived projects"
   - "Projects you archive will appear here"

## Testing Checklist

- [ ] Create a project
- [ ] Edit project name
- [ ] Edit project description
- [ ] Archive project
- [ ] Verify project disappears from main view
- [ ] Click "Show Archived" button
- [ ] Verify archived project appears with muted styling
- [ ] Restore archived project
- [ ] Verify project returns to active view
- [ ] Archive multiple projects
- [ ] Verify count in "Show Archived" button
- [ ] Delete project
- [ ] Verify permanent deletion
- [ ] Test click outside to close menu
- [ ] Test menu on multiple projects
- [ ] Verify only one menu open at a time

## Known Limitations

1. **No bulk actions yet:**
   - Can't archive/delete multiple projects at once
   - Future enhancement

2. **No undo for delete:**
   - Delete is permanent
   - Consider adding soft delete in future

3. **No project sorting/filtering:**
   - Projects shown in reverse chronological order
   - Future: add sort by name, status, progress

4. **No project search:**
   - Future enhancement for users with many projects

## Next Steps

1. Add project sorting options
2. Add bulk select/actions
3. Add project search
4. Add project templates
5. Add project duplication
6. Add project export
7. Add project sharing
