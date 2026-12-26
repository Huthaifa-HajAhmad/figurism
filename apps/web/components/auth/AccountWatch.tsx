'use client'

import { useSession } from 'next-auth/react'
import { useEffect } from 'react'
import { forgetAccount, KEEP_WORK_NOW, stopWork } from '@/lib/figures/account-work'
import { ACCOUNT_CHANGED, getPageAccount, isSavingStopped, isUserUnknown, rememberUserId } from '@/lib/storage/current-user'
import { openLoginPage, reloadPage } from './open-login-page'
import { onSignOut } from './sign-out-channel'

/** Another person signed in, but nobody signed out. The last change stays in this browser for its owner. */
function startAgain() {
  if (isSavingStopped()) return
  window.dispatchEvent(new Event(KEEP_WORK_NOW))
  stopWork()
  reloadPage()
}

/**
 * A page that does not know its user can show the work of this one, so it stops too. The last change is not stored:
 * the other tab already removed the copies that name the owner, and the work would then stay here as the work of a guest.
 */
async function followSignOut(userId: string) {
  if (isSavingStopped() || (userId !== getPageAccount() && !isUserUnknown())) return
  await forgetAccount(userId)
  openLoginPage()
}

/** After "Back", a browser can show a page as it was in memory, also when its user signed out in the meantime. */
function checkRestoredPage({ persisted }: PageTransitionEvent) {
  if (persisted && getPageAccount()) reloadPage()
}

/**
 * Tells the page whose work it holds, also when the server cannot be asked later. NextAuth looks at the session again
 * when the user comes back to a tab. The page loads again when it still shows the work of another person.
 */
export function AccountWatch() {
  const { data: session } = useSession()
  const userId = session?.user?.id

  useEffect(() => {
    window.addEventListener(ACCOUNT_CHANGED, startAgain)
    window.addEventListener('pageshow', checkRestoredPage)
    const stopListening = onSignOut(followSignOut)
    return () => {
      window.removeEventListener(ACCOUNT_CHANGED, startAgain)
      window.removeEventListener('pageshow', checkRestoredPage)
      stopListening()
    }
  }, [])

  // It comes after the effect above, so that the page already listens.
  useEffect(() => { if (userId) rememberUserId(userId) }, [userId])

  return null
}
