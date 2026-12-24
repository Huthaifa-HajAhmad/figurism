'use client'

import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'
import type { User } from 'next-auth'
import { useEffect, useState } from 'react'
import { buttonClass } from '@/components/ui/Button'
import { FORGET_WORK, KEEP_WORK_NOW, listUnsavedWork, removeAccountCopies } from '@/lib/figures/account-work'
import { rememberUserId } from '@/lib/storage/current-user'
import { DeleteAccountDialog, UnsavedWorkDialog } from './AccountDialogs'
import { openLoginPage } from './open-login-page'

const ITEM = 'w-full text-left px-4 py-2.5 text-sm text-text-secondary hover:text-text-primary hover:bg-surface transition-colors'

/** Makes an error with a message for the user. */
const failWith = (message: string) => () => { throw new Error(message) }

/** Signs out first: if that fails, the copies in this browser are still there. */
async function leave(userId: string) {
  await signOut({ redirect: false }).catch(failWith('Signing out did not work. You are still signed in. Please try again.'))
  window.dispatchEvent(new Event(FORGET_WORK))
  removeAccountCopies(userId)
  openLoginPage()
}

async function deleteAccount(userId: string) {
  const fail = failWith('Your account could not be deleted. Please try again.')
  const res = await fetch('/api/account', { method: 'DELETE' }).catch(fail)
  if (!res.ok) fail()
  window.dispatchEvent(new Event(FORGET_WORK))
  removeAccountCopies(userId)
  await leave(userId).catch(failWith('Your account was deleted, but signing out did not work. Please try to sign out again.'))
}

export default function UserMenu() {
  const { data: session } = useSession()

  if (!session?.user) {
    return (
      <Link href="/login" className={buttonClass('secondary')}>Sign In / Register</Link>
    );
  }

  return <AccountMenu user={session.user} userId={session.user.id!} />
}

function AccountMenu({ user, userId }: { user: User; userId: string }) {
  const [open, setOpen] = useState<'menu' | 'unsaved' | 'delete' | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Work that is kept from now on belongs to this account, also when the server cannot be asked.
  useEffect(() => rememberUserId(userId), [userId])

  const run = (action: (id: string) => Promise<void>) => {
    setOpen(null)
    setError(null)
    action(userId).catch((err: Error) => setError(err.message))
  }
  const askToSignOut = () => {
    window.dispatchEvent(new Event(KEEP_WORK_NOW))
    if (listUnsavedWork(userId).length > 0) setOpen('unsaved')
    else signOutNow()
  }
  const signOutNow = () => run(leave)
  const deleteNow = () => run(deleteAccount)

  return (
    <div className="relative">
      <button 
        onClick={() => setOpen(open === 'menu' ? null : 'menu')}
        aria-expanded={open === 'menu'}
        className="flex items-center gap-3 px-2 py-1 w-full text-sm rounded-md hover:bg-surface text-text-secondary hover:text-text-primary transition-colors"
      >
        {user.image ? (
          <img src={user.image} alt={user.name ?? 'User'} className="w-8 h-8 rounded-full border border-border" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-surface-elevated border border-border flex items-center justify-center font-medium">
            {user.name?.[0] || 'U'}
          </div>
        )}
        <span className="max-w-40 truncate text-left">{user.name}</span>
      </button>
      {error && <p role="alert" className="absolute right-0 top-full mt-2 w-64 rounded-md border border-border bg-surface-elevated px-4 py-2 text-xs text-error z-10">{error}</p>}

      {open === 'menu' && (
        <div className="absolute right-0 top-full mt-2 w-max min-w-full bg-surface-elevated border border-border rounded-md shadow-sm overflow-hidden z-10">
          <button onClick={askToSignOut} className={ITEM}>
            Sign out
          </button>
          <button onClick={() => setOpen('delete')} className={ITEM}>
            Delete account
          </button>
        </div>
      )}
      {open === 'unsaved' && <UnsavedWorkDialog work={listUnsavedWork(userId)} onConfirm={signOutNow} onClose={() => setOpen(null)} />}
      {open === 'delete' && <DeleteAccountDialog onConfirm={deleteNow} onClose={() => setOpen(null)} />}
    </div>
  )
}
