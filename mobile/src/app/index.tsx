import { Redirect } from 'expo-router'
import { useSchool } from '@/lib/school'

export default function Start() {
  const { slug } = useSchool()
  return <Redirect href={slug ? '/home' : '/pick'} />
}
