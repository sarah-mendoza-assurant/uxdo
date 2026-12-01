# UXDO

A personal UX workspace: daily to-dos, plus a searchable record of every UX solution
you've designed and *why*. Capture once, find it weeks later.

**Status:** Phase A built (dashboard to-dos, products, features, solutions, Google sign-in, public/private features). Needs a Firebase project to run. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
for the proposed design and the decisions waiting on approval.

## Planned stack
React + TypeScript + Vite, Firebase Authentication + Cloud Firestore for data,
GitHub Pages for hosting, GitHub Actions for deployment.

## Structure
Workspace → Product → Feature → UX Solutions, with to-dos linkable to any level.
First example: Home Warranty → Agent Portal 3.0.

## Build order
- **Phase A:** app skeleton, sign-in, Firestore saving, dashboard with daily to-dos, product/feature/solution records
- **Phase B:** Quick Capture, search, links, Home Warranty seed data
- **Phase C:** import preview (Excel/Word/JSON), export, read-only sharing, optional playbook checklist

## Not in the first version
Timelines/Gantt, live ADO sync, OpenAI/AI API, team collaboration, automatic case studies.

## Setup
1. Install Node.js (nodejs.org, LTS), then run `npm install` in this folder.
2. Create a Firebase project (console.firebase.google.com):
   - Build > Authentication > Get started > turn on **Google**.
   - Same screen: also enable **Anonymous** (powers the "Try the demo" button).
   - Build > Storage > Get started (for note attachments). **Firebase may ask you to upgrade to the pay-as-you-go (Blaze) plan to use Storage.** Small personal use stays within the free allowance, but a card is required. Then paste `storage.rules` into Storage > Rules and Publish. Without this, notes work but file uploads are off.
   - Build > Firestore Database > Create database (production mode).
   - Project settings > Your apps > add a **Web app**; copy the four config values.
   - Firestore > Rules: paste the contents of `firestore.rules` and Publish.
   - Authentication > Settings > Authorized domains: add `sarah-mendoza-assurant.github.io`.
3. Copy `.env.example` to `.env.local` and paste in the values (the Storage bucket is `<project-id>.firebasestorage.app`).
4. `npm run dev` and open the address it prints (add `/uxdo/` to the end).

## Commands
`npm run dev` (run locally) · `npm test` · `npm run build`

## Deploy (GitHub Pages)
In the GitHub repo: Settings > Pages > Source: **GitHub Actions**. Settings > Secrets and variables > Actions > **Variables**: add the four `VITE_FIREBASE_*` values. Merging to `main` then deploys automatically.

## Not yet tested
Firestore access rules have not been tested against the Firebase emulator, and nothing has been run against a real Firebase project yet.
