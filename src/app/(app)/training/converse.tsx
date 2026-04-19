import { AppDispatch, RootState } from '@/store'
import { startConversation, sendTurn } from '@/store/actions/conversationActions'
import { resetConversation } from '@/store/slices/conversationSlice'
import { setEvaluationResult, ERROR_COLOR } from '@/store/slices/trainingSlice'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'
import { useRouter } from 'expo-router'
import { ConversationMessage } from '@/types/trainingTypes'

const MAX_CHARS = 2000
const CHAR_WARNING_THRESHOLD = 1500

const ChatBubble: React.FC<{ message: ConversationMessage; theme: any }> = ({ message, theme }) => {
  const isTrainee = message.role === 'trainee'
  return (
    <View className={`mb-3 max-w-[85%] ${isTrainee ? 'self-end' : 'self-start'}`}>
      <View
        className='rounded-2xl px-4 py-3'
        style={{
          backgroundColor: isTrainee ? theme.buttonPrimaryBackground + '20' : theme.messageBackgroundColor,
          borderWidth: isTrainee ? 0 : 1,
          borderColor: theme.inputBorderColor,
        }}
      >
        <Text className='text-sm leading-5' style={{ color: theme.textColor }}>
          {message.text}
        </Text>
      </View>
      <Text
        className={`text-xs mt-1 ${isTrainee ? 'text-right' : 'text-left'}`}
        style={{ color: theme.buttonSecondaryColor }}
      >
        {isTrainee ? 'You' : 'Persona'}
      </Text>
    </View>
  )
}

const StreamingBubble: React.FC<{ text: string; theme: any }> = ({ text, theme }) => {
  if (!text) return null
  return (
    <View className='mb-3 max-w-[85%] self-start'>
      <View
        className='rounded-2xl px-4 py-3 border'
        style={{
          backgroundColor: theme.messageBackgroundColor,
          borderColor: theme.inputBorderColor,
        }}
      >
        <Text className='text-sm leading-5' style={{ color: theme.textColor }}>
          {text}
          <Text style={{ color: theme.buttonSecondaryColor }}> ▌</Text>
        </Text>
      </View>
    </View>
  )
}

const ConverseScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const router = useRouter()
  const theme = useSelector((state: RootState) => state.theme.theme)
  const { activePersona, activeQuestionId } = useSelector((state: RootState) => state.training)
  const { conversationId, messages, maxTurns, isStreaming, isFinalized, streamingText, evaluationResult, error } =
    useSelector((state: RootState) => state.conversation)

  const [inputText, setInputText] = useState('')
  const [isStarting, setIsStarting] = useState(false)
  const flatListRef = useRef<FlatList>(null)

  // Start conversation on mount
  useEffect(() => {
    if (activePersona && activeQuestionId && !conversationId) {
      setIsStarting(true)
      dispatch(startConversation({ personaId: activePersona.id, questionId: activeQuestionId })).finally(() => {
        setIsStarting(false)
      })
    }
  }, [dispatch, activePersona, activeQuestionId, conversationId])

  // Navigate to results when evaluation is received
  useEffect(() => {
    if (evaluationResult) {
      dispatch(setEvaluationResult(evaluationResult))
      router.push('/training/results')
    }
  }, [evaluationResult, dispatch, router])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      dispatch(resetConversation())
    }
  }, [dispatch])

  const handleSend = useCallback(() => {
    if (!inputText.trim() || isStreaming || isFinalized) return
    dispatch(sendTurn({ traineeText: inputText.trim() }))
    setInputText('')
  }, [dispatch, inputText, isStreaming, isFinalized])

  const handleEndConversation = useCallback(() => {
    if (isStreaming || isFinalized) return
    if (!inputText.trim()) {
      // Send a minimal turn with final=true
      dispatch(sendTurn({ traineeText: '(end conversation)', final: true }))
    } else {
      dispatch(sendTurn({ traineeText: inputText.trim(), final: true }))
      setInputText('')
    }
  }, [dispatch, inputText, isStreaming, isFinalized])

  const handleBack = useCallback(() => {
    if (activePersona && activeQuestionId) {
      router.replace(`/training/${activePersona.id}`)
    } else {
      router.replace('/training')
    }
  }, [router, activePersona, activeQuestionId])

  const traineeTurnCount = messages.filter((m) => m.role === 'trainee').length
  const turnsRemaining = maxTurns - traineeTurnCount

  if (isStarting) {
    return (
      <View className='flex-1 items-center justify-center'>
        <ActivityIndicator size='large' color={theme.buttonPrimaryBackground} />
        <Text className='text-sm mt-3' style={{ color: theme.buttonSecondaryColor }}>
          Starting conversation...
        </Text>
      </View>
    )
  }

  if (!conversationId && !isStarting) {
    return (
      <View className='flex-1 items-center justify-center p-5'>
        <Text style={{ color: theme.textColor }}>Could not start conversation</Text>
        {error && (
          <Text className='text-sm mt-2' style={{ color: ERROR_COLOR }}>
            {error}
          </Text>
        )}
        <Pressable onPress={handleBack} className='mt-4'>
          <Text style={{ color: theme.buttonPrimaryBackground }}>Back to Questions</Text>
        </Pressable>
      </View>
    )
  }

  const renderItem = ({ item }: { item: ConversationMessage }) => <ChatBubble message={item} theme={theme} />

  return (
    <View className='flex-1 w-full' style={{ maxWidth: 800, alignSelf: 'center' }}>
      {/* Header */}
      <View
        className='flex-row items-center justify-between px-5 py-3 border-b'
        style={{ borderBottomColor: theme.inputBorderColor }}
      >
        <View className='flex-1'>
          <Pressable onPress={handleBack}>
            <Text className='text-sm' style={{ color: theme.buttonPrimaryBackground }}>
              ← Back
            </Text>
          </Pressable>
          {activePersona && (
            <Text className='text-base font-semibold mt-1' style={{ color: theme.textColor }}>
              {activePersona.name}
            </Text>
          )}
        </View>
        <View className='items-end'>
          <Text className='text-xs' style={{ color: theme.buttonSecondaryColor }}>
            Turn {traineeTurnCount} of {maxTurns}
          </Text>
          {!isFinalized && turnsRemaining > 0 && (
            <Pressable
              onPress={handleEndConversation}
              disabled={isStreaming}
              className='mt-1 px-3 py-1 rounded-full border'
              style={{
                borderColor: isStreaming ? theme.inputBorderColor : ERROR_COLOR,
                opacity: isStreaming ? 0.5 : 1,
              }}
            >
              <Text
                className='text-xs font-semibold'
                style={{ color: isStreaming ? theme.inputBorderColor : ERROR_COLOR }}
              >
                End Conversation
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderItem}
        keyExtractor={(item, index) => `${index}-${item.role}-${item.turnIndex}`}
        contentContainerStyle={{ padding: 16 }}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        ListFooterComponent={
          <>
            {streamingText ? <StreamingBubble text={streamingText} theme={theme} /> : null}
            {isStreaming && !streamingText ? (
              <View className='self-start mb-3'>
                <ActivityIndicator size='small' color={theme.buttonPrimaryBackground} />
              </View>
            ) : null}
          </>
        }
      />

      {/* Error */}
      {error && (
        <View className='px-5 py-2'>
          <Text className='text-xs' style={{ color: ERROR_COLOR }}>
            {error}
          </Text>
        </View>
      )}

      {/* Input */}
      {!isFinalized && (
        <View
          className='flex-row items-end px-4 py-3 border-t gap-2'
          style={{ borderTopColor: theme.inputBorderColor }}
        >
          <View className='flex-1'>
            <TextInput
              className='rounded-xl px-4 py-3 border text-sm leading-5'
              style={{
                backgroundColor: theme.messageBackgroundColor,
                borderColor: theme.inputBorderColor,
                color: theme.textColor,
                maxHeight: 120,
              }}
              multiline
              placeholder='Type your response...'
              placeholderTextColor={theme.buttonSecondaryColor}
              value={inputText}
              onChangeText={setInputText}
              editable={!isStreaming}
              maxLength={MAX_CHARS}
            />
            {inputText.length >= CHAR_WARNING_THRESHOLD && (
              <Text
                className='text-xs mt-1 text-right'
                style={{ color: inputText.length >= MAX_CHARS ? ERROR_COLOR : theme.buttonSecondaryColor }}
              >
                {inputText.length}/{MAX_CHARS}
              </Text>
            )}
          </View>
          <Pressable
            onPress={handleSend}
            disabled={!inputText.trim() || isStreaming}
            className='rounded-xl px-5 py-3 items-center justify-center'
            style={{
              backgroundColor:
                !inputText.trim() || isStreaming ? theme.inputBorderColor : theme.buttonPrimaryBackground,
            }}
          >
            <Text className='text-sm font-semibold text-white'>Send</Text>
          </Pressable>
        </View>
      )}
    </View>
  )
}

export default ConverseScreen
