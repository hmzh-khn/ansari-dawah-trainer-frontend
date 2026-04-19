import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { EvaluationResult, Persona, Question, UserProgress } from '@/types/trainingTypes'

// Personas with difficulty > this threshold are considered advanced / coming soon
export const INTRODUCTORY_MAX_DIFFICULTY = 1

// XP bar visual cap for the progress bar (display only — not a gameplay limit)
export const XP_BAR_MAX = 200

// Error text color (theme.errorColor is teal in light mode, so we use a standard red)
export const ERROR_COLOR = '#EF4444'

interface TrainingState {
  personas: Persona[]
  questions: Question[]
  activePersona: Persona | null
  activeQuestionId: string | null
  evaluationResult: EvaluationResult | null
  progress: UserProgress
  isLoadingPersonas: boolean
  isLoadingQuestions: boolean
  isEvaluating: boolean
  error: string | null
}

const initialState: TrainingState = {
  personas: [],
  questions: [],
  activePersona: null,
  activeQuestionId: null,
  evaluationResult: null,
  progress: { xp: 0, evaluationsCount: 0 },
  isLoadingPersonas: false,
  isLoadingQuestions: false,
  isEvaluating: false,
  error: null,
}

const trainingSlice = createSlice({
  name: 'training',
  initialState,
  reducers: {
    setPersonas(state, action: PayloadAction<Persona[]>) {
      state.personas = action.payload
    },
    setQuestions(state, action: PayloadAction<Question[]>) {
      state.questions = action.payload
    },
    setActivePersona(state, action: PayloadAction<Persona | null>) {
      state.activePersona = action.payload
    },
    setActiveQuestionId(state, action: PayloadAction<string | null>) {
      state.activeQuestionId = action.payload
    },
    setEvaluationResult(state, action: PayloadAction<EvaluationResult | null>) {
      state.evaluationResult = action.payload
    },
    setProgress(state, action: PayloadAction<UserProgress>) {
      state.progress = action.payload
    },
    incrementEvaluationsCount(state) {
      state.progress.evaluationsCount += 1
    },
    setLoadingPersonas(state, action: PayloadAction<boolean>) {
      state.isLoadingPersonas = action.payload
    },
    setLoadingQuestions(state, action: PayloadAction<boolean>) {
      state.isLoadingQuestions = action.payload
    },
    setEvaluating(state, action: PayloadAction<boolean>) {
      state.isEvaluating = action.payload
    },
    setTrainingError(state, action: PayloadAction<string | null>) {
      state.error = action.payload
    },
    resetTrainingState() {
      return initialState
    },
  },
})

export const {
  setPersonas,
  setQuestions,
  setActivePersona,
  setActiveQuestionId,
  setEvaluationResult,
  setProgress,
  incrementEvaluationsCount,
  setLoadingPersonas,
  setLoadingQuestions,
  setEvaluating,
  setTrainingError,
  resetTrainingState,
} = trainingSlice.actions

export type { TrainingState }
export default trainingSlice.reducer
