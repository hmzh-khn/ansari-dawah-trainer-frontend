# Plan: Dawah Trainer — Frontend Training UI

## Metadata
- **ID**: plan-2026-04-18-dawah-trainer-ui
- **Status**: integrated
- **Specification**: codev/specs/1-dawah-trainer-ui.md
- **Created**: 2026-04-18

## Executive Summary

Build the training UI as a new route group within the existing Expo Router app. Follows the established patterns: TrainingService (like ChatService), trainingSlice (like chatSlice), file-based routes under `(app)/training/`. 6 new files, 2 modified files.

## Phases

### Phase 1: Foundation (Service + Types + Redux)
**Deliverables:**
- `src/types/trainingTypes.ts` — TypeScript interfaces
- `src/services/TrainingService.ts` — API client
- `src/store/slices/trainingSlice.ts` — Redux state + async thunks

### Phase 2: Screens + Navigation
**Deliverables:**
- `src/app/(app)/training/_layout.tsx` — Layout wrapper
- `src/app/(app)/training/index.tsx` — Persona selector
- `src/app/(app)/training/[personaId]/index.tsx` — Question browser
- `src/app/(app)/training/[personaId]/[questionId].tsx` — Practice screen
- `src/app/(app)/training/results.tsx` — Results/feedback screen

### Phase 3: Integration + Polish
**Deliverables:**
- Modified: `src/store/store.ts` — add training reducer
- Modified: `src/store/slices/index.ts` — export training slice
- Modified: `src/components/menu/SideMenuBody.tsx` — add Practice nav item
- Polish: loading states, error handling, responsive layout

## Implementation Details

### `src/types/trainingTypes.ts`

```typescript
export interface Persona {
  id: string
  name: string
  background: string
  difficulty: number
  behavior: string
}

export interface Question {
  id: string
  text: string
  topic: string
  tags: string[]
}

export interface EvaluationScores {
  accuracy: number
  citation: number
  clarity: number
  tone: number
}

export interface EvaluationResult {
  scores: EvaluationScores
  overall: number
  strengths: string[]
  improvements: string[]
  model_points_missed: string[]
  retrieved_sources_used: string[]
  xp_earned: number
  new_xp_total: number
  persona_id: string
}

export interface UserProgress {
  xp: number
  evaluations_count: number
}
```

### `src/services/TrainingService.ts`

Follows ChatService pattern — class with auth headers, fetchWithAuthRetry for protected endpoints, plain fetch for public ones.

```typescript
class TrainingService {
  // constructor(isAuthenticated, accessToken) — same as ChatService
  getPersonas(): Promise<Persona[]>           // GET /training/personas (public)
  getQuestions(personaId): Promise<Question[]> // GET /training/personas/{id}/questions (public)
  submitAnswer(personaId, questionId, answer, dispatch): Promise<EvaluationResult>
                                               // POST /training/evaluate (auth)
  getProgress(dispatch): Promise<UserProgress> // GET /training/progress (auth)
}
```

Key: `_id` from backend is mapped to `id` in the service layer.

### `src/store/slices/trainingSlice.ts`

State shape:
```typescript
{
  personas: Persona[]
  questions: Question[]
  activePersona: Persona | null
  evaluationResult: EvaluationResult | null
  progress: UserProgress
  isLoadingPersonas: boolean
  isLoadingQuestions: boolean
  isEvaluating: boolean
  error: string | null
}
```

Async thunks: `fetchPersonas`, `fetchQuestions(personaId)`, `submitAnswer(payload)`, `fetchProgress`

### Screen: Persona Selector (`training/index.tsx`)

- XP progress bar at top
- Grid/list of persona cards
- Each card: name, background badge, difficulty label, behavior snippet
- Advanced personas with empty questions: "Coming Soon" overlay
- Tap → `/training/[personaId]`

### Screen: Question Browser (`training/[personaId]/index.tsx`)

- Persona header (name + behavior)
- List of question cards
- Each card: question text, topic badge
- Tap → `/training/[personaId]/[questionId]`

### Screen: Practice (`training/[personaId]/[questionId].tsx`)

- Persona badge + question text in styled card
- Multiline TextInput for answer
- Submit button (disabled while empty or evaluating)
- Loading spinner with "Evaluating your answer..." message (5-10s)
- On success: navigate to results with evaluation data via router params or Redux

