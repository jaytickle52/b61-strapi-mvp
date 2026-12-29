import { Redirect } from 'expo-router'
import { useSchool } from '@/lib/school'

export default function Start() {
  const { follow } = useSchool()
  return <Redirect href={follow ? '/home' : '/pick'} />
}
