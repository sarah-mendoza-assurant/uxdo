# UXDO

A personal UX workspace: daily to-dos, plus a searchable record of every UX solution
you've designed and *why*. Capture once, find it weeks later.

**Status:** planning. No app code yet. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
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
Setup and deployment steps will be added once the app is scaffolded.
Requires Node.js (not currently installed on this machine).
