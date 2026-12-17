# MessageStack AI - Todo List

## Git
- NOTE: workspace restore wiped .git once; rebuilt via init + fetch + update-ref (no data lost)
- Repo: github.com/ollieboesen-svg/messagestack-ai (public)
- Tag `v1.0-research-platform` on `main` = full survey-led version (restore point)
- Working branch: `simplified-flow`

## In progress
### Task 7: AI drafting, positioning prefill, honest landing, preview deploy, PR
- [x] insights-engine: derivePositioning() (cue families + labelled brief lines) with citations
- [x] src/lib/ai/drafting.ts — prompts + validation (citations resolved from our passages only)
- [x] src/lib/ai/server.ts — Azure OpenAI primary, OpenAI fallback, JSON mode, retry, timeout
- [x] /api/ai/status + /api/ai/draft (Supabase-authenticated)
- [x] src/lib/ai/client.ts — status + draft with session token
- [x] Analytics logic: aiStatus (+ref), draftStrategy() rules-first then AI per part, positioning pre-filled
- [x] Analytics UI: render imp.citations (quote + source chip) instead of rationale split;
      "AI draft"/"From your material" badges; positioning citations + hint placeholder + whitespace-pre-line;
      drafting-mode StatLine in Build Strategy card; draftNotice (amber); firstDraft.ai wording in banner
- [x] Temp bun tests: drafting validation, positioning prefill, provider retry (all pass, removed)
- [x] Landing hero + AI claims accurate; layout metadata
- [x] .env.local.example documents AI vars (un-ignored; placeholders only)
- [x] lint + build clean
- [ ] version, commit, push
- [ ] Preview deploy from separate worktree (must NOT overwrite live z68j0904mok)
- [ ] gh: default branch -> main; PR simplified-flow -> main

### Task 6: Upload-first entry flow (branch simplified-flow) — DONE
- [x] Snapshot + tag + push main, create simplified-flow branch
- [x] research.ts getCompleteness -> core (docs) / recommended (brief) / optional (surveys) + signal strength
- [x] readiness-panel.tsx replaces research-checklist.tsx (sticky, single primary CTA, flushes brief before nav)
- [x] Research page -> "Your material": dropzone first, brief inline w/ prompt chips, surveys collapsed as optional
- [x] Research page persist() reads latest state via ref (fixes stale autosave overwriting new uploads)
- [x] Workspace nav -> numbered steps (Material, Strategy, Framework, Copy)
- [x] Overview -> upload-first hero + smart "next step" CTA
- [x] Dashboard -> new project goes straight to upload; Open -> overview
- [x] Analytics -> ?run=1 auto-runs analysis + strategy once (single save), first-draft banner
- [x] Landing copy: step strip + process copy reflect upload-first
- [x] lint script fixed for Next 16 (eslint src); tsc + eslint + production build clean
- [x] Version 288, commit 4cb50c6 pushed to simplified-flow

## Completed (current session)
### Task 5: Documents feed Analytics + auto-imperatives + checklist
- [x] pdfjs-dist + jszip installed; pdf worker self-hosted at /pdf.worker.min.mjs (pre/dev/build copy script)
- [x] src/lib/document-text.ts — PDF, DOCX, PPTX, XLSX, TXT/MD/CSV/RTF/JSON/HTML extraction, all in-browser
- [x] src/lib/insights-engine.ts — themes (uni+bigram, source-spread weighted), extractive evidence sentences, 5 cue families -> imperatives
- [x] Cue specificity ranking so number/proof signals aren't swallowed by broader families
- [x] Adaptive theme thresholds so short briefs still produce themes
- [x] src/components/research-checklist.tsx — progress ring, 3 steps, contextual nudge, analyse CTA
- [x] research.ts — ProjectDocument carries text/status/word_count/pages/themes; getCompleteness(); downloadProjectDocument()
- [x] Research page — extract on upload, per-file status badge + theme chips, re-extract button, checklist
- [x] Analytics page — Source material panel, Recurring Themes, Key Passages, imperatives with quoted evidence + origin
- [x] netlify.toml header so the .mjs worker is served as a JS module
- [x] Brief autosave debounce 1000ms -> 1800ms (documents now share the row)
- [x] tsc clean, production build passes, routes 200

