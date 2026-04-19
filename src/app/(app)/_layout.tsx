import { useAuth } from '@/hooks'
import React from 'react'
import { View } from 'react-native'
import Footer from '@/components/Footer'
import Header from '@/components/Header'
import { MenuDrawer } from '@/components/menu'
import { Redirect, Slot, usePathname } from 'expo-router'
import RootImageBackground from '@/components/RootImageBackground'
import KeyboardHandler from '@/components/KeyboardHandler'

/**
 * AppLayout Component.
 * This component serves as the main layout for the application.
 * It includes the header, side menu, and main content area.
 */
export const AppLayout = () => {
  // Hook to check authentication status
  const { isAuthenticated, accessToken } = useAuth()
  const pathname = usePathname()
  const isTrainingRoute = pathname.startsWith('/training')

  const showFooter = true

  if (!isAuthenticated || !accessToken) {
    if (!isTrainingRoute) {
      return <Redirect href='/welcome' />
    }
  }

  return (
    <RootImageBackground>
      <MenuDrawer>
        <View className='flex-1'>
          <Header />
          <View className='flex-1 overflow-hidden'>
            <View
              className={
                isTrainingRoute ? 'flex-1 w-full overflow-hidden' : 'flex-grow justify-center items-center self-center'
              }
            >
              <Slot />
              {!isTrainingRoute && showFooter && <Footer />}
              {!isTrainingRoute && <KeyboardHandler />}
            </View>
          </View>
        </View>
      </MenuDrawer>
    </RootImageBackground>
  )
}

export default AppLayout
