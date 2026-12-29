import { Redirect, Tabs, useRouter } from 'expo-router'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSchool } from '@/lib/school'
import { color, space } from '@/lib/tokens'
import { Button, Empty, Icon, Type, Waiting, type IconName } from '@/ui/kit'

/** The current tab changes three ways: filled icon, school color, heavier label. */
const tab = (title: string, on: IconName, off: IconName) => ({
  title,
  tabBarIcon: ({ focused, color: ink }: { focused: boolean; color: any }) => <Icon name={focused ? on : off} size={24} color={ink} />,
  tabBarLabel: ({ focused, color: ink }: { focused: boolean; color: any }) => (
    <Type as="caption" maxFontSizeMultiplier={1.2} style={[{ color: ink }, focused && { fontFamily: 'Figtree_600SemiBold' }]}>{title}</Type>
  ),
})

export default function TabLayout() {
  const { slug, config, colors, choose } = useSchool()
  const router = useRouter()
  const insets = useSafeAreaInsets()

  if (!slug) return <Redirect href="/pick" />
  if (!config.data)
    return (
      <View style={{ flex: 1, backgroundColor: color.white, paddingTop: insets.top, justifyContent: 'center' }}>
        {config.problem === 'missing' ? (
          <Empty
            title="This School Isn’t in the App"
            text="It may have been taken out, or the link may be wrong."
            action={
              <Button
                main
                label="Choose a School"
                onPress={async () => {
                  await choose(null)
                  router.replace('/pick')
                }}
              />
            }
          />
        ) : (
          <Waiting on={config} />
        )}
      </View>
    )

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.school,
        tabBarInactiveTintColor: color.muted,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: { height: space.tabBar + insets.bottom, paddingBottom: insets.bottom, paddingTop: 0, backgroundColor: color.white, borderTopWidth: 1, borderTopColor: color.line, elevation: 0 },
        tabBarItemStyle: { height: space.tabBar - 1, paddingVertical: 6, justifyContent: 'center' },
        sceneStyle: { backgroundColor: color.white },
      }}
    >
      <Tabs.Screen name="home" options={tab('Home', 'home', 'home-outline')} />
      <Tabs.Screen name="events" options={tab('Events', 'calendar', 'calendar-outline')} />
      <Tabs.Screen name="directory" options={tab('Directory', 'people', 'people-outline')} />
      <Tabs.Screen name="more" options={tab('More', 'menu', 'menu-outline')} />
    </Tabs>
  )
}
