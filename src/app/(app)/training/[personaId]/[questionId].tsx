import { AppDispatch, RootState } from '@/store'
import { fetchQuestions, submitAnswer } from '@/store/actions'
import { ERROR_COLOR } from '@/store/slices/trainingSlice'
import React, { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'
import { useLocalSearchParams, useRouter } from 'expo-router'

const PracticeScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const router = useRouter()
  const { personaId, questionId } = useLocalSearchParams<{ personaId: string; questionId: string }>()
  const theme = useSelector((state: RootState) => state.theme.theme)
  const { questions, activePersona, isEvaluating, isLoadingQuestions, error } = useSelector(
    (state: RootState) => state.training,
  )
  const [answer, setAnswer] = useState('')

  useEffect(() => {
    if (personaId) {
      dispatch(fetchQuestions({ personaId }))
    }
  }, [dispatch, personaId])

  const question = questions.find((q) => q.id === questionId)

  const handleSubmit = useCallback(async () => {
    if (!answer.trim() || !personaId || !questionId) return

    try {
      await dispatch(
        submitAnswer({
          questionId: questionId!,
          personaId: personaId!,
          traineeAnswer: answer.trim(),
        }),
      ).unwrap()
      router.push('/training/results')
    } catch {
      // Error is handled by Redux state
    }
  }, [answer, personaId, questionId, dispatch, router])

  if (isLoadingQuestions) {
    return (
      <View className='flex-1 items-center justify-center'>
        <ActivityIndicator size='large' color={theme.buttonPrimaryBackground} />
      </View>
    )
  }

  if (!question) {
    return (
      <View className='flex-1 items-center justify-center'>
        <Text style={{ color: theme.textColor }}>Question not found</Text>
      </View>
    )
  }

  return (
    <ScrollView className='flex-1 w-full' contentContainerStyle={{ padding: 20, maxWidth: 800, alignSelf: 'center' }}>
      <Pressable onPress={() => router.back()} className='mb-3'>
        <Text className='text-sm' style={{ color: theme.buttonPrimaryBackground }}>
          ← Back to questions
        </Text>
      </Pressable>

      {activePersona && (
        <View
          className='flex-row items-center px-3 py-2 rounded-full mb-4 self-start'
          style={{ backgroundColor: theme.buttonPrimaryBackground + '20' }}
        >
          <Text className='text-xs font-semibold' style={{ color: theme.buttonPrimaryBackground }}>
            Responding to: {activePersona.name}
          </Text>
        </View>
      )}

      <View
        className='rounded-2xl p-5 mb-6 border'
        style={{
          backgroundColor: theme.messageBackgroundColor,
          borderColor: theme.inputBorderColor,
        }}
      >
        <Text className='text-lg leading-7 font-semibold' style={{ color: theme.textColor }}>
          {question.text}
        </Text>
        <View className='mt-3'>
          <View
            className='px-2 py-1 rounded-full self-start'
            style={{ backgroundColor: theme.buttonPrimaryBackground + '20' }}
          >
            <Text className='text-xs' style={{ color: theme.buttonPrimaryBackground }}>
              {question.topic.replace(/_/g, ' ')}
            </Text>
          </View>
        </View>
      </View>

      <Text className='text-sm font-semibold mb-2' style={{ color: theme.textColor }}>
        Your Answer
      </Text>
      <TextInput
        className='rounded-xl p-4 mb-4 border text-base leading-6'
        style={{
          backgroundColor: theme.messageBackgroundColor,
          borderColor: theme.inputBorderColor,
          color: theme.textColor,
          minHeight: 160,
          textAlignVertical: 'top',
        }}
        multiline
        placeholder='Type your response to this question...'
        placeholderTextColor={theme.buttonSecondaryColor}
        value={answer}
        onChangeText={setAnswer}
        editable={!isEvaluating}
      />

      {error && (
        <Text className='text-sm mb-3' style={{ color: ERROR_COLOR }}>
          {error}
        </Text>
      )}

      <Pressable
        onPress={handleSubmit}
        disabled={!answer.trim() || isEvaluating}
        className='rounded-xl py-4 items-center mb-6'
        style={{
          backgroundColor: !answer.trim() || isEvaluating ? theme.inputBorderColor : theme.buttonPrimaryBackground,
        }}
      >
        {isEvaluating ? (
          <View className='flex-row items-center gap-2'>
            <ActivityIndicator size='small' color='#FFFFFF' />
            <Text className='text-base font-semibold text-white'>Evaluating your answer...</Text>
          </View>
        ) : (
          <Text className='text-base font-semibold text-white'>Submit Answer</Text>
        )}
      </Pressable>
    </ScrollView>
  )
}

export default PracticeScreen
