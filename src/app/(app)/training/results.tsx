import { AppDispatch, RootState } from '@/store'
import { setEvaluationResult } from '@/store/slices/trainingSlice'
import React, { useCallback, useEffect } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'
import { useRouter } from 'expo-router'
import { EvaluationScores, TranscriptEvaluationResult } from '@/types/trainingTypes'

const SCORE_LABELS: Record<keyof EvaluationScores, string> = {
  accuracy: 'Accuracy',
  citation: 'Citation',
  clarity: 'Clarity',
  tone: 'Tone & Empathy',
}

const scoreColor = (score: number): string => {
  if (score >= 4) return '#10B981'
  if (score >= 3) return '#F59E0B'
  return '#EF4444'
}

const ScoreBar: React.FC<{ label: string; score: number; theme: any }> = ({ label, score, theme }) => {
  const color = scoreColor(score)
  return (
    <View className='mb-3'>
      <View className='flex-row items-center justify-between mb-1'>
        <Text className='text-sm' style={{ color: theme.textColor }}>
          {label}
        </Text>
        <Text className='text-sm font-bold' style={{ color }}>
          {score}/5
        </Text>
      </View>
      <View className='h-2 rounded-full overflow-hidden' style={{ backgroundColor: theme.inputBorderColor }}>
        <View className='h-full rounded-full' style={{ width: `${(score / 5) * 100}%`, backgroundColor: color }} />
      </View>
    </View>
  )
}

const FeedbackSection: React.FC<{ title: string; items: string[]; color: string; theme: any }> = ({
  title,
  items,
  color,
  theme,
}) => {
  if (items.length === 0) return null

  return (
    <View className='mb-5'>
      <Text className='text-base font-semibold mb-2' style={{ color: theme.textColor }}>
        {title}
      </Text>
      {items.map((item, index) => (
        <View
          key={`${index}-${item}`}
          className='rounded-xl p-3 mb-2 border-l-4'
          style={{
            backgroundColor: color + '10',
            borderLeftColor: color,
          }}
        >
          <Text className='text-sm leading-5' style={{ color: theme.textColor }}>
            {item}
          </Text>
        </View>
      ))}
    </View>
  )
}

const ResultsScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const router = useRouter()
  const theme = useSelector((state: RootState) => state.theme.theme)
  const { evaluationResult, activePersona, activeQuestionId } = useSelector((state: RootState) => state.training)

  useEffect(() => {
    return () => {
      dispatch(setEvaluationResult(null))
    }
  }, [dispatch])

  const handleTryAgain = useCallback(() => {
    if (activePersona && activeQuestionId) {
      router.replace(`/training/${activePersona.id}/${activeQuestionId}`)
    } else {
      router.back()
    }
  }, [router, activePersona, activeQuestionId])

  const handleNextQuestion = useCallback(() => {
    if (activePersona) {
      router.push(`/training/${activePersona.id}`)
    } else {
      router.push('/training')
    }
  }, [router, activePersona])

  if (!evaluationResult) {
    return (
      <View className='flex-1 items-center justify-center'>
        <Text style={{ color: theme.textColor }}>No evaluation results found</Text>
        <Pressable onPress={() => router.push('/training')} className='mt-4'>
          <Text style={{ color: theme.buttonPrimaryBackground }}>Back to Practice</Text>
        </Pressable>
      </View>
    )
  }

  const { scores, overall, strengths, improvements, modelPointsMissed, retrievedSourcesUsed, xpEarned } =
    evaluationResult

  return (
    <ScrollView className='flex-1 w-full' contentContainerStyle={{ padding: 20, maxWidth: 800, alignSelf: 'center' }}>
      {/* XP Banner */}
      <View className='rounded-2xl p-5 mb-6 items-center' style={{ backgroundColor: theme.buttonPrimaryBackground }}>
        <Text className='text-3xl font-bold text-white'>+{xpEarned} XP</Text>
        <Text className='text-sm text-white mt-1 opacity-80'>Overall Score: {overall}/5</Text>
      </View>

      {/* Score Bars */}
      <View
        className='rounded-2xl p-4 mb-6 border'
        style={{
          backgroundColor: theme.messageBackgroundColor,
          borderColor: theme.inputBorderColor,
        }}
      >
        <Text className='text-base font-semibold mb-3' style={{ color: theme.textColor }}>
          Scores
        </Text>
        {(Object.keys(SCORE_LABELS) as (keyof EvaluationScores)[]).map((key) => (
          <ScoreBar key={key} label={SCORE_LABELS[key]} score={scores[key]} theme={theme} />
        ))}
      </View>

      {/* Feedback Sections */}
      <FeedbackSection title='Strengths' items={strengths} color='#10B981' theme={theme} />
      <FeedbackSection title='Areas for Improvement' items={improvements} color='#F59E0B' theme={theme} />
      <FeedbackSection title='Key Points You Missed' items={modelPointsMissed} color='#EF4444' theme={theme} />

      {/* Retrieved Sources */}
      {retrievedSourcesUsed.length > 0 && (
        <View className='mb-6'>
          <Text className='text-base font-semibold mb-2' style={{ color: theme.textColor }}>
            Sources Referenced
          </Text>
          <View
            className='rounded-xl p-4 border'
            style={{
              backgroundColor: theme.messageBackgroundColor,
              borderColor: theme.inputBorderColor,
            }}
          >
            {retrievedSourcesUsed.map((source, index) => (
              <Text key={`${index}-${source}`} className='text-sm leading-5 mb-1' style={{ color: theme.textColor }}>
                {'\u2022'} {source}
              </Text>
            ))}
          </View>
        </View>
      )}

      {/* Transcript Evaluation: Trajectory Notes */}
      {(evaluationResult as TranscriptEvaluationResult).trajectoryNotes && (
        <View className='mb-6'>
          <Text className='text-base font-semibold mb-2' style={{ color: theme.textColor }}>
            Conversation Trajectory
          </Text>
          <View
            className='rounded-xl p-4 border'
            style={{
              backgroundColor: theme.messageBackgroundColor,
              borderColor: theme.inputBorderColor,
            }}
          >
            <Text className='text-sm leading-5' style={{ color: theme.textColor }}>
              {(evaluationResult as TranscriptEvaluationResult).trajectoryNotes}
            </Text>
          </View>
        </View>
      )}

      {/* Transcript Evaluation: Final Position Per Model Point */}
      {(evaluationResult as TranscriptEvaluationResult).finalPositionPerModelPoint &&
        Object.keys((evaluationResult as TranscriptEvaluationResult).finalPositionPerModelPoint).length > 0 && (
          <View className='mb-6'>
            <Text className='text-base font-semibold mb-2' style={{ color: theme.textColor }}>
              Your Final Position
            </Text>
            {Object.entries((evaluationResult as TranscriptEvaluationResult).finalPositionPerModelPoint).map(
              ([point, position], index) => (
                <View
                  key={`${index}-${point}`}
                  className='rounded-xl p-3 mb-2 border'
                  style={{
                    backgroundColor: theme.messageBackgroundColor,
                    borderColor: theme.inputBorderColor,
                  }}
                >
                  <Text className='text-xs font-semibold mb-1' style={{ color: theme.buttonPrimaryBackground }}>
                    {point}
                  </Text>
                  <Text className='text-sm leading-5' style={{ color: theme.textColor }}>
                    {position}
                  </Text>
                </View>
              ),
            )}
          </View>
        )}

      {/* Action Buttons */}
      <View className='flex-row gap-3 mb-8'>
        <Pressable
          onPress={handleTryAgain}
          className='flex-1 rounded-xl py-3 items-center border'
          style={{ borderColor: theme.buttonPrimaryBackground }}
        >
          <Text className='text-sm font-semibold' style={{ color: theme.buttonPrimaryBackground }}>
            Try Again
          </Text>
        </Pressable>
        <Pressable
          onPress={handleNextQuestion}
          className='flex-1 rounded-xl py-3 items-center'
          style={{ backgroundColor: theme.buttonPrimaryBackground }}
        >
          <Text className='text-sm font-semibold text-white'>Next Question</Text>
        </Pressable>
      </View>
    </ScrollView>
  )
}

export default ResultsScreen
