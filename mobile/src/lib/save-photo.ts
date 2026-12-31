import { File, Paths } from 'expo-file-system'
import { Asset, requestPermissionsAsync } from 'expo-media-library'
import { Platform } from 'react-native'
import { open } from './open'
import type { ClassFile } from './types'

export type Saved = 'saved' | 'not-allowed' | 'failed'

/**
 * Puts one class photo in the phone's own photos. The app only ever adds: it can't look through them.
 * Android 11 and up lets any app add a photo, so only older ones and iPhones ask first.
 */
export async function savePhoto(photo: ClassFile): Promise<Saved> {
  if (Platform.OS === 'web') {
    await open(photo.url)
    return 'saved'
  }
  let copy: File | null = null
  try {
    if (Platform.OS === 'ios' || Number(Platform.Version) < 30) {
      const { granted } = await requestPermissionsAsync(true, [])
      if (!granted) return 'not-allowed'
    }
    copy = await File.downloadFileAsync(photo.url, new File(Paths.cache, `class-photo-${photo.id}.jpg`), { idempotent: true })
    await Asset.create(copy.uri)
    return 'saved'
  } catch {
    return 'failed'
  } finally {
    // Photos of children don't stay in the app's own storage.
    try {
      copy?.delete()
    } catch {
      // Already gone.
    }
  }
}
