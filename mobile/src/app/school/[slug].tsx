import { Redirect, useLocalSearchParams } from 'expo-router'
import { useEffect } from 'react'
import { useSchool } from '@/lib/school'

/** banner61://school/<slug>: a "Get our app" link that picks the school for the parent. */
export default function FromLink() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const school = useSchool()
  const { choose } = school
  useEffect(() => {
    if (slug) choose(slug)
  }, [slug, choose])
  if (!slug) return <Redirect href="/pick" />
  return school.slug === slug ? <Redirect href="/home" /> : null
}
