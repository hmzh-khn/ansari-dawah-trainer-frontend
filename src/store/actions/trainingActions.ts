import TrainingService from '@/services/TrainingService'
import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  setPersonas,
  setQuestions,
  setActivePersona,
  setActiveQuestionId,
  setEvaluationResult,
  setProgress,
  setLoadingPersonas,
  setLoadingQuestions,
  setEvaluating,
  setTrainingError,
} from '../slices/trainingSlice'
import { RootState } from '../store'

export const fetchPersonas = createAsyncThunk('training/fetchPersonas', async (_, { dispatch, getState }) => {
  try {
    dispatch(setLoadingPersonas(true))
    dispatch(setTrainingError(null))
    const { isAuthenticated, accessToken } = (getState() as RootState).auth
    const service = new TrainingService(isAuthenticated, accessToken)
    const personas = await service.getPersonas()
    dispatch(setPersonas(personas))
  } catch (error) {
    dispatch(setTrainingError(error instanceof Error ? error.message : 'Failed to fetch personas'))
  } finally {
    dispatch(setLoadingPersonas(false))
  }
})

export const fetchQuestions = createAsyncThunk(
  'training/fetchQuestions',
  async ({ personaId }: { personaId: string }, { dispatch, getState }) => {
    try {
      dispatch(setLoadingQuestions(true))
      dispatch(setTrainingError(null))
      const { isAuthenticated, accessToken } = (getState() as RootState).auth
      const service = new TrainingService(isAuthenticated, accessToken)

      const questions = await service.getQuestions(personaId)
      dispatch(setQuestions(questions))

      // Set active persona after questions are fetched — personas may have loaded concurrently
      const { personas } = (getState() as RootState).training
      const persona = personas.find((p) => p.id === personaId) || null
      dispatch(setActivePersona(persona))
    } catch (error) {
      dispatch(setTrainingError(error instanceof Error ? error.message : 'Failed to fetch questions'))
    } finally {
      dispatch(setLoadingQuestions(false))
    }
  },
)

interface SubmitAnswerParams {
  questionId: string
  personaId: string
  traineeAnswer: string
}

export const submitAnswer = createAsyncThunk(
  'training/submitAnswer',
  async ({ questionId, personaId, traineeAnswer }: SubmitAnswerParams, { dispatch, getState }) => {
    try {
      dispatch(setEvaluating(true))
      dispatch(setTrainingError(null))
      dispatch(setActiveQuestionId(questionId))
      const { isAuthenticated, accessToken } = (getState() as RootState).auth
      const service = new TrainingService(isAuthenticated, accessToken)
      // eslint-disable-next-line camelcase
      const rawRequest = { question_id: questionId, persona_id: personaId, trainee_answer: traineeAnswer }
      const result = await service.submitAnswer(rawRequest, dispatch)
      dispatch(setEvaluationResult(result))
      const { evaluationsCount } = (getState() as RootState).training.progress
      dispatch(setProgress({ xp: result.newXpTotal, evaluationsCount: evaluationsCount + 1 }))
      return result
    } catch (error) {
      dispatch(setTrainingError(error instanceof Error ? error.message : 'Evaluation failed'))
      throw error
    } finally {
      dispatch(setEvaluating(false))
    }
  },
)

export const fetchProgress = createAsyncThunk('training/fetchProgress', async (_, { dispatch, getState }) => {
  try {
    const { isAuthenticated, accessToken } = (getState() as RootState).auth
    const service = new TrainingService(isAuthenticated, accessToken)
    const progress = await service.getProgress(dispatch)
    dispatch(setProgress(progress))
  } catch (error) {
    dispatch(setTrainingError(error instanceof Error ? error.message : 'Failed to fetch progress'))
  }
})
