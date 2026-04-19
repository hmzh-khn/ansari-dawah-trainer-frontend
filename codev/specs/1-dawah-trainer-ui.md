# Specification: Dawah Trainer — Frontend Training UI

## Metadata
- **ID**: spec-2026-04-18-dawah-trainer-ui
- **Status**: integrated
- **Created**: 2026-04-18
- **Sister Spec**: `ansari-backend/codev/specs/0001-dawah-trainer.md` (Phases 1-3 complete)

## Problem Statement

The Dawah Trainer backend (Phases 1-3) is complete: personas, questions, evaluation pipeline, API endpoints, and XP accumulation all work. There is no UI for trainees to use the system. Without a frontend, the training tool is inaccessible to its target users.

## Current State

The backend exposes 5 endpoints at `/api/v2/training/`:
- `GET /personas` — public, returns persona cards (name, background, difficulty, behavior)
- `GET /personas/{id}/questions` — public, returns questions for a persona (no model_points)
- `POST /evaluate` — optional auth, accepts `{question_id, persona_id, trainee_answer}`, returns structured evaluation with XP (XP only tracked for authenticated users)
- `GET /progress` — auth required, returns `{xp, evaluations_count}`
- `GET /health` — public, returns `{status: "ok"}`

The existing Ansari frontend is a React Native + Expo app with:
- Expo Router v6 (file-based routing)
- Redux Toolkit for state management
- NativeWind/Tailwind for styling
- ApiService with auth token refresh
- Side menu navigation

## Desired State

A practice flow integrated into the existing app:
1. "Practice" item in the side menu navigates to the training section
2. Persona selector screen shows 2-4 persona cards with XP progress bar
3. Tapping a persona shows its question list
4. Tapping a question opens the practice screen with a text input
5. Submitting an answer shows a loading state (5-10s), then navigates to results
6. Results screen shows scores, strengths, improvements, model points missed, sources, and XP earned
7. Navigation to retry the question or pick another

## Success Criteria
- [x] User can navigate to Practice from side menu (all users, including unauthenticated)
- [x] Persona selector displays all personas with name, background, difficulty
- [x] Advanced personas with no questions show "Coming Soon" badge
- [x] Question browser shows questions for the selected persona
- [x] Practice screen accepts free-text answer and submits to backend
- [x] Loading state during evaluation (spinner + "Evaluating your answer..." text)
- [x] Results screen shows all evaluation fields + XP earned
- [x] XP progress bar updates after evaluation (authenticated users only)
- [x] "Try Again" and "Next Question" navigation works
- [x] Works on web (primary demo platform)
- [ ] **Conversation Mode (TICK-001)**: trainee engages in multi-turn streaming dialogue with persona via 2 endpoints (`/conversation/start`, `/conversation/{id}/turn`). Persona opens with seeded question, trainee replies, persona reacts in character (objections, follow-ups, citation-gated concessions capped at 2)
- [ ] **Conversation Mode (TICK-001)**: streaming persona replies render in real-time via SSE (`event: message` deltas → `event: end` or `event: evaluation`). Client tracks `turn_index` (monotonic, sent with each `/turn` call). "End Conversation" button sends `final: true` on the next `/turn`. Results screen reused for transcript evaluation with new fields (`trajectory_notes`, `final_position_per_model_point`)
- [ ] **Conversation Mode (TICK-001)**: non-streaming fallback (`?stream=false` on `/turn`) returns full persona reply as JSON — used if SSE stalls behind corporate wifi/proxies during demo

## Constraints
- Must integrate with existing app architecture (Expo Router, Redux, NativeWind)
- Must follow existing patterns (ApiService, ChatService style)
- No new dependencies — use what's already in package.json
- English-only for MVP (i18n deferred)
- Web is the primary demo target (iOS/Android are nice-to-have)

## API Contract

### GET /api/v2/training/personas
```json
[
  {
    "_id": "persona_atheist_introductory",
    "name": "Curious Atheist",
    "background": "atheist",
    "difficulty": 1,
    "behavior": "Curious but skeptical about religious claims."
  }
]
```

### GET /api/v2/training/personas/{id}/questions
```json
[
  {
    "_id": "q_does_god_exist",
    "text": "Does God exist?",
    "topic": "existence_of_god",
    "tags": ["theology", "basics"]
  }
]
```

