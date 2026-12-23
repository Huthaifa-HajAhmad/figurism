'use client'

import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'
import { useState } from 'react'

export default function UserMenu() {
  const { data: session } = useSession()
  const [isOpen, setIsOpen] = useState(false)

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

  return (
    <div className="relative mt-auto">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 px-4 py-2 w-full rounded-md hover:bg-surface text-text-secondary hover:text-text-primary transition-colors"
      >
        {session.user.image ? (
          <img src={session.user.image} alt={session.user.name ?? 'User'} className="w-8 h-8 rounded-full border border-border" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-surface-elevated border border-border flex items-center justify-center font-medium">
            {session.user.name?.[0] || 'U'}
          </div>
        )}
        <span className="flex-1 text-left truncate">{session.user.name}</span>
      </button>

      {isOpen && (
        <div className="absolute bottom-full left-0 mb-2 w-full bg-surface-elevated border border-border rounded-md shadow-sm overflow-hidden z-10">
          <button 
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="w-full text-left px-4 py-3 text-text-secondary hover:text-text-primary hover:bg-surface transition-colors"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
