# UXDO architecture proposal (draft for approval)

Based on the UXDO build brief and the HW Agent Portal 3.0 solution inventory (42 entries, 12 sections).

## 1. App shape
Single-page React + TypeScript app (Vite). Screens:
- **Dashboard**: day-by-day to-dos at top (Today default, day navigation, Overdue section), then recently worked items and Quick Capture.
- **Product → Feature**: feature list with search/status filters; feature page with solutions grouped by section, expandable rows, linked tasks, links.
- **Solution**: title + quick note first; structured fields revealed progressively; autosave.
- **Search** (global), **Import**, **Export**, **Settings**.

Routing: hash routing (`/#/...`) so GitHub Pages never 404s on refresh.

## 2. Firestore structure
Everything lives under a workspace so multiple designers can be added later.

```
users/{uid}                          profile, defaultWorkspaceId
workspaces/{wid}                     name, ownerId, memberIds[], createdAt
  products/{id}                      name, description, ownerId, createdAt, updatedAt
  features/{id}                      productId, name, status, summary, priority?, section order, links
  solutions/{id}                     featureId, productId, section, title, problem, requirements,
                                     solution, rationale, edgeCases, status, effort?, impact?,
                                     tags[], provenance, lastVerified?, createdAt, updatedAt
    revisions/{id}                   snapshot of changed fields, at, by
  tasks/{id}                         title, date (YYYY-MM-DD), done, priority?,
                                     productId?, featureId?, solutionId?
  notes/{id}                         sourceText, context, decisionStatus, featureId?, solutionId?, sourceRef
  references/{id}                    type (figma|ado|prototype|document|other), label, url, linkedType, linkedId
  imports/{id}                       filename, kind, status, createdAt (for duplicate detection)
```

Why flat collections with IDs: a task is one record shown on the dashboard and inside its solution (same record, so completion and rescheduling stay in sync). Search and "recently updated" are simple queries.

Solution status values keep the brief's distinctions: `requirement`, `proposed`, `confirmed`, `shipped`, `pending`, `needs-review`. Provenance values: `chatgpt`, `claude`, `figma-verified`, `user-confirmed`.

**Sharing design (revised):** each feature has `visibility: "private" | "public"` (default `private`). Solutions inherit their feature's visibility (stored on the solution too, so rules and queries stay simple). Tasks, notes, imports and the dashboard are always owner-only. Anyone can browse public features and solutions read-only; only the signed-in owner can edit. This replaces the snapshot-copy idea.

## 3. Security rules (outline)
- Default deny.
- `workspaces/{wid}/**`: read/write only if `request.auth.uid` is the workspace owner (later: in `memberIds`).
- Exception: `features` and `solutions` are readable by anyone when `visibility == 'public'`. Writes stay owner-only. `products`, `tasks`, `notes`, `references`, `imports` are never public (a feature stores a copy of its product name so public pages can show it).
- Validate on write: required fields, string length caps, allowed enum values, `ownerId == auth.uid`.
- Tests with the Firebase emulator: signed-out visitors can read public items but not private ones or tasks, and cannot write; another signed-in user cannot write; switching an item back to private hides it.

## 4. Authentication
Firebase Auth with **Google sign-in** (simplest; no passwords to manage), email/password as optional second method. First sign-in creates the user doc and a private workspace. Corporate SSO is not assumed. The Firebase web config values are not secrets; they are supplied via GitHub Actions variables, not hard-coded. No service account keys anywhere.

## 5. Deployment
- GitHub Actions on push to `main`: install, test, build, publish to GitHub Pages.
- Vite `base` set to `/uxdo/`.
- Firebase project: add the `<user>.github.io` domain to Auth authorized domains.
- Note: GitHub Pages from a **private** repo needs a paid GitHub plan. Pages sites are public even if the code is private; the data is still protected by sign-in and rules.

## 6. Home Warranty seed data
Seed JSON is built from the PDF inventory plus prior Claude work, then imported through the app's JSON import. Because it contains employer-specific details (including a support phone number and internal process names), it is **kept out of the repo** (gitignored folder) unless approved. The app template stays generic.

## 7. Conflicts and gaps found in the briefs
1. **Hosting:** the brief names GitHub Pages in the request but allows Firebase Hosting in the PDF. Proposal: GitHub Pages as requested.
2. **Public site vs. employer content:** a public Pages site and (possibly) public repo mean no seed data in the repo.
3. **Prior Claude work is not accessible to me.** I can't see earlier Claude conversations. Only the PDF inventory and files in your folders are available. I need the earlier material pasted or placed in a folder (see questions).
4. **Inventory is ChatGPT-derived and unverified:** statuses like "Designed" are not confirmed shipped; known open items (Canceled vs Inactive label, order step numbering, passkey pending, add-on limits, invoice availability, registration eligibility) go in as `needs-review`.
5. **Playbook checklist:** the playbook URL must be verified before its steps are used. Deferred to Phase C.
6. **.xls import** is deferred; only .xlsx and .docx are planned, tested before claimed.
7. **Rich text** adds complexity; proposal: Markdown-style text with a simple editor in MVP.

## 8. Decisions (updated)
Approved by the owner:
1. **Sign-in:** Google sign-in, owner only for now; more designers can be added later.
2. **Visitors:** anyone can browse features and solutions you mark Public, read-only. The dashboard and to-dos are only visible to you after sign-in.
3. **Sharing:** per-feature Public/Private switch (default Private); solutions inherit it. Flagged risk: public data is readable by anyone, so only mark a feature Public after checking it contains nothing employer-confidential.
4. **Seed data:** kept out of the repo (gitignored `seed-private/`).
5. **Repo:** public. Never commit employer-confidential content.
6. **Hosting:** GitHub Pages.
7. **Phase A:** approved to start once Node.js is installed.

8. **Demo mode:** a "Try the demo" button signs visitors in anonymously (Firebase Anonymous Auth). Each gets a private sandbox workspace, isolated from the owner and from other testers. Demo accounts cannot make anything public (enforced in the rules). No shared password exists.

9. **Notes follow their solution's visibility** (public only when the feature is public). They carry a `visibility` field, kept in sync when a feature is made public/private or a solution is moved.
10. **Attachments** (images, PDF, Word) are stored free inside Firestore, under their note: `workspaces/{owner}/notes/{note}/files/{file}`, as data URLs. Images are shrunk in the browser (max 1600px, under 700 KB) and keep a small thumbnail on the note; PDF/Word files must be under 700 KB (a Firestore document holds about 1 MB). Larger files use the note's link field. Files follow their note's visibility via the rules; demo accounts cannot store files. No Firebase Storage, SharePoint or billing needed. If limits become a problem, the attachment layer (`lib/files.ts`) is the only place to swap for Storage or SharePoint (Microsoft Graph).
11. **Archive instead of delete.** Features and solutions are archived first (hidden, forced private, restorable). Permanent delete exists only on the Archive page and removes solutions, notes, files; to-dos are kept and unlinked.

Still needed from the owner:
- Node.js installed on this Mac.
- Earlier Claude Home Warranty material (paste or folder) for the Phase B seed merge.
