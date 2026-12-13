import { useCallback, useEffect, useMemo, useState } from 'react'
import { getApiError, TOKEN_KEY } from '../services/api.js'
import * as authApi from '../services/auth.js'
import { AuthContext } from './auth-context.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isReady, setIsReady] = useState(false)
  const [sessionError, setSessionError] = useState('')

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => {
        const token = window.sessionStorage.getItem(TOKEN_KEY)
        return token ? authApi.getProfile() : null
      })
      .then((session) => {
        if (active && session) setUser(session.user)
      })
      .catch((error) => {
        if (error.response?.status === 401) {
          window.sessionStorage.removeItem(TOKEN_KEY)
          return
        }
        if (active) setSessionError(getApiError(error, 'Could not restore your session.'))
      })
      .finally(() => {
        if (active) setIsReady(true)
      })
    return () => {
      active = false
    }
  }, [])

  const acceptSession = useCallback((session) => {
    window.sessionStorage.setItem(TOKEN_KEY, session.accessToken)
    setUser(session.user)
    setSessionError('')
  }, [])

  const signIn = useCallback(
    async (credentials) => {
      const session = await authApi.login(credentials)
      acceptSession(session)
      return session.user
    },
    [acceptSession],
  )

  const signUp = useCallback(
    async (details) => {
      const session = await authApi.register(details)
      acceptSession(session)
      return session.user
    },
    [acceptSession],
  )

  const refreshProfile = useCallback(async () => {
    const { user: profile } = await authApi.getProfile()
    setUser(profile)
    return profile
  }, [])

  const saveProfile = useCallback(async (profile) => {
    const { user: updatedProfile } = await authApi.updateProfile(profile)
    setUser(updatedProfile)
    return updatedProfile
  }, [])

  const signOut = useCallback(() => {
    window.sessionStorage.removeItem(TOKEN_KEY)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isReady,
      sessionError,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      saveProfile,
    }),
    [user, isReady, sessionError, signIn, signUp, signOut, refreshProfile, saveProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
