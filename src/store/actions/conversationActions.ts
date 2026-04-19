import ConversationService from '@/services/ConversationService'
import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  setConversation,
  addTraineeMessage,
  appendStreamToken,
  finalizePersonaMessage,
  setStreaming,
  setConversationEvaluation,
  setNonStreaming,
  setConversationError,
} from '../slices/conversationSlice'
import { setProgress } from '../slices/trainingSlice'
import { RootState } from '../store'

export const startConversation = createAsyncThunk(
  'conversation/start',
  async ({ personaId, questionId }: { personaId: string; questionId: string }, { dispatch, getState }) => {
    try {
      dispatch(setConversationError(null))
      const { isAuthenticated, accessToken } = (getState() as RootState).auth
      const service = new ConversationService(isAuthenticated, accessToken)
      const result = await service.startConversation(personaId, questionId)
      dispatch(
        setConversation({
          conversationId: result.conversationId,
          openingMessage: result.openingMessage,
          maxTurns: result.maxTurns,
        }),
      )
      return result
    } catch (error) {
      dispatch(setConversationError(error instanceof Error ? error.message : 'Failed to start conversation'))
      throw error
    }
  },
)

export const sendTurn = createAsyncThunk(
  'conversation/sendTurn',
  async ({ traineeText, final = false }: { traineeText: string; final?: boolean }, { dispatch, getState }) => {
    const state = getState() as RootState
    const { conversationId, currentTurnIndex, useNonStreaming } = state.conversation
    const { isAuthenticated, accessToken } = state.auth

    if (!conversationId) {
      dispatch(setConversationError('No active conversation'))
      return
    }

    // turn_index counts trainee submissions (0-indexed). currentTurnIndex tracks the next index to send.
    const turnIndexToSend = currentTurnIndex
    dispatch(addTraineeMessage({ text: traineeText, turnIndex: turnIndexToSend }))
    dispatch(setConversationError(null))

    const service = new ConversationService(isAuthenticated, accessToken)

    if (useNonStreaming) {
      try {
        dispatch(setStreaming(true))
        const result = await service.sendTurnNonStreaming(conversationId, turnIndexToSend, traineeText, final)

        // Add the full persona reply as a message
        dispatch(finalizePersonaMessage())
        // Manually push since we have the full text at once
        dispatch(appendStreamToken(result.personaReply))
        dispatch(finalizePersonaMessage())

        if (result.isFinal && result.evaluation) {
          dispatch(setConversationEvaluation(result.evaluation))
          const { evaluationsCount } = state.training.progress
          dispatch(setProgress({ xp: result.evaluation.newXpTotal, evaluationsCount: evaluationsCount + 1 }))
        }
      } catch (error) {
        dispatch(setConversationError(error instanceof Error ? error.message : 'Failed to send message'))
      } finally {
        dispatch(setStreaming(false))
      }
      return
    }

    // Streaming path
    dispatch(setStreaming(true))
    try {
      await service.sendTurn(
        conversationId,
        turnIndexToSend,
        traineeText,
        final,
        (token) => {
          dispatch(appendStreamToken(token))
        },
        () => {
          dispatch(finalizePersonaMessage())
          dispatch(setStreaming(false))
        },
        (evaluation) => {
          dispatch(finalizePersonaMessage())
          dispatch(setConversationEvaluation(evaluation))
          dispatch(setStreaming(false))
          const currentState = getState() as RootState
          const { evaluationsCount } = currentState.training.progress
          dispatch(setProgress({ xp: evaluation.newXpTotal, evaluationsCount: evaluationsCount + 1 }))
        },
        (error) => {
          // On SSE failure, fall back to non-streaming mode
          if (!useNonStreaming) {
            dispatch(setNonStreaming())
          }
          dispatch(setConversationError(error))
          dispatch(setStreaming(false))
        },
      )
    } catch (error) {
      dispatch(setNonStreaming())
      dispatch(setConversationError(error instanceof Error ? error.message : 'Stream failed'))
      dispatch(setStreaming(false))
    }
  },
)
