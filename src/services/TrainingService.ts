import { ApplicationError } from '@/errors'
import {
  EvaluationResult,
  EvaluationResultRaw,
  Persona,
  Question,
  SubmitAnswerRawRequest,
  UserProgress,
} from '@/types/trainingTypes'
import { RefreshTokenResponse } from '@/types'
import { Dispatch, UnknownAction } from 'redux'
import ApiService from './ApiService'
import { resetAuth, refreshTokens } from '@/store/slices/authSlice'
import { fetch } from 'expo/fetch'

class TrainingService {
  accessToken: string | null
  isAuthenticated: boolean
  baseURL: string | undefined
  apiService: ApiService

  constructor(isAuthenticated: boolean, accessToken: string | null) {
    this.isAuthenticated = isAuthenticated
    this.accessToken = accessToken
    this.baseURL = process.env.EXPO_PUBLIC_API_V2_URL
    this.apiService = new ApiService()
  }

  private createHeaders = () => {
    if (!this.isAuthenticated || !this.accessToken) throw new ApplicationError('Authentication token not found')
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.accessToken}`,
    }
  }

  private async fetchWithAuthRetry(url: string, options: RequestInit, dispatch: Dispatch<UnknownAction>) {
    const response = await this.apiService.fetchWithAuthRetry(
      url,
      options,
      () => {
        dispatch(resetAuth())
      },
      (tokens: RefreshTokenResponse) => {
        dispatch(refreshTokens(tokens))
      },
    )
    return response
  }

  private mapPersona(raw: Record<string, unknown>): Persona {
    return {
      id: raw._id as string,
      name: raw.name as string,
      background: raw.background as string,
      difficulty: raw.difficulty as number,
      behavior: raw.behavior as string,
    }
  }

  private mapQuestion(raw: Record<string, unknown>): Question {
    return {
      id: raw._id as string,
      text: raw.text as string,
      topic: raw.topic as string,
      tags: raw.tags as string[],
    }
  }

  private mapEvaluationResult(raw: EvaluationResultRaw): EvaluationResult {
    return {
      scores: raw.scores,
      overall: raw.overall,
      strengths: raw.strengths,
      improvements: raw.improvements,
      modelPointsMissed: raw.model_points_missed,
      retrievedSourcesUsed: raw.retrieved_sources_used,
      xpEarned: raw.xp_earned,
      newXpTotal: raw.new_xp_total,
      personaId: raw.persona_id,
    }
  }

  private ensureBaseURL() {
    if (!this.baseURL) throw new ApplicationError('API base URL is not configured')
  }

  async getPersonas(): Promise<Persona[]> {
    this.ensureBaseURL()
    const response = await fetch(`${this.baseURL}/training/personas`)

    if (!response.ok) {
      throw new ApplicationError('Failed to fetch personas')
    }

    const data = await response.json()
    return (data as Record<string, unknown>[]).map(this.mapPersona)
  }

  async getQuestions(personaId: string): Promise<Question[]> {
    this.ensureBaseURL()
    const response = await fetch(`${this.baseURL}/training/personas/${personaId}/questions`)

    if (!response.ok) {
      throw new ApplicationError('Failed to fetch questions')
    }

    const data = await response.json()
    return (data as Record<string, unknown>[]).map(this.mapQuestion)
  }

  async submitAnswer(request: SubmitAnswerRawRequest, dispatch: Dispatch<UnknownAction>): Promise<EvaluationResult> {
    this.ensureBaseURL()
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (this.isAuthenticated && this.accessToken) {
      headers.Authorization = `Bearer ${this.accessToken}`
    }

    const response = this.isAuthenticated
      ? await this.fetchWithAuthRetry(
          `${this.baseURL}/training/evaluate`,
          { method: 'POST', headers, body: JSON.stringify(request) },
          dispatch,
        )
      : await fetch(`${this.baseURL}/training/evaluate`, {
          method: 'POST',
          headers,
          body: JSON.stringify(request),
        })

    if (!response.ok) {
      let message = 'Evaluation failed'
      try {
        const error = await response.json()
        if ((error as Record<string, string>).detail) {
          message = (error as Record<string, string>).detail
        }
      } catch {
        // Response body not parseable — use default message
      }
      throw new ApplicationError(message)
    }

    const raw = (await response.json()) as EvaluationResultRaw
    return this.mapEvaluationResult(raw)
  }

  async getProgress(dispatch: Dispatch<UnknownAction>): Promise<UserProgress> {
    this.ensureBaseURL()
    const response = await this.fetchWithAuthRetry(
      `${this.baseURL}/training/progress`,
      {
        method: 'GET',
        headers: this.createHeaders(),
      },
      dispatch,
    )

    if (!response.ok) {
      throw new ApplicationError('Failed to fetch progress')
    }

    // eslint-disable-next-line camelcase
    const data = (await response.json()) as { xp: number; evaluations_count: number }
    return { xp: data.xp, evaluationsCount: data.evaluations_count }
  }
}

export default TrainingService
