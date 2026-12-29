import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular'
import { Figtree_400Regular_Italic } from '@expo-google-fonts/figtree/400Regular_Italic'
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium'
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold'
import { Figtree_600SemiBold_Italic } from '@expo-google-fonts/figtree/600SemiBold_Italic'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { SchoolProvider, useSchool } from '@/lib/school'
import { color } from '@/lib/tokens'

SplashScreen.preventAutoHideAsync().catch(() => {})

export default function Root() {
  // If a font can't load, the phone's own stands in.
  const [loaded, failed] = useFonts({ Figtree_400Regular, Figtree_400Regular_Italic, Figtree_500Medium, Figtree_600SemiBold, Figtree_600SemiBold_Italic })
  return (
    <SafeAreaProvider>
      <SchoolProvider>
        <Screens fonts={loaded || Boolean(failed)} />
      </SchoolProvider>
    </SafeAreaProvider>
  )
}

/** Someone with Reduce Motion on gets a cut, not a slide. */
function useReducedMotion() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setOn).catch(() => {})
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setOn)
    return () => sub.remove()
  }, [])
  return on
}

function Screens({ fonts }: { fonts: boolean }) {
  const ready = useSchool().ready && fonts
  const still = useReducedMotion()
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {})
  }, [ready])
  if (!ready) return null
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.white }, ...(still ? { animation: 'none' as const } : {}) }} />
    </>
  )
}