### Screen: Results (`training/results.tsx`)

- XP earned banner ("+16 XP")
- 4 score gauges/bars (accuracy, citation, clarity, tone) with color coding
- Overall score display
- Strengths section (green cards)
- Improvements section (amber cards)
- Model points missed section
- Retrieved sources list
- "Try Again" → back to same practice screen
- "Next Question" → back to persona's question list

### Side Menu Integration

Add a "Practice" pressable in SideMenuBody.tsx below the existing navigation items. Uses `router.push('/training')`. Icon: existing education/book icon from the SVG components.

## File Change Summary

| File | Action | Description |
|------|--------|-------------|
| `src/types/trainingTypes.ts` | CREATE | TypeScript interfaces |
| `src/services/TrainingService.ts` | CREATE | API client |
| `src/store/slices/trainingSlice.ts` | CREATE | Redux slice + thunks |
| `src/app/(app)/training/_layout.tsx` | CREATE | Route layout |
| `src/app/(app)/training/index.tsx` | CREATE | Persona selector |
| `src/app/(app)/training/[personaId]/index.tsx` | CREATE | Question browser |
| `src/app/(app)/training/[personaId]/[questionId].tsx` | CREATE | Practice screen |
| `src/app/(app)/training/results.tsx` | CREATE | Results screen |
| `src/store/store.ts` | MODIFY | Add training reducer |
| `src/store/slices/index.ts` | MODIFY | Export training slice |
| `src/components/menu/SideMenuBody.tsx` | MODIFY | Add Practice nav |

## Acceptance Criteria
- [ ] Full flow works: side menu → persona → question → answer → results → XP
- [ ] Loading state visible during 5-10s evaluation
- [ ] Advanced personas show "Coming Soon" if no questions
- [ ] XP progress bar reflects current total
- [ ] "Try Again" and "Next Question" work
- [ ] No regressions in existing chat functionality
- [ ] Lint passes (`npx eslint src/ --ext .ts,.tsx`)
- [ ] Works on web (primary demo platform)

## Test Plan
- **Manual**: Full E2E flow on web
- **Edge cases**: Empty answer (button disabled), back navigation during eval, persona with no questions

## Notes
- Evaluation data passed to results screen via Redux (set in trainingSlice, read on results screen) — avoids serialization issues with router params for complex objects
- The `_id` → `id` mapping happens once in TrainingService, all downstream code uses `id`
- No i18n keys for MVP — hardcoded English strings
- Web is primary demo target

---

## Amendment History
<!-- When adding a TICK amendment, add a new entry below this line in chronological order -->

### TICK-001: Conversation Mode UI (2026-04-19)

**Changes**:
- Added Phase 4 (below): frontend implementation of multi-turn streaming conversation screen, SSE consumption, turn tracking, and results screen extension.
- Phases 1–3 unchanged. Single-turn practice screens are frozen as the safety-net demo path.

**Review**: See `codev/reviews/1-dawah-trainer-ui-tick-001.md`

---

### Phase 4: Conversation Mode UI (TICK-001)
**Dependencies**: Phases 1–3 (TrainingService, trainingSlice, training screens), Backend Phase 5 (`/conversation/start`, `/conversation/{id}/turn`)

#### Objectives
- Chat-style conversation screen for multi-turn streaming dialogue with persona
- SSE consumption via `fetch` + `ReadableStream` (not `EventSource`, to support auth headers)
- Client-side turn tracking (`turn_index` monotonic, sent with each `/turn` call)
- "End Conversation" trigger (`final: true`) and automatic final evaluation on turn cap
- Non-streaming fallback (`?stream=false`) with auto-detection for demo resilience
- Results screen extension for transcript evaluation fields (`trajectory_notes`, `final_position_per_model_point`)
- New isolated files — do not modify existing single-turn practice screens

#### Deliverables
- [ ] `src/types/trainingTypes.ts` — extend with conversation types (see below)
- [ ] `src/services/ConversationService.ts` — SSE client for conversation endpoints
- [ ] `src/store/slices/conversationSlice.ts` — conversation-specific Redux state
- [ ] `src/store/actions/conversationActions.ts` — async thunks for start/turn
- [ ] `src/app/(app)/training/[personaId]/[questionId]/converse.tsx` — conversation screen
- [ ] `src/app/(app)/training/results.tsx` — extend with transcript evaluation fields
- [ ] Modified: `src/app/(app)/training/[personaId]/index.tsx` — add "Converse" button to question cards
- [ ] Modified: `src/store/store.ts` — add conversation reducer
- [ ] Modified: `src/store/slices/index.ts` — export conversation slice

