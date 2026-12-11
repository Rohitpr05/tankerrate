import { useState } from 'react'
import { Empty, Link } from './components/ui'
import { useRoute } from './lib/useRoute'
import { useStats } from './lib/useStats'
import { CheckScreen } from './screens/CheckScreen'
import { LogScreen } from './screens/LogScreen'
import { MapScreen } from './screens/MapScreen'
import { MineScreen } from './screens/MineScreen'
import { ResetScreen } from './screens/ResetScreen'

const TABS = [
  { href: '/', label: 'Prices', icon: 'M9 4 3 6.500v13.500l6-2.500 6 2.500 6-2.500V4l-6 2.500L9 4zM9 4v13.500M15 6.500V20' },
  { href: '/check', label: 'Check', icon: 'M12 4v16M6 20h12M5 7h14M5 7l-3 7h6L5 7zM19 7l-3 7h6l-3-7z' },
  { href: '/log', label: 'Log', icon: 'M12 5v14M5 12h14' },
  { href: '/mine', label: 'My entries', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1-4 4-6 8-6s7 2 8 6' },
]

const KEY = 'tankerrate.hideSamples'
const readHidden = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export function App() {
  const { path, params } = useRoute()
  const [hidden, setHidden] = useState(readHidden)
  const { state, reload } = useStats(!hidden)

  const toggle = () => {
    setHidden(!hidden)
    try {
      localStorage.setItem(KEY, hidden ? '0' : '1')
    } catch {
      // Private window: the choice lasts for this visit only.
    }
  }

  const showsPrices = path === '/' || path === '/check'

  return (
    <>
      <header>
        <Link href="/" className="brand">TankerRate</Link>
        <span className="tagline">What Bengaluru pays for tanker water</span>
      </header>
      <nav aria-label="Main">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} aria-current={path === t.href ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={t.icon} /></svg>
            {t.label}
          </Link>
        ))}
      </nav>
      <main>
        {showsPrices && (
          <div className="sample-bar">
            <span className={`badge ${hidden ? 'badge-off' : ''}`}>{hidden ? 'Sample data hidden' : 'Includes sample data'}</span>
            <label className="switch">
              <input type="checkbox" role="switch" checked={hidden} onChange={toggle} />
              <i aria-hidden="true" />
              Hide sample data
            </label>
          </div>
        )}
        {path === '/' ? <MapScreen state={state} reload={reload} />
          : path === '/check' ? <CheckScreen state={state} reload={reload} />
          : path === '/log' ? <LogScreen params={params} onSaved={reload} />
          : path === '/mine' ? <MineScreen onChanged={reload} />
          : path === '/reset' ? <ResetScreen token={params.get('token')} />
          : <Empty title="That page doesn’t exist"><Link className="btn" href="/">See prices</Link></Empty>}
      </main>
    </>
  )
}