### Deployment — v286
- [x] tsc clean + production build passes (21 routes)
- [x] Deployed dynamic site to https://z68j0904mok.netlify.app
- [x] Verified routes 200: /, /login, /get-started, /forgot-password, /reset-password, /dashboard/client, /dashboard/consultant, /project/demo/research
- [x] Verified Supabase URL + publishable key embedded in deployed client chunk

### Task 4: Research section — three clear options
- [x] Rebuilt /project/[id]/research with 3 option cards: Upload documents / Create surveys / Brief & context
- [x] Document upload -> Supabase Storage (project-documents bucket) + metadata in research_data
- [x] Brief & context -> auto-saving textarea stored in research_data.survey_data.brief
- [x] Surveys builder preserved (create, questions, share, preview, responses)
- [x] Added ProjectWorkspaceNav to research page for consistency
- [x] supabase-storage-setup.sql (private bucket + per-project RLS)
- [x] src/lib/research.ts (bundle load/save + storage helpers)
- [x] Project overview "Research" stage now counts docs & brief, not just surveys
- [x] tsc clean, research route compiles 200

## Action required by user (for document uploads)
- [ ] Run supabase-storage-setup.sql in Supabase SQL Editor to enable file uploads

### Task 1: Test the full flow
- [x] Verified Supabase backend live (all 6 tables HTTP 200)
- [x] Verified signup creates a real auth user
- [x] Found + handled email-confirmation requirement (blocks instant login)
- [x] Login now detects unconfirmed emails + offers resend
- [x] get-started trial screen sets confirm-email expectations

### Task 2: Update Netlify env vars + redeploy
- [x] Added new publishable key to netlify.toml [build.environment]
- [x] Redeployed dynamic site: https://z68j0904mok.netlify.app
- [x] Verified key embedded in deployed client chunk (backend live)

### Task 3: Real per-client workspace (save to DB)
- [x] /project/[id]/analytics -> saves to strategy_data (real insights from responses)
- [x] /project/[id]/message-grid -> saves to message_frameworks
- [x] /project/[id]/copy-engine -> saves to generated_copy (DB-backed library)
- [x] Shared src/lib/copy-generator.ts extracted
- [x] ProjectWorkspaceNav component + real overview hub
- [x] Client dashboard Strategy/Frameworks/Content buttons enabled
- [x] tsc clean, production build passes, all routes 200

### Improvement A: Set-your-own-password signup
- [x] get-started trial now has a "Create your password" step (no more temp password)
- [x] Success screen references the chosen password

### Improvement B: Real consultant view
- [x] supabase-consultant-view.sql (admin read policies + admin_list_clients RPC)
- [x] src/lib/admin.ts (getAllClients via RPC, getAllProjects)
- [x] Rebuilt /dashboard/consultant with real clients + projects (+ access/setup states)
- [x] "Consultant View" link for admins on client dashboard

## Action required by user (for consultant view only)
- [ ] Run supabase-consultant-view.sql in Supabase SQL Editor
- [ ] Run: SELECT make_user_admin('your@email.com');

### Improvement C: Password reset flow
- [x] /forgot-password page (sends reset email)
- [x] /reset-password page (detects recovery session, set new password)
- [x] auth.ts: sendPasswordReset -> /reset-password, added updatePassword()

## Follow-ups / optional
- [ ] To enable instant trials (no email step): Supabase -> Auth -> Providers -> Email -> turn OFF "Confirm email"
- [ ] Run supabase-consultant-view.sql + make_user_admin() to switch on Consultant View
- [ ] Optionally refactor demo copy-engine to import shared copy-generator lib

## Notes
- Backend: https://doyfcaxnzyfuuleuwbyc.supabase.co (LIVE)
- Live site: https://z68j0904mok.netlify.app
- Survey URL format: /survey/{projectId}_{surveyId}