#### Type Extensions (`trainingTypes.ts`)

```typescript
export interface ConversationMessage {
  role: 'persona' | 'trainee'
  text: string
  turnIndex: number
}

export interface ConversationState {
  conversationId: string | null
  messages: ConversationMessage[]
  maxTurns: number
  currentTurnIndex: number
  isStreaming: boolean
  isFinalized: boolean
  streamingText: string          // accumulates tokens during SSE stream
  useNonStreaming: boolean       // fallback flag, set on SSE failure
  error: string | null
}

// Extends EvaluationResult for transcript evaluation
export interface TranscriptEvaluationResult extends EvaluationResult {
  trajectory_notes: string
  final_position_per_model_point: Record<string, string>
}
```

#### `src/services/ConversationService.ts`

Separate from TrainingService — handles SSE streaming which is architecturally different from JSON request/response.

```typescript
class ConversationService {
  // constructor(isAuthenticated, accessToken) — same pattern as TrainingService

  async startConversation(personaId: string, questionId: string):
    Promise<{ conversationId: string; openingMessage: string; maxTurns: number }>
    // POST /api/v2/training/conversation/start
    // Returns JSON (not streaming)

  async sendTurn(
    conversationId: string,
    turnIndex: number,
    traineeText: string,
    final: boolean,
    onToken: (text: string) => void,
    onEnd: () => void,
    onEvaluation: (result: TranscriptEvaluationResult) => void,
    onError: (error: string) => void,
  ): Promise<void>
    // POST /api/v2/training/conversation/{id}/turn
    // Uses fetch + ReadableStream to consume SSE
    // Parses event: message → onToken, event: end → onEnd, event: evaluation → onEvaluation
    // On SSE failure: auto-retry with ?stream=false (JSON fallback)

  async sendTurnNonStreaming(
    conversationId: string,
    turnIndex: number,
    traineeText: string,
    final: boolean,
  ): Promise<{ personaReply: string; isFinal: boolean; evaluation?: TranscriptEvaluationResult }>
    // POST /api/v2/training/conversation/{id}/turn?stream=false
    // Returns full JSON response (demo fallback)
}
```

