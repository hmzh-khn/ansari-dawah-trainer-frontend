import { AppDispatch, RootState } from '@/store'
import { fetchPersonas, fetchQuestions } from '@/store/actions'
import { ERROR_COLOR, setActiveQuestionId } from '@/store/slices/trainingSlice'
import React, { useEffect, useCallback } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Question } from '@/types/trainingTypes'

const formatTopic = (topic: string): string => {
  return topic
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

const QuestionCard: React.FC<{
  question: Question
  onPress: () => void
  onConverse: () => void
  theme: any
}> = ({ question, onPress, onConverse, theme }) => {
  const topicLabel = formatTopic(question.topic)

  return (
    <View
      className='rounded-2xl p-4 mb-3 border'
      style={{
        backgroundColor: theme.messageBackgroundColor,
        borderColor: theme.inputBorderColor,
      }}
    >
      <Pressable onPress={onPress}>
        <Text className='text-base leading-6 mb-2' style={{ color: theme.textColor }}>
          {question.text}
        </Text>
        <View className='flex-row flex-wrap gap-2 mb-3'>
          <View className='px-2 py-1 rounded-full' style={{ backgroundColor: theme.buttonPrimaryBackground + '20' }}>
            <Text className='text-xs' style={{ color: theme.buttonPrimaryBackground }}>
              {topicLabel}
            </Text>
          </View>
          {question.tags.map((tag) => (
            <View
              key={tag}
              className='px-2 py-1 rounded-full'
              style={{ backgroundColor: theme.inputBorderColor + '40' }}
            >
              <Text className='text-xs' style={{ color: theme.buttonSecondaryColor }}>
                {tag}
              </Text>
            </View>
          ))}
        </View>
      </Pressable>
      <View className='flex-row gap-2'>
        <Pressable
          onPress={onPress}
          className='flex-1 rounded-lg py-2 items-center border'
          style={{ borderColor: theme.buttonPrimaryBackground }}
        >
          <Text className='text-xs font-semibold' style={{ color: theme.buttonPrimaryBackground }}>
            Practice
          </Text>
        </Pressable>
        <Pressable
          onPress={onConverse}
          className='flex-1 rounded-lg py-2 items-center'
          style={{ backgroundColor: theme.buttonPrimaryBackground }}
        >
          <Text className='text-xs font-semibold text-white'>Converse</Text>
        </Pressable>
      </View>
    </View>
  )
}

const QuestionBrowser: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const router = useRouter()
  const { personaId } = useLocalSearchParams<{ personaId: string }>()
  const theme = useSelector((state: RootState) => state.theme.theme)
  const { personas, questions, activePersona, isLoadingQuestions, error } = useSelector(
    (state: RootState) => state.training,
  )

  useEffect(() => {
    if (personas.length === 0) {
      dispatch(fetchPersonas())
    }
  }, [dispatch, personas.length])

  useEffect(() => {
    if (personaId) {
      dispatch(fetchQuestions({ personaId }))
    }
  }, [dispatch, personaId])

  const handleQuestionPress = useCallback(
    (question: Question) => {
      router.push(`/training/${personaId}/${question.id}`)
    },
    [router, personaId],
  )

  const handleConversePress = useCallback(
    (question: Question) => {
      dispatch(setActiveQuestionId(question.id))
      router.push('/training/converse')
    },
    [dispatch, router],
  )

  if (isLoadingQuestions) {
    return (
      <View className='flex-1 items-center justify-center'>
        <ActivityIndicator size='large' color={theme.buttonPrimaryBackground} />
      </View>
    )
  }

  return (
    <ScrollView className='flex-1 w-full' contentContainerStyle={{ padding: 20, maxWidth: 800, alignSelf: 'center' }}>
      <View className='mb-6'>
        <Pressable onPress={() => router.replace('/training')} className='mb-3'>
          <Text className='text-sm' style={{ color: theme.buttonPrimaryBackground }}>
            ← Back to personas
          </Text>
        </Pressable>
        {activePersona && (
          <>
            <Text className='text-2xl font-bold mb-1' style={{ color: theme.textColor }}>
              {activePersona.name}
            </Text>
            <Text className='text-sm leading-5' style={{ color: theme.buttonSecondaryColor }}>
              {activePersona.behavior}
            </Text>
          </>
        )}
      </View>

      {error && (
        <Text className='text-sm mb-4' style={{ color: ERROR_COLOR }}>
          {error}
        </Text>
      )}

      <Text className='text-sm font-semibold mb-3' style={{ color: theme.textColor }}>
        {questions.length} {questions.length === 1 ? 'Question' : 'Questions'}
      </Text>

      {questions.map((question) => (
        <QuestionCard
          key={question.id}
          question={question}
          onPress={() => handleQuestionPress(question)}
          onConverse={() => handleConversePress(question)}
          theme={theme}
        />
      ))}
    </ScrollView>
  )
}

export default QuestionBrowser
