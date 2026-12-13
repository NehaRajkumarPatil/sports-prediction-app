import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, Save } from 'lucide-react'
import UserLayout from '../../components/layout/UserLayout.jsx'
import { useAuth } from '../../context/auth-context.js'
import * as authApi from '../../services/auth.js'
import { getApiError } from '../../services/api.js'

export default function ProfilePage() {
  const { user, saveProfile } = useAuth()
  const [profile, setProfile] = useState(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [reload, setReload] = useState(0)

  const loadProfile = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { user: currentProfile } = await authApi.getProfile()
      setProfile(currentProfile)
      setName(currentProfile.name)
      setEmail(currentProfile.email)
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not load your profile.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    Promise.resolve().then(() => loadProfile())
  }, [loadProfile, reload])

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const updatedProfile = await saveProfile({
        name: name.trim(),
        email: email.trim(),
      })
      setProfile(updatedProfile)
      setName(updatedProfile.name)
      setEmail(updatedProfile.email)
      setSuccess('Your profile was updated.')
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not update your profile.'))
    } finally {
      setSaving(false)
    }
  }

  const changed =
    profile && (name.trim() !== profile.name || email.trim() !== profile.email)

  return (
    <UserLayout>
      <section className="mx-auto max-w-3xl">
        <div className="mb-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200">Account</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">Your profile</h1>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Update the name and email address associated with your account.
          </p>
        </div>

        {loading ? (
          <div className="h-72 animate-pulse rounded-2xl border border-white/[0.07] bg-[#0e151d]" />
        ) : error && !profile ? (
          <div className="rounded-2xl border border-rose-200/10 bg-[#0e151d] p-5">
            <p className="text-sm text-rose-100" role="alert">{error}</p>
            <button
              type="button"
              onClick={() => setReload((value) => value + 1)}
              className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-emerald-200"
            >
              <RefreshCw size={14} /> Try again
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-2xl border border-white/[0.07] bg-[#0e151d] p-5 sm:p-7"
          >
            <label className="block">
              <span className="mb-2 block text-xs font-medium text-slate-300">Display name</span>
              <input
                autoComplete="name"
                required
                minLength={1}
                maxLength={100}
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  setSuccess('')
                }}
                className="h-11 w-full rounded-xl border border-white/[0.09] bg-[#080d12] px-3.5 text-sm text-white outline-none focus:border-emerald-300/45"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-medium text-slate-300">Email address</span>
              <input
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setSuccess('')
                }}
                className="h-11 w-full rounded-xl border border-white/[0.09] bg-[#080d12] px-3.5 text-sm text-white outline-none focus:border-emerald-300/45"
              />
              <span className="mt-1.5 block text-[10px] text-slate-600">This address is used to sign in.</span>
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                <p className="text-[10px] text-slate-500">Account role</p>
                <p className="mt-1 text-xs font-medium capitalize text-slate-200">{profile?.role ?? user?.role}</p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                <p className="text-[10px] text-slate-500">Virtual credit balance</p>
                <p className="mt-1 text-xs font-medium text-slate-200">
                  {Number(profile?.virtualCredits ?? user?.virtualCredits ?? 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            {error && <p className="text-xs text-rose-200" role="alert">{error}</p>}
            {success && <p className="text-xs text-emerald-200" role="status">{success}</p>}

            <div className="flex justify-end border-t border-white/[0.06] pt-4">
              <button
                type="submit"
                disabled={!changed || saving}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-300 px-4 text-xs font-bold text-[#07100c] transition hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save size={14} />
                {saving ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          </form>
        )}
      </section>
    </UserLayout>
  )
}
