# UXDO — project rules for Claude

## Who you're working with
The owner is a UX designer, not necessarily a developer. Explain in plain language,
avoid jargon (or define it in a few words), and say what you did and what they should
see in the browser. Ask before big decisions; propose a default and a reason.

## What UXDO is
A personal UX workflow app: daily to-dos + a record of UX solutions and their rationale.
Principle: **capture once, reuse everywhere.** Fast entry beats complete forms.
Source of truth for requirements: `docs/ARCHITECTURE.md` (and the original brief PDFs).
This is a separate project from the HW Agent Portal prototype. Don't reuse its rules.

## Stack
React + TypeScript + Vite · Firebase Auth + Firestore · GitHub Pages · GitHub Actions.

## Hard rules
- Firestore is the database. Never use localStorage as the primary store (UI prefs only).
- Private by default. Access is enforced in Firestore Security Rules, not just the UI.
- Never commit secrets, service account keys, or `.env` files. (Firebase web config is
  not secret but still comes from env/CI variables.)
- Never commit employer-confidential content (e.g. real Home Warranty seed data) to the
  repo without the owner's explicit OK. Keep seed data in a gitignored folder.
- Never invent research results, metrics, effort, or impact. Mark unknowns as unknown.
- Merging imported/prior content: don't overwrite existing entries; flag conflicts as
  "Needs review"; keep provenance (ChatGPT-derived, Claude-derived, Figma-verified,
  user-confirmed).
- Don't overwrite existing docs without review.
- Out of scope for MVP: Gantt/timelines, ADO sync, OpenAI API, team collaboration,
  automated case studies.

## Workflow
- Work on a branch, never directly on `main`. Open a PR; don't merge unless asked.
- Small vertical slices that work end to end. Don't claim something works untested
  (e.g. .xls import).
- Before finishing: build passes, and say which workflows were actually tested.
- Design: clean, modern, minimal nested cards, expandable sections, strong search,
  desktop and mobile, designed empty/loading/error states.