### POST /api/v2/training/evaluate
Request:
```json
{
  "question_id": "q_does_god_exist",
  "persona_id": "persona_atheist_introductory",
  "trainee_answer": "God must exist because..."
}
```
Response:
```json
{
  "scores": {"accuracy": 4, "citation": 3, "clarity": 5, "tone": 4},
  "overall": 4.0,
  "strengths": ["Clear explanation of tawheed"],
  "improvements": ["Could reference Surah Al-Ikhlas directly"],
  "model_points_missed": ["Fitrah - natural disposition toward God"],
  "retrieved_sources_used": ["Surah 112:1-4", "Sahih Bukhari 1359"],
  "xp_earned": 16,
  "new_xp_total": 48,
  "persona_id": "persona_atheist_introductory"
}
```

### GET /api/v2/training/progress
```json
{
  "xp": 48,
  "evaluations_count": 3
}
```

### POST /api/v2/training/conversation/start (TICK-001)
Request:
```json
{
  "persona_id": "persona_atheist_introductory",
  "question_id": "q_does_god_exist"
}
```
Response:
```json
{
  "conversation_id": "uuid4",
  "opening_message": "Does God exist?",
  "max_turns": 5
}
```

### POST /api/v2/training/conversation/{id}/turn (TICK-001)
Request:
```json
{
  "turn_index": 1,
  "trainee_text": "God must exist because...",
  "final": false
}
```
Response: SSE stream
```
event: message
data: {"text": "That's an"}

event: message
data: {"text": " interesting claim"}

event: end
data: {}
```

When `turn_index == max_turns` OR `final: true`, the stream ends with an evaluation event instead of `end`:
```
event: evaluation
data: {"scores": {"accuracy": 4, "citation": 3, "clarity": 5, "tone": 4}, "overall": 4.0, "strengths": [...], "improvements": [...], "model_points_missed": [...], "retrieved_sources_used": [...], "trajectory_notes": "Trainee self-corrected on fitrah argument after persona pushback", "final_position_per_model_point": {"Fitrah": "Covered after prompt", "Design argument": "Strong from start"}, "xp_earned": 16, "new_xp_total": 48, "persona_id": "persona_atheist_introductory"}
```

Non-streaming fallback (`?stream=false`):
```json
{
  "persona_reply": "That's an interesting claim, but...",
  "is_final": false
}
```
Or when final:
```json
{
  "persona_reply": "...",
  "is_final": true,
  "evaluation": { /* same structured evaluation as SSE event: evaluation */ }
}
```

Error codes:
- `409 Conflict`: `turn_index` doesn't match expected (concurrent/duplicate call). Frontend shows error, does NOT auto-retry (could mask concurrency bug). User must tap "Resync".
- `404 Not Found`: conversation_id not found (expired or invalid)

Input constraints:
- `trainee_text`: max 2000 characters (enforced client-side with character counter, backend may also validate)

## Notes
- The evaluation call takes 5-10s (Kalimat retrieval + Claude API). The loading state is important UX.
- `_id` is the MongoDB ID format — map to `id` in TypeScript types.
- The backend clamps XP to 0-20 per evaluation (overall 0-5 * BASE_XP 4).
- All seeded questions are available — no gating by XP for MVP.
- Auth is optional for the practice flow: unauthenticated users can submit answers and see evaluation, but XP is not tracked. This was a deviation from original spec to reduce friction for hackathon demos.
- **Conversation Mode (TICK-001)**: In addition to single-turn practice, trainees can have a multi-turn streaming dialogue with the persona. The persona opens with the seeded question, the trainee replies, and the persona reacts in character (objections, follow-ups, citation-gated concessions capped at 2). Final evaluation runs over the full transcript via a separate `evaluate_transcript` method. This reuses the existing results screen with two additional fields (`trajectory_notes`, `final_position_per_model_point`). Conversations are in-memory on the backend (MongoDB persistence deferred to TICK-002). Default turn cap is 5 (not 10) to halve cost and latency while remaining conversational.
- **SSE Auth (TICK-001)**: `EventSource` cannot send custom headers. For authenticated users, auth passes via query param or `fetch` + `ReadableStream` pattern. Unauthenticated users use plain `EventSource` or `fetch`.
- **Demo Resilience (TICK-001)**: `/turn?stream=false` returns the full persona reply as JSON instead of SSE. Frontend should detect SSE failure and auto-fallback to non-streaming mode for demo stability.

---

## Amendments
<!-- When adding a TICK amendment, add a new entry below this line in chronological order -->

