'use client'

import { SessionProvider } from 'next-auth/react'
import { AccountWatch } from './AccountWatch'

export default function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  return <SessionProvider><AccountWatch />{children}</SessionProvider>
}
