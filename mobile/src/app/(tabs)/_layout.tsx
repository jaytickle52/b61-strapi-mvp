import { Redirect, Tabs, useRouter } from 'expo-router'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSchool, useSchoolApi } from '@/lib/school'
import { color, space } from '@/lib/tokens'
import type { ClassesOn } from '@/lib/types'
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
  const { follow, config, colors } = useSchool()
  const classes = useSchoolApi<ClassesOn>('/classes')
  const router = useRouter()
  const insets = useSafeAreaInsets()

  if (!follow) return <Redirect href="/pick" />
  if (!config.data)
    return (
      <View style={{ flex: 1, backgroundColor: color.white, paddingTop: insets.top, justifyContent: 'center' }}>
        {config.problem === 'code' ? (
          <Empty
            icon="key-outline"
            title="Your School’s Code Changed"
            text="Ask the school office for the new one, then enter it here."
            action={<Button main label="Enter a Code" onPress={() => router.replace('/pick')} />}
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
      {/* Only at a school whose teachers post to classes. */}
      <Tabs.Screen name="classes" options={{ ...tab('Classes', 'images', 'images-outline'), ...(classes.data?.on ? {} : { href: null }) }} />
      <Tabs.Screen name="events" options={tab('Calendar', 'calendar', 'calendar-outline')} />
      <Tabs.Screen name="directory" options={tab('Directory', 'people', 'people-outline')} />
      <Tabs.Screen name="more" options={tab('More', 'menu', 'menu-outline')} />
    </Tabs>
  )
}