### TICK-001: Conversation Mode UI (multi-turn persona dialogue) (2026-04-19)

**Summary**: Add a frontend conversation screen where the trainee engages in a streaming multi-turn dialogue with the persona, complementing the existing single-turn practice flow. Two backend endpoints (`/conversation/start`, `/conversation/{id}/turn`) with SSE streaming and non-streaming fallback.

**Problem Addressed**:
Single-turn evaluation does not exercise the real dawah skill — handling objections, follow-up questions, and concessions over multiple exchanges. The training loop felt artificial in demo. Multi-turn matches actual tabling dynamics where the questioner pushes back. Backend TICK-001 (`ansari-backend/codev/specs/0001-dawah-trainer.md`) adds the conversation API; this amendment adds the frontend UI.

**Spec Changes**:
- Success Criteria: added three Conversation Mode criteria (streaming UI + evaluation flow + non-streaming fallback)
- API Contract: added `POST /conversation/start` and `POST /conversation/{id}/turn` with SSE format, error codes, and non-streaming fallback
- Notes: added Conversation Mode description, SSE auth note, demo resilience note
- Status: changed from `draft` to `integrated` (Phase 4 single-turn is complete)

**Plan Changes**:
- New Phase 5: Conversation Mode UI (conversation screen, SSE/fetch consumption, turn tracking, end-conversation trigger, transcript-to-results flow, non-streaming fallback)

**Design Decisions** (from backend TICK-001, refined after 3-prong review):
- **Opener**: persona asks first (the seeded question text, returned as `opening_message` from `/start`). Trainee always replies second.
- **Streaming**: persona replies stream via SSE — `event: message` for text deltas, `event: end` for normal turn completion, `event: evaluation` for final evaluation. Frontend uses `fetch` + `ReadableStream` (not `EventSource`) to support auth headers. Renders tokens as they arrive (similar to existing chat UI).
- **Turn cap**: `TRAINING_MAX_TURNS` default **5** (halves cost vs 10, halves perceived latency, still feels conversational). Enforced server-side. Client tracks `turn_index` locally and sends it with each `/turn` call (monotonic — mismatch returns 409). Client shows "End Conversation" button at any point; pressing it sends `final: true` on the next `/turn`.
- **Final evaluation**: triggered when `turn_index == max_turns` OR `final: true`. The SSE stream emits `event: evaluation` with the structured rubric JSON (same fields as single-turn plus `trajectory_notes` and `final_position_per_model_point`). Frontend navigates to results screen with this data.
- **Non-streaming fallback**: `?stream=false` query param on `/turn` returns full persona reply as JSON. Frontend should detect SSE failure and auto-fallback for demo resilience.
- **Auth**: optional auth (same as `/evaluate`). For SSE, auth passes via query param or `fetch` + `ReadableStream` (since `EventSource` cannot send custom headers). Guests can converse but no XP accrues.
- **Concurrency**: client must send monotonic `turn_index` with each `/turn` call. Backend rejects mismatched index with 409 — prevents duplicate/out-of-order turns.
- **Persistence**: in-memory on backend (hackathon). MongoDB persistence deferred to TICK-002. Frontend should not assume conversations survive backend restart.
- **Entry point**: "Converse" button on the question browser alongside existing question tap (single-turn practice). Both modes available for every question.
- **Conversation UI**: chat-style message list (persona messages left-aligned, trainee messages right-aligned). Text input at bottom. Turn counter showing "Turn X of Y". "End Conversation" button in header or above input.
- **Results screen extension**: reuses existing results screen. Two new fields displayed: `trajectory_notes` (text block) and `final_position_per_model_point` (key-value list showing what the trainee ultimately conveyed per model point).

**Out of Scope for TICK-001**:
- Per-turn rolling feedback chips (final evaluation only)
- Voice / audio input
- Typing indicators or read receipts
- Teacher dashboard for transcript review
- Persona-vs-persona auto-play
- Conversation resumption after page refresh (conversations are in-memory, not persisted — TICK-002)

**Deferred Tasks (tracked as separate TICKs)**:
- **TICK-002**: MongoDB persistence for conversation transcripts + teacher review queue
- **TICK-003**: Per-question objection bank (teacher-written canonical objections)
- **TICK-004**: Conversation resumption + idempotency keys on `/turn` for network retry safety

**Review**: See `codev/reviews/1-dawah-trainer-ui-tick-001.md`
