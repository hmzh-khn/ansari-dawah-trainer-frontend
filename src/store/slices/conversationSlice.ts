import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { ConversationMessage, TranscriptEvaluationResult } from '@/types/trainingTypes'

interface ConversationState {
  conversationId: string | null
  messages: ConversationMessage[]
  maxTurns: number
  currentTurnIndex: number
  isStreaming: boolean
  isFinalized: boolean
  streamingText: string
  useNonStreaming: boolean
  evaluationResult: TranscriptEvaluationResult | null
  error: string | null
}

const initialState: ConversationState = {
  conversationId: null,
  messages: [],
  maxTurns: 5,
  currentTurnIndex: 0,
  isStreaming: false,
  isFinalized: false,
  streamingText: '',
  useNonStreaming: false,
  evaluationResult: null,
  error: null,
}

const conversationSlice = createSlice({
  name: 'conversation',
  initialState,
  reducers: {
    setConversation(
      state,
      action: PayloadAction<{ conversationId: string; openingMessage: string; maxTurns: number }>,
    ) {
      state.conversationId = action.payload.conversationId
      state.maxTurns = action.payload.maxTurns
      state.messages = [{ role: 'persona', text: action.payload.openingMessage, turnIndex: 0 }]
      state.currentTurnIndex = 0
      state.isFinalized = false
      state.evaluationResult = null
      state.error = null
    },
    addTraineeMessage(state, action: PayloadAction<{ text: string; turnIndex: number }>) {
      state.messages.push({
        role: 'trainee',
        text: action.payload.text,
        turnIndex: action.payload.turnIndex,
      })
      // Increment so next send uses the next index
      state.currentTurnIndex = action.payload.turnIndex + 1
    },
    appendStreamToken(state, action: PayloadAction<string>) {
      state.streamingText += action.payload
    },
    finalizePersonaMessage(state) {
      if (state.streamingText) {
        state.messages.push({
          role: 'persona',
          text: state.streamingText,
          turnIndex: state.currentTurnIndex,
        })
        state.streamingText = ''
      }
    },
    setStreaming(state, action: PayloadAction<boolean>) {
      state.isStreaming = action.payload
    },
    setFinalized(state) {
      state.isFinalized = true
    },
    setConversationEvaluation(state, action: PayloadAction<TranscriptEvaluationResult>) {
      state.evaluationResult = action.payload
      state.isFinalized = true
    },
    setNonStreaming(state) {
      state.useNonStreaming = true
    },
    setConversationError(state, action: PayloadAction<string | null>) {
      state.error = action.payload
    },
    resetConversation() {
      return initialState
    },
  },
})

export const {
  setConversation,
  addTraineeMessage,
  appendStreamToken,
  finalizePersonaMessage,
  setStreaming,
  setFinalized,
  setConversationEvaluation,
  setNonStreaming,
  setConversationError,
  resetConversation,
} = conversationSlice.actions

export type { ConversationState }
export default conversationSlice.reducer
