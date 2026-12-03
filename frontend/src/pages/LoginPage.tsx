import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowRight, Briefcase, CheckCircle2, Sparkles } from 'lucide-react'
import { useAuth } from '../auth/authContext'
import { Button } from '../components/ui/Button'
import { Field, Input } from '../components/ui/Field'
import { getErrorMessage } from '../lib/api'

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .refine((value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), 'Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
})

type FormValues = z.infer<typeof schema>

const DEMO = { email: 'admin@jobtrackr.com', password: 'Admin@12345' }

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null)
    try {
      await login(values.email.trim(), values.password)
      const redirect = searchParams.get('redirect')
      const target =
        redirect && redirect.startsWith('/') && !redirect.startsWith('//')
          ? redirect
          : '/dashboard'
      navigate(target, { replace: true })
    } catch (error) {
      setSubmitError(getErrorMessage(error, 'Invalid email or password.'))
    }
  })

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-slate-950 p-12 lg:flex">
        <div
          className="absolute inset-0 opacity-70"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgba(99,102,241,0.55), transparent 45%), radial-gradient(circle at 80% 70%, rgba(139,92,246,0.45), transparent 50%)',
          }}
          aria-hidden="true"
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 backdrop-blur">
              <Briefcase className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-white">JobTrackr</span>
          </div>

          <h2 className="mt-16 max-w-md text-4xl font-bold leading-tight tracking-tight text-white">
            Every application, interview and offer — in one place.
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-slate-300">
            Track where you applied, what stage you are at, and what to follow up on next.
            No more spreadsheets.
          </p>

          <ul className="mt-10 space-y-3">
            {[
              'Pipeline view from Wishlist to Offer',
              'Full status history for every application',
              'Secure JWT auth with automatic token refresh',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-slate-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-400">
          JobTrackr · ASP.NET Core 9 + React 19
        </p>
      </div>

      {/* Form panel */}
      <div className="flex w-full flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
              <Briefcase className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-slate-900">JobTrackr</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in to pick up where you left off.
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
            <Field label="Email" htmlFor="email" error={errors.email?.message} required>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                invalid={Boolean(errors.email)}
                {...register('email')}
              />
            </Field>

            <Field label="Password" htmlFor="password" error={errors.password?.message} required>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                invalid={Boolean(errors.password)}
                {...register('password')}
              />
            </Field>

            {submitError ? (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700"
              >
                {submitError}
              </div>
            ) : null}

            <Button type="submit" loading={isSubmitting} className="w-full">
              Sign in
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                Seeded demo admin
              </p>
              <button
                type="button"
                onClick={() => {
                  setValue('email', DEMO.email, { shouldValidate: true })
                  setValue('password', DEMO.password, { shouldValidate: true })
                }}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Fill in
              </button>
            </div>
            <p className="mt-1 font-mono text-[11px] text-slate-500">
              {DEMO.email} / {DEMO.password}
            </p>
          </div>

          <p className="mt-6 text-center text-sm text-slate-500">
            New here?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
