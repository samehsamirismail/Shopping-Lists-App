import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Link, Redirect, Route, Router, Switch, useLocation } from 'wouter'
import { useHashLocation } from 'wouter/use-hash-location'
import { Notice, TopBar } from './components/ui'
import type { List } from './core/schema'
import { useText } from './i18n'
import { Home } from './screens/home'
import { Plan } from './screens/list'
import { Lists } from './screens/lists'
import { Settings } from './screens/settings'
import { Done, Shop } from './screens/shop'
import { dismissProblem, useStore } from './store'
import './styles.css'

function ListRoute({ id, view }: { id: string; view?: string }) {
  const t = useText()
  const list: List | undefined = useStore().data.lists.find((l) => l.id === id)
  if (!list) {
    return (
      <div className="page">
        <header><TopBar title={t.myLists} back="/lists" /></header>
        <main className="empty">
          <h2>{t.listGone}</h2>
          <Link href="/lists" className="button">{t.homeOpen}</Link>
        </main>
      </div>
    )
  }
  if (list.finishedAt !== null) return <Done list={list} />
  if (view === 'shop') return <Shop list={list} />
  if (view === 'done') return <Redirect to={`/list/${id}`} replace />
  return <Plan key={id} list={list} />
}

function App() {
  const t = useText()
  const { data, problem } = useStore()
  const { language } = data.settings
  const [path] = useLocation()
  const { needRefresh: [updateReady], updateServiceWorker } = useRegisterSW()

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
    document.title = t.appName
  }, [language, t])
  useEffect(() => {
    // Braces matter: newer browsers return a promise from scrollTo, and React would treat it as a cleanup.
    window.scrollTo(0, 0)
  }, [path])

  return (
    <>
      {problem === 'save' && <Notice kind="error">{t.cantSave}</Notice>}
      {problem === 'read' && (
        <Notice kind="error" action={<button type="button" className="text-button" onClick={dismissProblem}>{t.close}</button>}>{t.cantRead}</Notice>
      )}
      {updateReady && (
        <Notice action={<button type="button" className="text-button" onClick={() => void updateServiceWorker()}>{t.reload}</button>}>{t.newVersion}</Notice>
      )}
      <Switch>
        <Route path="/">{data.lists.length > 0 ? <Redirect to="/lists" replace /> : <Home />}</Route>
        <Route path="/about"><Home /></Route>
        <Route path="/lists"><Lists /></Route>
        <Route path="/settings"><Settings /></Route>
        <Route path="/list/:id/:view?">{({ id, view }) => <ListRoute id={id} view={view} />}</Route>
        <Route><Redirect to="/" replace /></Route>
      </Switch>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router hook={useHashLocation}>
      <App />
    </Router>
  </StrictMode>,
)
