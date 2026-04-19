import { useAuth } from '@/hooks'
import { AppDispatch, RootState } from '@/store'
import { fetchPersonas, fetchProgress } from '@/store/actions'
import { ERROR_COLOR, INTRODUCTORY_MAX_DIFFICULTY, XP_BAR_MAX } from '@/store/slices/trainingSlice'
import React, { useCallback, useEffect } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'
import { useRouter } from 'expo-router'
import { Persona } from '@/types/trainingTypes'

const PersonaCard: React.FC<{ persona: Persona; onPress: () => void; theme: any }> = ({ persona, onPress, theme }) => {
  const hasQuestions = persona.difficulty <= INTRODUCTORY_MAX_DIFFICULTY // Advanced personas (difficulty 2) are TODO

  return (
    <Pressable
      onPress={hasQuestions ? onPress : undefined}
      className={`rounded-2xl p-5 mb-4 border ${hasQuestions ? '' : 'opacity-50'}`}
      style={{
        backgroundColor: theme.messageBackgroundColor,
        borderColor: theme.inputBorderColor,
      }}
    >
      <View className='flex-row items-center justify-between mb-2'>
        <Text className='text-lg font-bold' style={{ color: theme.textColor }}>
          {persona.name}
        </Text>
        <View
          className='px-3 py-1 rounded-full'
          style={{
            backgroundColor:
              persona.difficulty <= INTRODUCTORY_MAX_DIFFICULTY ? theme.buttonPrimaryBackground : '#F29B00',
          }}
        >
          <Text className='text-xs font-semibold text-white'>
            {persona.difficulty <= INTRODUCTORY_MAX_DIFFICULTY ? 'Introductory' : 'Advanced'}
          </Text>
        </View>
      </View>
      <Text className='text-sm mb-2 capitalize' style={{ color: theme.buttonSecondaryColor }}>
        {persona.background}
      </Text>
      <Text className='text-sm leading-5' style={{ color: theme.textColor }} numberOfLines={2}>
        {persona.behavior}
      </Text>
      {!hasQuestions && (
        <Text className='text-xs mt-2 italic' style={{ color: theme.buttonSecondaryColor }}>
          Coming Soon
        </Text>
      )}
    </Pressable>
  )
}

const XpBar: React.FC<{ xp: number; theme: any }> = ({ xp, theme }) => {
  return (
    <View className='mb-6 px-1'>
      <View className='flex-row items-center justify-between mb-2'>
        <Text className='text-sm font-semibold' style={{ color: theme.textColor }}>
          Your Progress
        </Text>
        <Text className='text-sm font-bold' style={{ color: theme.buttonPrimaryBackground }}>
          {xp} XP
        </Text>
      </View>
      <View className='h-3 rounded-full overflow-hidden' style={{ backgroundColor: theme.inputBorderColor }}>
        <View
          className='h-full rounded-full'
          style={{
            width: `${Math.min((xp / XP_BAR_MAX) * 100, 100)}%`,
            backgroundColor: theme.buttonPrimaryBackground,
          }}
        />
      </View>
    </View>
  )
}

const PersonaSelector: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const theme = useSelector((state: RootState) => state.theme.theme)
  const { personas, progress, isLoadingPersonas, error } = useSelector((state: RootState) => state.training)

  useEffect(() => {
    dispatch(fetchPersonas())
    if (isAuthenticated) {
      dispatch(fetchProgress())
    }
  }, [dispatch, isAuthenticated])

  const handlePersonaPress = useCallback(
    (persona: Persona) => {
      router.push(`/training/${persona.id}`)
    },
    [router],
  )

  if (isLoadingPersonas) {
    return (
      <View className='flex-1 items-center justify-center'>
        <ActivityIndicator size='large' color={theme.buttonPrimaryBackground} />
      </View>
    )
  }

  return (
    <ScrollView className='flex-1 w-full' contentContainerStyle={{ padding: 20, maxWidth: 800, alignSelf: 'center' }}>
      <Text className='text-2xl font-bold mb-2' style={{ color: theme.textColor }}>
        Practice Mode
      </Text>
      <Text className='text-sm mb-6' style={{ color: theme.buttonSecondaryColor }}>
        Select a persona to practice your dawah skills
      </Text>

      {isAuthenticated && <XpBar xp={progress.xp} theme={theme} />}

      {error && (
        <Text className='text-sm mb-4' style={{ color: ERROR_COLOR }}>
          {error}
        </Text>
      )}

      {personas.map((persona) => (
        <PersonaCard key={persona.id} persona={persona} onPress={() => handlePersonaPress(persona)} theme={theme} />
      ))}
    </ScrollView>
  )
}

export default PersonaSelector
