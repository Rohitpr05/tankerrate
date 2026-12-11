import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { backend } from './backend'

export interface User {
  id: string
  email?: string
}

interface Auth {
  user: User | null
  status: 'checking' | 'ready'
  refresh: () => Promise<void>
  signOut: () => Promise<boolean>
}

const Context = createContext<Auth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<Auth['status']>('checking')

  const refresh = useCallback(async () => {
    try {
      const { data } = await backend().auth.getSession()
      setUser((data?.session?.user as User | undefined) ?? null)
    } catch (e) {
      console.error(e)
      setUser(null)
    }
    setStatus('ready')
  }, [])

  const signOut = useCallback(async () => {
    const { error } = await backend().auth.signOut()
    await refresh()
    return !error
  }, [refresh])

  useEffect(() => void refresh(), [refresh])
  return <Context.Provider value={{ user, status, refresh, signOut }}>{children}</Context.Provider>
}

export const useAuth = () => useContext(Context)!
