import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { AttendanceProvider } from './store/AttendanceStore'
import ErrorBoundary from './components/shared/ErrorBoundary'
import { initThemeOnBoot } from './utils/themeManager'

// Initialize color palette and dark/light mode before rendering
initThemeOnBoot()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <AttendanceProvider>
        <App />
      </AttendanceProvider>
    </ErrorBoundary>
  </StrictMode>,
)
