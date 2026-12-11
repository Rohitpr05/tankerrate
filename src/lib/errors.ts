interface ErrorLike {
  code?: string
  message?: string
  status?: number
}

const OFFLINE = 'Can’t reach TankerRate right now. Check your connection and try again.'

const isOffline = (e: ErrorLike) => e.status === 0 || /failed to fetch|networkerror|load failed/i.test(e.message ?? '')

export function dataError(e: ErrorLike): string {
  const m = e.message ?? ''
  if (m.includes('DAILY_LIMIT_REACHED')) return 'You’ve logged 5 deliveries today, which is the daily limit. Try again tomorrow.'
  if (m.includes('DATE_OUT_OF_RANGE')) return 'Pick a date within the last year, not in the future.'
  if (isOffline(e)) return OFFLINE
  if (e.code === '42501' || e.status === 401) return 'Your sign-in has expired. Sign in again, then retry.'
  return 'Something went wrong on our side. Please try again in a minute.'
}

export function authError(e: ErrorLike): string {
  switch (e.code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
      return 'That email and password don’t match an account.'
    case 'EMAIL_NOT_VERIFIED':
      return 'Confirm your email first. We’ve sent a fresh link to your inbox.'
    case 'PASSWORD_TOO_SHORT':
      return 'Use a password with at least 8 characters.'
    case 'INVALID_EMAIL':
      return 'Enter a valid email address.'
    case 'INVALID_TOKEN':
      return 'That link has expired. Ask for a new one.'
    case 'over_request_rate_limit':
      return 'Too many attempts. Wait a minute and try again.'
  }
  return isOffline(e) ? OFFLINE : 'We couldn’t complete that. Please try again in a minute.'
}
