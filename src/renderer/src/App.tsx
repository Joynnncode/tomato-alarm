import { useState } from 'react'
import { CategoriesProvider } from './lib/CategoriesContext'
import TodayView from './views/TodayView'
import HistoryView from './views/HistoryView'
import CategoriesView from './views/CategoriesView'

type Tab = 'today' | 'history' | 'categories'

const TABS: { id: Tab; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'history', label: 'History' },
  { id: 'categories', label: 'Categories' }
]

export default function App(){
  const [tab, setTab] = useState<Tab>('today')

  return (
    <CategoriesProvider>
      <div className="app-shell">
        <header className="app-header">
          <div className="app-brand">🍅 Tomato Alarm</div>
          <nav className="app-nav">
            {TABS.map((t) => (
              <button
                key={t.id}
                className={tab === t.id ? 'nav-btn active' : 'nav-btn'}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </header>
        <main className="app-main">
          {tab === 'today' && <TodayView />}
          {tab === 'history' && <HistoryView />}
          {tab === 'categories' && <CategoriesView />}
        </main>
      </div>
    </CategoriesProvider>
  )
}
