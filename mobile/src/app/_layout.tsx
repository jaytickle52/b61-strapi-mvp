import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { SchoolProvider, useSchool } from '@/lib/school'

SplashScreen.preventAutoHideAsync().catch(() => {})

export default function Root() {
  return (
    <SafeAreaProvider>
      <SchoolProvider>
        <Screens />
      </SchoolProvider>
    </SafeAreaProvider>
  )
}

function Screens() {
  const { ready, colors, headingFont } = useSchool()
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {})
  }, [ready])
  if (!ready) return null
  const light = colors.onPrimary === '#ffffff'
  return (
    <>
      <StatusBar style={light ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: colors.onPrimary,
          headerTitleStyle: headingFont ? { fontFamily: headingFont } : { fontWeight: '700' },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="pick" options={{ headerShown: false }} />
        <Stack.Screen name="school/[slug]" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: '' }} />
        <Stack.Screen name="news/[slug]" options={{ title: 'News' }} />
        <Stack.Screen name="event/[slug]" options={{ title: 'Event' }} />
        <Stack.Screen name="person/[id]" options={{ title: 'Directory' }} />
      </Stack>
    </>
  )
}
