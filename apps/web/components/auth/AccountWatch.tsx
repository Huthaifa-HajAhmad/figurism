'use client'

import { useSession } from 'next-auth/react'
import { useEffect } from 'react'
import { FORGET_WORK } from '@/lib/figures/account-work'
import { getPageAccount, rememberUserId } from '@/lib/storage/current-user'
import { reloadPage } from './open-login-page'

/**
 * Tells the page whose work it holds, also when the server cannot be asked later. NextAuth looks at the session again
 * when the user comes back to a tab. When another person signed in elsewhere, this page still shows the work of the
 * person before, so it stops saving and loads again.
 */
export function AccountWatch() {
  const { data: session } = useSession()
  const userId = session?.user?.id

  useEffect(() => {
    if (!userId) return
    const before = getPageAccount()
    rememberUserId(userId)
    if (!before || before === userId) return
    window.dispatchEvent(new Event(FORGET_WORK))
    reloadPage()
  }, [userId])

  return null
}
