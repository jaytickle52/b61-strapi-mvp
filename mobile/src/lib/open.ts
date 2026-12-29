import * as WebBrowser from 'expo-web-browser'
import { Linking } from 'react-native'

/** Opens a link: web pages in a browser sheet over the app; calls, email and calendars in their own apps. */
export async function open(url: string) {
  try {
    if (/^https?:/i.test(url)) await WebBrowser.openBrowserAsync(url)
    else await Linking.openURL(url)
  } catch {
    // No app on this phone for it (a tablet with no phone, say): nothing useful to do.
  }
}
