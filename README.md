# Trampoline Training Tracker

A full-stack web app to track trampoline training. Coaches set daily training plans, athletes record their turns, and both can review progress over time.

A coach might assign three compulsory routines. An athlete who completes three in five attempts meets the target with **60% consistency**. Recording both numbers lets the coach see how reliably the athlete performs the routine over time.

Automates checks for planned routines against canadian competition rules, and allows coaches to quickly export plans into PDFs.

## Architecture

The project runs as one **Next.js App Router** application. React and Tailwind CSS handle the interface, TypeScript and Zod define request contracts. Supabase provides authentication and PostgreSQL storage.

Server Components call services directly for the initial render. Interactive forms use same-origin HTTP requests. This keeps database access on the server and avoids fetching the app's own API during page rendering.

### Follow a training plan submission

1. The [daily plan form](src/frontend/forms/DailyPlanForm.tsx) queues draft edits and waits for pending saves before submitting.
2. The [training API client](src/frontend/api/training.ts) sends the athlete’s entries to the [controller](src/backend/controllers/training.ts). The [schema](src/backend/validators/training.ts) rejects unexpected fields such as a client-supplied difficulty.
3. The [service](src/backend/services/training.ts) verifies group membership, checks that selected turns are still visible and loads current targets and routine difficulty.
4. The [domain rules](src/domain/training/training.ts) validate counts and bounce times and distribute completed turns across routines.
5. The [repository](src/backend/repositories/training.ts) writes progress, optionally records bounce data and clears the draft.

## HTTP API

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/coach/session` | Sign in with the club coach password |
| POST | `/api/coaches/:coachId/athletes` | Add an athlete and starter plan |
| PUT, DELETE | `/api/athletes/:athleteId` | Edit or remove an athlete |
| GET, PUT | `/api/athletes/:athleteId/plan` | Read a plan for copying or save changes |
| GET, PUT | `/api/athletes/:athleteId/routines` | Read routines for copying or save trampoline, synchro and DMT routines |
| PUT | `/api/coaches/:coachId/conditioning` | Save weekly conditioning |
| PUT | `/api/coaches/:coachId/daily-drills` | Save weekly drills |
| PATCH, POST | `/api/coaches/:coachId/athletes/:athleteId/training` | Save a draft edit or submit training |
