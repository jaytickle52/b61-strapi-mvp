import { Redirect, useLocalSearchParams } from 'expo-router'
import { tidyCode } from '@/lib/follow'

/** banner61://school/<code>: a "Get our app" link with the code filled in. The parent still taps Open. */
export default function FromLink() {
  const { code } = useLocalSearchParams<{ code: string }>()
  return <Redirect href={{ pathname: '/pick', params: { code: tidyCode(code ?? '') } }} />
}