**Auth handling**: When authenticated, auth token is passed as query param `?token=<jwt>` on the SSE endpoint (since `EventSource` can't send headers, and even with `fetch` + `ReadableStream`, query param is simpler for the backend to validate). For unauthenticated users, no token is sent.

**Input validation**: `traineeText` is capped at 2000 characters client-side before sending. UI shows character counter when approaching limit.

#### `src/store/slices/conversationSlice.ts`

State shape:
```typescript
{
  conversationId: string | null
  messages: ConversationMessage[]
  maxTurns: number
  currentTurnIndex: number
  isStreaming: boolean
  isFinalized: boolean
  streamingText: string
  useNonStreaming: boolean
  error: string | null
}
```

Reducers:
- `setConversation(conversationId, openingMessage, maxTurns)` — initializes state from `/start` response
- `addTraineeMessage(text, turnIndex)` — appends trainee message to transcript
- `appendStreamToken(text)` — appends to `streamingText` during SSE
- `finalizePersonaMessage()` — moves `streamingText` into `messages` array, clears buffer
- `setStreaming(boolean)` — toggle streaming state
- `setFinalized()` — marks conversation as done
- `setNonStreaming()` — enables fallback mode after SSE failure
- `setError(string | null)` — error handling
- `resetConversation()` — clears all state for new conversation

**Error handling for 409 Conflict**: When backend returns 409 (turn_index mismatch), the thunk does NOT auto-retry. It dispatches `setError("Turn out of sync — please try again")` and disables the input. The user must tap a "Resync" button that re-reads conversation state. This is defensive — auto-retry on 409 could mask a real concurrency bug (e.g., duplicate tab).

#### Screen: Conversation (`training/[personaId]/[questionId]/converse.tsx`)

- **Header**: persona name badge + turn counter ("Turn 2 of 5") + "End Conversation" button
- **Message list**: `FlatList` or `ScrollView` with chat bubbles
  - Persona messages: left-aligned, themed with `messageBackgroundColor`
  - Trainee messages: right-aligned, themed with `buttonPrimaryBackground + '20'`
  - Streaming message: persona bubble with typing cursor, tokens appended in real-time
- **Input area**: multiline `TextInput` + Send button (disabled while streaming or finalized)
  - Character counter (shows at 1500+, red at 2000)
  - Disabled during SSE streaming (persona is "speaking")
- **End Conversation button**: sends `final: true` on next `/turn` call. Shows confirmation dialog: "End this conversation and see your evaluation?"
- **Auto-finalize**: when `currentTurnIndex == maxTurns`, the last `/turn` response includes `event: evaluation`. Frontend auto-navigates to results.
- **Scroll behavior**: auto-scrolls to bottom on new messages. Same `flex-1 overflow-hidden` containment as single-turn screens.

#### Screen: Question Browser — "Converse" Button

Add a "Converse" button to each `QuestionCard` in `training/[personaId]/index.tsx`:
- Appears alongside existing tap-to-practice behavior
- Tapping the card still navigates to single-turn practice
- "Converse" button navigates to `/training/[personaId]/[questionId]/converse`
- Both options available for all questions (no gating)

#### Screen: Results — Transcript Evaluation Extension

Extend `training/results.tsx` to handle `TranscriptEvaluationResult`:
- If `trajectory_notes` exists: render a new "Conversation Trajectory" section with the trajectory text
- If `final_position_per_model_point` exists: render a "Your Final Position" section as a key-value list (model point → what the trainee conveyed)
- Both sections appear after the existing "Model Points Missed" section
- Single-turn evaluations (no `trajectory_notes`) render exactly as before — no regressions

#### Acceptance Criteria
- [ ] Trainee can start a conversation from the question browser via "Converse" button
- [ ] Persona's opening message (seeded question) displays as first chat bubble
- [ ] Trainee can type and send replies; persona responds with streaming tokens
- [ ] Turn counter updates correctly ("Turn X of 5")
- [ ] "End Conversation" button sends `final: true` and shows evaluation
- [ ] Auto-finalize at turn cap navigates to results with evaluation
- [ ] Results screen shows `trajectory_notes` and `final_position_per_model_point` for conversation evaluations
- [ ] Single-turn results screen is unaffected (no regressions)
- [ ] Non-streaming fallback activates on SSE failure
- [ ] 409 Conflict shows error message (no auto-retry)
- [ ] `traineeText` capped at 2000 characters with UI counter
- [ ] Works on web (primary demo platform)
- [ ] Existing single-turn practice flow is unaffected
- [ ] Lint passes (`npx eslint src/ --ext .ts,.tsx`)

#### Test Plan
- **Manual**: Full E2E conversation flow on web — start → 3 turns → end conversation → results
- **Edge cases**: SSE failure (disconnect wifi mid-stream), 409 on duplicate send, turn cap reached, empty message (button disabled), back navigation mid-conversation, character limit
- **Non-streaming fallback**: Start conversation, disconnect/block SSE, verify fallback to JSON mode
- **Regression**: Run single-turn practice flow to confirm no breakage

#### File Change Summary (TICK-001)

| File | Action | Description |
|------|--------|-------------|
| `src/types/trainingTypes.ts` | MODIFY | Add conversation types + TranscriptEvaluationResult |
| `src/services/ConversationService.ts` | CREATE | SSE client for conversation endpoints |
| `src/store/slices/conversationSlice.ts` | CREATE | Conversation Redux state |
| `src/store/actions/conversationActions.ts` | CREATE | Async thunks for start/turn |
| `src/app/(app)/training/[personaId]/[questionId]/converse.tsx` | CREATE | Conversation screen |
| `src/app/(app)/training/[personaId]/index.tsx` | MODIFY | Add "Converse" button to question cards |
| `src/app/(app)/training/results.tsx` | MODIFY | Add trajectory_notes + final_position_per_model_point |
| `src/store/store.ts` | MODIFY | Add conversation reducer |
| `src/store/slices/index.ts` | MODIFY | Export conversation slice |
