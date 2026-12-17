import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { authConfigurationError, supabase } from './supabase'
import { AuthContext } from './AuthContext'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(Boolean(supabase))
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    if (!supabase) return undefined

    let active = true
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      setAuthError('')
      setLoading(false)
    })

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setAuthError(error.message)
          setSession(null)
        } else {
          setSession(data.session)
        }
        setLoading(false)
      })
      .catch((error) => {
        if (!active) return
        setAuthError(error.message || 'Unable to restore your session.')
        setSession(null)
        setLoading(false)
      })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const requireClient = useCallback(() => {
    if (!supabase) {
      throw new Error(authConfigurationError)
    }
    return supabase
  }, [])

  const signIn = useCallback(
    async (email, password) => {
      const client = requireClient()
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password,
      })
      if (error) throw error
      return data
    },
    [requireClient],
  )

  const signUp = useCallback(
    async (email, password) => {
      const client = requireClient()
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      })
      if (error) throw error
      return data
    },
    [requireClient],
  )

  const signOut = useCallback(async () => {
    const client = requireClient()
    const { error } = await client.auth.signOut()
    if (error) throw error
  }, [requireClient])

  const value = useMemo(
    () => ({
      authError,
      configurationError: authConfigurationError,
      loading,
      session,
      signIn,
      signOut,
      signUp,
      user: session?.user ?? null,
    }),
    [authError, loading, session, signIn, signOut, signUp],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
