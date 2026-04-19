export type Persona = {
  id: string
  name: string
  background: string
  difficulty: number
  behavior: string
}

export type Question = {
  id: string
  text: string
  topic: string
  tags: string[]
}

export type EvaluationScores = {
  accuracy: number
  citation: number
  clarity: number
  tone: number
}

export type EvaluationResult = {
  scores: EvaluationScores
  overall: number
  strengths: string[]
  improvements: string[]
  modelPointsMissed: string[]
  retrievedSourcesUsed: string[]
  xpEarned: number
  newXpTotal: number
  personaId: string
}

export type TranscriptEvaluationResult = EvaluationResult & {
  trajectoryNotes: string
  finalPositionPerModelPoint: Record<string, string>
}

export type ConversationMessage = {
  role: 'persona' | 'trainee'
  text: string
  turnIndex: number
}

export type UserProgress = {
  xp: number
  evaluationsCount: number
}

// Raw API types — snake_case to match backend contract
export type SubmitAnswerRawRequest = {
  question_id: string
  persona_id: string
  trainee_answer: string
}

export type EvaluationResultRaw = {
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

export type TranscriptEvaluationResultRaw = EvaluationResultRaw & {
  trajectory_notes: string
  final_position_per_model_point: Record<string, string>
}

export type StartConversationRawResponse = {
  conversation_id: string
  opening_message: string
  max_turns: number
}

export type NonStreamingTurnRawResponse = {
  persona_reply: string
  is_final: boolean
  evaluation?: TranscriptEvaluationResultRaw
}
