import { useState } from 'react'
import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthFrame from '../../components/common/AuthFrame.jsx'
import { useAuth } from '../../context/auth-context.js'
import { getApiError } from '../../services/api.js'

function Field({ icon: Icon, label, ...props }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-medium text-slate-300">{label}</span>
      <span className="relative block">
        <Icon size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600" />
        <input
          {...props}
          className="h-12 w-full rounded-xl border border-white/[0.09] bg-[#080d12] pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-300/50 focus:ring-4 focus:ring-emerald-300/[0.07]"
        />
      </span>
    </label>
  )
}

export default function LoginPage() {
  const { signIn, sessionError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const user = await signIn({ email: email.trim(), password })
      const returnPath = location.state?.from?.pathname
      navigate(returnPath || (user.role === 'admin' ? '/admin' : '/dashboard'), { replace: true })
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to sign in. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthFrame
      eyebrow="Welcome back"
      title="Sign in to your club"
      description="Your next great prediction is just around the corner."
      notice={
        (error || sessionError) && (
          <p className="mb-5 rounded-xl border border-rose-300/15 bg-rose-300/[0.07] px-4 py-3 text-xs leading-5 text-rose-200" role="alert">
            {error || sessionError}
          </p>
        )
      }
      footer={
        <p className="mt-6 border-t border-white/[0.07] pt-5 text-center text-xs text-slate-500">
          New to Matchday?{' '}
          <Link to="/register" className="font-semibold text-emerald-300 transition hover:text-emerald-200">
            Create an account
          </Link>
        </p>
      }
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        <Field
          icon={Mail}
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <label className="block">
          <span className="mb-2 block text-xs font-medium text-slate-300">Password</span>
          <span className="relative block">
            <LockKeyhole size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600" />
            <input
              className="h-12 w-full rounded-xl border border-white/[0.09] bg-[#080d12] pl-10 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-300/50 focus:ring-4 focus:ring-emerald-300/[0.07]"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button
              className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-slate-500 transition hover:text-white"
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
        </label>
        <button
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-300 px-4 text-sm font-bold text-[#07100c] transition hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          disabled={submitting}
        >
          {submitting && <LoaderCircle size={17} className="animate-spin" />}
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthFrame>
  )
}
