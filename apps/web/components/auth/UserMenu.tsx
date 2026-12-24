'use client'

import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'
import type { User } from 'next-auth'
import { useState } from 'react'
import { FORGET_WORK, KEEP_WORK_NOW, listUnsavedFigures, removeAccountCopies } from '@/lib/figures/account-work'
import { DeleteAccountDialog, UnsavedFiguresDialog } from './AccountDialogs'
import { openLoginPage } from './open-login-page'

const ITEM = 'w-full text-left px-4 py-3 text-text-secondary hover:text-text-primary hover:bg-surface transition-colors'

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
      <div className="relative mt-auto">
        <Link
          href="/login"
          className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg bg-accent text-white hover:bg-accent-hover transition-colors shadow-sm"
        >
          <span>Sign In / Register</span>
        </Link>
      </div>
    );
  }

  return <AccountMenu user={session.user} userId={session.user.id!} />
}

function AccountMenu({ user, userId }: { user: User; userId: string }) {
  const [open, setOpen] = useState<'menu' | 'unsaved' | 'delete' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const run = (action: (id: string) => Promise<void>) => {
    setOpen(null)
    setError(null)
    action(userId).catch((err: Error) => setError(err.message))
  }
  const askToSignOut = () => {
    window.dispatchEvent(new Event(KEEP_WORK_NOW))
    if (listUnsavedFigures(userId).length > 0) setOpen('unsaved')
    else signOutNow()
  }
  const signOutNow = () => run(leave)
  const deleteNow = () => run(deleteAccount)

  return (
    <div className="relative mt-auto">
      <button 
        onClick={() => setOpen(open === 'menu' ? null : 'menu')}
        aria-expanded={open === 'menu'}
        className="flex items-center gap-3 px-4 py-2 w-full rounded-md hover:bg-surface text-text-secondary hover:text-text-primary transition-colors"
      >
        {user.image ? (
          <img src={user.image} alt={user.name ?? 'User'} className="w-8 h-8 rounded-full border border-border" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-surface-elevated border border-border flex items-center justify-center font-medium">
            {user.name?.[0] || 'U'}
          </div>
        )}
        <span className="flex-1 text-left truncate">{user.name}</span>
      </button>
      {error && <p role="alert" className="px-4 py-2 text-xs text-red-700">{error}</p>}

      {open === 'menu' && (
        <div className="absolute bottom-full left-0 mb-2 w-full bg-surface-elevated border border-border rounded-md shadow-sm overflow-hidden z-10">
          <button onClick={askToSignOut} className={ITEM}>
            Sign out
          </button>
          <button onClick={() => setOpen('delete')} className={ITEM}>
            Delete account
          </button>
        </div>
      )}
      {open === 'unsaved' && <UnsavedFiguresDialog figures={listUnsavedFigures(userId)} onConfirm={signOutNow} onClose={() => setOpen(null)} />}
      {open === 'delete' && <DeleteAccountDialog onConfirm={deleteNow} onClose={() => setOpen(null)} />}
    </div>
  )
}
