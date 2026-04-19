import { ApplicationError } from '@/errors'
import {
  NonStreamingTurnRawResponse,
  StartConversationRawResponse,
  TranscriptEvaluationResult,
  TranscriptEvaluationResultRaw,
} from '@/types/trainingTypes'
import { fetch } from 'expo/fetch'

const MAX_TRAINEE_TEXT_LENGTH = 2000

class ConversationService {
  accessToken: string | null
  isAuthenticated: boolean
  baseURL: string | undefined

  constructor(isAuthenticated: boolean, accessToken: string | null) {
    this.isAuthenticated = isAuthenticated
    this.accessToken = accessToken
    this.baseURL = process.env.EXPO_PUBLIC_API_V2_URL
  }

  private ensureBaseURL() {
    if (!this.baseURL) throw new ApplicationError('API base URL is not configured')
  }

  private authHeaders(): Record<string, string> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (this.isAuthenticated && this.accessToken) {
      headers.Authorization = `Bearer ${this.accessToken}`
    }
    return headers
  }

  private mapTranscriptEvaluation(raw: TranscriptEvaluationResultRaw): TranscriptEvaluationResult {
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
      trajectoryNotes: raw.trajectory_notes,
      finalPositionPerModelPoint: raw.final_position_per_model_point,
    }
  }

  async startConversation(
    personaId: string,
    questionId: string,
  ): Promise<{ conversationId: string; openingMessage: string; maxTurns: number }> {
    this.ensureBaseURL()
    const response = await fetch(`${this.baseURL}/training/conversation/start`, {
      method: 'POST',
      headers: this.authHeaders(),
      // eslint-disable-next-line camelcase
      body: JSON.stringify({ persona_id: personaId, question_id: questionId }),
    })

    if (!response.ok) {
      throw new ApplicationError('Failed to start conversation')
    }

    const data = (await response.json()) as StartConversationRawResponse
    return {
      conversationId: data.conversation_id,
      openingMessage: data.opening_message,
      maxTurns: data.max_turns,
    }
  }

  async sendTurn(
    conversationId: string,
    turnIndex: number,
    traineeText: string,
    final: boolean,
    onToken: (text: string) => void,
    onEnd: () => void,
    onEvaluation: (result: TranscriptEvaluationResult) => void,
    onError: (error: string) => void,
  ): Promise<void> {
    this.ensureBaseURL()

    const trimmed = traineeText.slice(0, MAX_TRAINEE_TEXT_LENGTH)

    const response = await fetch(`${this.baseURL}/training/conversation/${conversationId}/turn`, {
      method: 'POST',
      headers: {
        ...this.authHeaders(),
        Accept: 'text/event-stream',
      },
      // eslint-disable-next-line camelcase
      body: JSON.stringify({ turn_index: turnIndex, trainee_text: trimmed, final }),
    })

    if (!response.ok) {
      if (response.status === 409) {
        onError('Turn out of sync — please try again')
        return
      }
      if (response.status === 404) {
        onError('Conversation not found — it may have expired')
        return
      }
      onError('Failed to send message')
      return
    }

    const body = response.body
    if (!body) {
      onError('No response stream received')
      return
    }

    const reader = body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    try {
      const truthy = true
      while (truthy) {
        const { value, done } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        // Keep last incomplete line in buffer
        buffer = lines.pop() || ''

        let currentEvent = ''
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            currentEvent = line.slice(7).trim()
          } else if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (currentEvent === 'message') {
              try {
                const parsed = JSON.parse(data) as { text: string }
                onToken(parsed.text)
              } catch {
                // Non-JSON text delta — use raw
                onToken(data)
              }
            } else if (currentEvent === 'evaluation') {
              try {
                const raw = JSON.parse(data) as TranscriptEvaluationResultRaw
                onEvaluation(this.mapTranscriptEvaluation(raw))
              } catch {
                onError('Failed to parse evaluation result')
              }
            } else if (currentEvent === 'end') {
              onEnd()
            }
            currentEvent = ''
          }
        }
      }
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Stream reading failed')
    }
  }

  async sendTurnNonStreaming(
    conversationId: string,
    turnIndex: number,
    traineeText: string,
    final: boolean,
  ): Promise<{
    personaReply: string
    isFinal: boolean
    evaluation?: TranscriptEvaluationResult
  }> {
    this.ensureBaseURL()

    const trimmed = traineeText.slice(0, MAX_TRAINEE_TEXT_LENGTH)

    const response = await fetch(`${this.baseURL}/training/conversation/${conversationId}/turn?stream=false`, {
      method: 'POST',
      headers: this.authHeaders(),
      // eslint-disable-next-line camelcase
      body: JSON.stringify({ turn_index: turnIndex, trainee_text: trimmed, final }),
    })

    if (!response.ok) {
      if (response.status === 409) {
        throw new ApplicationError('Turn out of sync — please try again')
      }
      if (response.status === 404) {
        throw new ApplicationError('Conversation not found — it may have expired')
      }
      throw new ApplicationError('Failed to send message')
    }

    const data = (await response.json()) as NonStreamingTurnRawResponse
    return {
      personaReply: data.persona_reply,
      isFinal: data.is_final,
      evaluation: data.evaluation ? this.mapTranscriptEvaluation(data.evaluation) : undefined,
    }
  }
}

export default ConversationService
