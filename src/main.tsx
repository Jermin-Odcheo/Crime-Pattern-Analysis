import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { appName } from './config'
import './styles.css'

document.title = appName
createRoot(document.getElementById('root')!).render(<BrowserRouter><App /></BrowserRouter>)
