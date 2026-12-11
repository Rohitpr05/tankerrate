import { useEffect, useState } from 'react'

export function navigate(to: string) {
  history.pushState(null, '', to)
  dispatchEvent(new PopStateEvent('popstate'))
  scrollTo(0, 0)
}

export function useRoute() {
  const [url, setUrl] = useState(() => new URL(location.href))
  useEffect(() => {
    const onPop = () => setUrl(new URL(location.href))
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])
  return { path: url.pathname.replace(/\/+$/, '') || '/', params: url.searchParams }
}
