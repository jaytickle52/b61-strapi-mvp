import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants, { ExecutionEnvironment } from 'expo-constants'
import { Platform } from 'react-native'
import { API, refreshAll } from './api'

/*
 * Urgent alerts from the school (payload/src/app-api/push.ts sends them).
 *
 * Works only in a build tied to Banner 61's Expo project (extra.eas.projectId
 * in app.json), never in Expo Go or a browser. Until then `canAlert` is false
 * and the app doesn't mention alerts. The library is loaded only when needed:
 * importing it in Expo Go on Android is an error.
 */
const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId
export const canAlert = Platform.OS !== 'web' && Boolean(projectId) && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient

const lib = () => require('expo-notifications') as typeof import('expo-notifications')

/** The address the school's site has for this phone, so it can be removed even once notifications are blocked. */
const TOKEN = 'alerts-token'

export type AlertResult = 'on' | 'blocked' | 'failed'

/** This phone's address for alerts. `ask` shows the phone's own question, which iPhone allows once. */
async function address(ask: boolean): Promise<string | 'blocked'> {
  const n = lib()
  // Android shows its question only once a channel exists. The name is what shows in the phone's settings.
  if (Platform.OS === 'android') await n.setNotificationChannelAsync('alerts', { name: 'Urgent school alerts', importance: n.AndroidImportance.MAX })
  let allowed = (await n.getPermissionsAsync()).granted
  if (!allowed && ask) allowed = (await n.requestPermissionsAsync()).granted
  return allowed ? (await n.getExpoPushTokenAsync({ projectId })).data : 'blocked'
}

const device = (method: 'POST' | 'DELETE', body: object, code?: string) =>
  fetch(`${API}/device`, { method, headers: { 'Content-Type': 'application/json', ...(code ? { Authorization: `School ${code}` } : {}) }, body: JSON.stringify(body) })

/** Signs this phone up, or tells the school's site its new grades. */
export async function alertsOn(code: string, grades: string[], ask: boolean): Promise<AlertResult> {
  if (!canAlert) return 'failed'
  try {
    const token = await address(ask)
    if (token === 'blocked') return 'blocked'
    if (!(await device('POST', { token, platform: Platform.OS, grades }, code)).ok) return 'failed'
    await AsyncStorage.setItem(TOKEN, token).catch(() => {})
    return 'on'
  } catch {
    return 'failed'
  }
}

/** True once the school's site has dropped this phone. */
export async function alertsOff(): Promise<boolean> {
  if (!canAlert) return true
  try {
    const token = await AsyncStorage.getItem(TOKEN)
    if (token && !(await device('DELETE', { token })).ok) return false
    await AsyncStorage.removeItem(TOKEN).catch(() => {})
    return true
  } catch {
    return false
  }
}

/** Shows alerts while the app is open too, and calls back when one is tapped. */
export function watchAlerts(onOpen: () => void): () => void {
  if (!canAlert) return () => {}
  const n = lib()
  n.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) })
  const opened = () => {
    refreshAll()
    onOpen()
  }
  if (n.getLastNotificationResponse()) {
    n.clearLastNotificationResponse()
    opened()
  }
  const subs = [n.addNotificationReceivedListener(refreshAll), n.addNotificationResponseReceivedListener(opened)]
  return () => subs.forEach((s) => s.remove())
}
