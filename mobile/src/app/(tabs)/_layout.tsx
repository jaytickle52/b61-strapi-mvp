import { Redirect, Tabs, useRouter } from 'expo-router'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSchool } from '@/lib/school'
import { Button, Empty, Icon, styles, waiting, type IconName } from '@/ui/kit'

const icon = (on: IconName, off: IconName) => {
  const TabIcon = ({ focused, color }: { focused: boolean; color: any }) => <Icon name={focused ? on : off} size={24} color={color} />
  return TabIcon
}

export default function TabLayout() {
  const { slug, config, colors, headingFont, choose } = useSchool()
  const router = useRouter()
  const insets = useSafeAreaInsets()

  if (!slug) return <Redirect href="/pick" />
  if (!config.data)
    return (
      <View style={[styles.fill, { backgroundColor: colors.background, paddingTop: insets.top, justifyContent: 'center' }]}>
        {config.problem === 'missing' ? (
          <Empty
            title="This school isn't in the app"
            text="It may have been taken out, or the link may be wrong."
            action={
              <Button
                label="Choose a school"
                onPress={async () => {
                  await choose(null)
                  router.replace('/pick')
                }}
              />
            }
          />
        ) : (
          waiting(config)
        )}
      </View>
    )

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.onPrimary,
        headerTitleStyle: headingFont ? { fontFamily: headingFont } : { fontWeight: '700' },
        headerShadowVisible: false,
        tabBarActiveTintColor: colors.link,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.line },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', headerShown: false, tabBarIcon: icon('home', 'home-outline') }} />
      <Tabs.Screen name="events" options={{ title: 'Events', tabBarIcon: icon('calendar', 'calendar-outline') }} />
      <Tabs.Screen name="directory" options={{ title: 'Directory', tabBarIcon: icon('people', 'people-outline') }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: icon('menu', 'menu-outline') }} />
    </Tabs>
  )
}
