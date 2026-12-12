import { Suspense, lazy, useEffect, useState } from 'react'
import { Activity, ChartColumnIncreasing, Database, GitFork, Info, LayoutGrid, Menu, Moon, PanelLeftClose, PanelLeftOpen, ScanSearch, Sun, X } from 'lucide-react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { appName } from './config'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const CrimeExplorer = lazy(() => import('./pages/CrimeExplorer'))
const ClusterAnalysis = lazy(() => import('./pages/ClusterAnalysis'))
const AssociationRules = lazy(() => import('./pages/AssociationRules'))
const ModelEvaluation = lazy(() => import('./pages/ModelEvaluation'))
const Research = lazy(() => import('./pages/Research'))

const routes = [
  { path: '/', label: 'Overview', icon: LayoutGrid, Page: Dashboard },
  { path: '/explorer', label: 'Crime Explorer', icon: ScanSearch, Page: CrimeExplorer },
  { path: '/clusters', label: 'Cluster Analysis', icon: ChartColumnIncreasing, Page: ClusterAnalysis },
  { path: '/rules', label: 'Association Rules', icon: GitFork, Page: AssociationRules },
  { path: '/evaluation', label: 'Model Evaluation', icon: Activity, Page: ModelEvaluation },
  { path: '/research', label: 'Research & About', icon: Info, Page: Research },
]

export default function App() {
  const [collapsed, setCollapsed] = useState(false)
  const [menu, setMenu] = useState(false)
  const [dark, setDark] = useState(() => (localStorage.getItem('crimelens-theme')
    ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark')
  const { pathname } = useLocation()
  const section = routes.find(route => route.path === pathname)?.label
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('crimelens-theme', dark ? 'dark' : 'light')
  }, [dark])
  useEffect(() => {
    document.title = section ? section + ' | ' + appName : appName
    window.scrollTo(0, 0)
  }, [section, pathname])

  return <div className={'shell' + (collapsed ? ' collapsed' : '') + (menu ? ' menu-open' : '')}
    onKeyDown={event => { if (event.key === 'Escape') setMenu(false) }}>
    <a className="skip" href="#main">Skip to content</a>
    {menu && <button className="scrim" aria-label="Close navigation" onClick={() => setMenu(false)} />}
    <aside className="sidebar" id="sidebar">
      <Link className="brand" to="/" onClick={() => setMenu(false)}>
        <span className="brand-icon"><Activity size={22} /></span>
        <span className="sidebar-text"><strong>{appName}</strong><small>Research workspace</small></span>
      </Link>
      <nav aria-label="Main navigation">
        <p className="nav-caption sidebar-text">WORKSPACE</p>
        {routes.map(({ path, label, icon: Icon }) => <NavLink end key={path} to={path} title={label}
          onClick={() => setMenu(false)}><Icon size={18} aria-hidden="true" /><span className="sidebar-text">{label}</span></NavLink>)}
      </nav>
      <div className="sidebar-foot"><Database size={17} /><span className="sidebar-text">Colorado Springs<br /><small>Historical arrest data</small></span></div>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <div className="flex items-center gap-3">
          <button className="icon-button desktop-toggle" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-controls="sidebar" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </button>
          <button className="icon-button mobile-toggle" aria-label={menu ? 'Close navigation' : 'Open navigation'}
            aria-controls="sidebar" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={20} /> : <Menu size={20} />}</button>
          <span className="crumb">{section ?? appName}</span>
        </div>
        <button className="icon-button" aria-label={dark ? 'Use light theme' : 'Use dark theme'} onClick={() => setDark(!dark)}>
          {dark ? <Sun size={20} /> : <Moon size={19} />}
        </button>
      </header>
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<p role="status">Loading page…</p>}>
          <Routes>
            {routes.map(({ path, Page }) => <Route key={path} path={path} element={<Page />} />)}
            <Route path="*" element={<><h1>Page not found</h1><Link to="/">Return to overview</Link></>} />
          </Routes>
        </Suspense>
      </main>
    </div>
  </div>
}
